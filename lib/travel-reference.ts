import { z } from "zod";
import { catalog, normalizePlace, resolveCity, resolveDestination, destinationTokens, placeErrors } from "@/lib/india-places";
export { normalizePlace, resolveCity } from "@/lib/india-places";
import seasonData from "@/data/india-seasons.json";
import travelData from "@/data/india-travel-times.json";
import { dateForDay } from "@/lib/trip-request";
import type { TripRequest } from "@/lib/trip-request";
import type { FieldErrors } from "@/lib/trip-request";

const month = z.number().int().min(1).max(12);
const sourceURL = z.url().refine((value) => value.startsWith("https://"));
const seasonal = z.strictObject({
  reviewedAt: z.iso.date(),
  source: z.strictObject({ url: sourceURL, publisher: z.string(), section: z.string(), vintage: z.string() }),
  periods: z.array(z.strictObject({
    id: z.string(), months: z.array(month).min(1), label: z.string(), guidance: z.string().min(1),
  })).min(1),
  advice: z.strictObject({ fog: z.string(), northeastMonsoon: z.string(), hillRain: z.string() }),
  profiles: z.array(z.strictObject({
    id: z.string(), periods: z.array(z.string()).min(1),
    fogMonths: z.array(month), northeastMonths: z.array(month), hillMonths: z.array(month),
  })).min(1),
}).parse(seasonData);

const journey = z.strictObject({
  reviewedAt: z.iso.date(), assumptions: z.string().min(1),
  edges: z.array(z.strictObject({
    from: z.string(), to: z.string(),
    mode: z.enum(["road", "rail", "flight", "ferry"]),
    hours: z.strictObject({ min: z.number().positive(), max: z.number().positive().max(24) })
      .refine((range) => range.min <= range.max),
    sourceURL, publisher: z.string().min(1), basis: z.string().min(1),
  })),
}).parse(travelData);

const cityIds = new Set(catalog.cities.map((city) => city.id));
if (cityIds.size !== catalog.cities.length) throw new Error("Duplicate destination IDs.");
const aliases = catalog.cities.flatMap((city) => [city.name, ...city.aliases].map(normalizePlace));
if (new Set(aliases).size !== aliases.length) throw new Error("Ambiguous city aliases.");
if (new Set(seasonal.profiles.map((profile) => profile.id)).size !== seasonal.profiles.length ||
    new Set(seasonal.periods.map((period) => period.id)).size !== seasonal.periods.length) {
  throw new Error("Duplicate seasonal identifiers.");
}
for (const city of catalog.cities) {
  const profile = seasonal.profiles.find((profile) => profile.id === city.seasonProfile);
  if (!profile) throw new Error("Missing seasonal profile.");
  const months = profile.periods.flatMap((id) => {
    const period = seasonal.periods.find((period) => period.id === id);
    if (!period) throw new Error("Unknown seasonal period.");
    return period.months;
  });
  if (months.length !== 12 || new Set(months).size !== 12) throw new Error("Incomplete month coverage.");
}
const edgeIds = journey.edges.map((edge) => [edge.from, edge.to, edge.mode].join(":"));
if (new Set(edgeIds).size !== edgeIds.length || journey.edges.some((edge) =>
  !cityIds.has(edge.from) || !cityIds.has(edge.to) || edge.from === edge.to)) {
  throw new Error("Invalid or duplicate travel edges.");
}

export function reviewedTravelEdge(fromId: string, toId: string, mode: "road" | "rail" | "flight") {
  return journey.edges.find((edge) => edge.from === fromId && edge.to === toId && edge.mode === mode);
}

export function seasonFor(cityId: string, monthValue: number) {
  const city = catalog.cities.find((city) => city.id === cityId);
  const profile = seasonal.profiles.find((profile) => profile.id === city?.seasonProfile);
  if (!city || !profile) throw new Error("Seasonal coverage unavailable.");
  const period = seasonal.periods.find((period) => profile.periods.includes(period.id) && period.months.includes(monthValue));
  if (!period) throw new Error("Month coverage unavailable.");
  const notes = [period.guidance];
  if (profile.fogMonths.includes(monthValue)) notes.push(seasonal.advice.fog);
  if (profile.northeastMonths.includes(monthValue)) notes.push(seasonal.advice.northeastMonsoon);
  if (profile.hillMonths.includes(monthValue)) notes.push(seasonal.advice.hillRain);
  return { city: city.name, season: period.label, notes, source: seasonal.source.url };
}

type City = (typeof catalog.cities)[number];
type Edge = (typeof journey.edges)[number];
export type PlanningContext = {
  cities: City[];
  edges: Edge[];
  groups: { label: string; cityIds: string[] }[];
  start: City;
  suggestedRoute: string[];
  seasons: (ReturnType<typeof seasonFor> & { day: number; date: string })[];
  travelCeiling: number;
};

type Preflight = { ok: true; context: PlanningContext } |
  { ok: false; message: string; fieldErrors: FieldErrors };

export function prepareTrip(request: TripRequest): Preflight {
  const fieldErrors = placeErrors(request.regionOrCities, request.startingCity);
  if (Object.keys(fieldErrors).length) return { ok: false,
    message: "Choose places within our current India planning coverage. International destinations are not supported.", fieldErrors };
  const start = resolveCity(request.startingCity)!;
  const groups: PlanningContext["groups"] = destinationTokens(request.regionOrCities).map((label) => ({
    label, cityIds: resolveDestination(label).map((city) => city.id),
  }));

  const allowed = new Set([start.id, ...groups.flatMap((group) => group.cityIds)]);
  const cities = catalog.cities.filter((city) => allowed.has(city.id));
  const mobility = request.mobility.trim();
  const travelCeiling = !mobility || /^(none|no|no specific (mobility )?needs)[.!]?$/i.test(mobility) ? 8 : 6;
  const edges = journey.edges.filter((edge) =>
    allowed.has(edge.from) && allowed.has(edge.to) && edge.hours.max <= travelCeiling);
  // At most four days: enumerate stays and reviewed transfers to verify a feasible route.
  function findRoute(current: string, route: string[]): string[] | null {
    if (route.length === request.days) {
      return groups.every((group) => route.some((id) => group.cityIds.includes(id))) ? route : null;
    }
    const next = [current, ...edges.filter((edge) => edge.from === current).map((edge) => edge.to)];
    for (const id of next) {
      const result = findRoute(id, [...route, id]);
      if (result) return result;
    }
    return null;
  }
  const route = findRoute(start.id, []);
  if (!route) return { ok: false,
    message: "This route needs a different starting city, destination, or trip length.",
    fieldErrors: {
      regionOrCities: "We cannot connect every requested destination within your days and the reviewed journey times.",
      startingCity: "Try starting in your destination city, or use a listed one-way connection.",
    } };
  return { ok: true, context: {
    cities, edges, groups, start, travelCeiling,
    suggestedRoute: route.map((id) => catalog.cities.find((city) => city.id === id)!.name),
    seasons: cities.flatMap((city) => Array.from({ length: request.days }, (_, index) => {
      const date = dateForDay(request.startDate, index + 1);
      return { ...seasonFor(city.id, Number(date.slice(5, 7))), day: index + 1, date };
    })),
  } };
}

export const planningCoverage = {
  cities: catalog.cities.map((city) => city.name).sort(),
  routes: journey.edges.map((edge) => ({
    from: catalog.cities.find((city) => city.id === edge.from)!.name,
    to: catalog.cities.find((city) => city.id === edge.to)!.name,
    hours: edge.hours,
  })),
  reviewedAt: catalog.reviewedAt,
};