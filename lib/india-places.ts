import { z } from "zod";
import destinationData from "@/data/india-destinations.json";

const sourceURL = z.url().refine((value) => value.startsWith("https://"));
export const catalog = z.strictObject({
  reviewedAt: z.iso.date(), source: sourceURL,
  cities: z.array(z.strictObject({
    id: z.string().min(1), name: z.string().min(1), region: z.string().min(1),
    aliases: z.array(z.string()), seasonProfile: z.string(),
  })).min(1),
  regionAliases: z.record(z.string(), z.string()),
}).parse(destinationData);

export const normalizePlace = (value: string) => value.trim().normalize("NFKD")
  .replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "");

// One small edit only, including a swapped pair. Ties are never guessed.
function oneEditApart(a: string, b: string) {
  if (a.length < 4 || b.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    const diffs = [...a].map((char, index) => char === b[index] ? -1 : index).filter((index) => index >= 0);
    return diffs.length === 1 || (diffs.length === 2 && diffs[1] === diffs[0] + 1 && a[diffs[0]] === b[diffs[1]] && a[diffs[1]] === b[diffs[0]]);
  }
  const shorter = a.length < b.length ? a : b;
  const longer = a.length < b.length ? b : a;
  let i = 0;
  while (i < shorter.length && shorter[i] === longer[i]) i++;
  return shorter.slice(i) === longer.slice(i + 1);
}

type PlaceMatch<T> = { value: T; corrected: boolean };
function matchPlace<T>(input: string, candidates: { value: T; aliases: string[] }[]): PlaceMatch<T> | undefined {
  const normalized = normalizePlace(input);
  const exact = candidates.find((candidate) => candidate.aliases.some((alias) => normalizePlace(alias) === normalized));
  if (exact) return { value: exact.value, corrected: false };
  const matches = candidates.filter((candidate) => candidate.aliases.some((alias) => oneEditApart(normalized, normalizePlace(alias))));
  return matches.length === 1 ? { value: matches[0].value, corrected: true } : undefined;
}

const cities = catalog.cities.map((city) => ({ value: city, aliases: [city.name, city.id, ...city.aliases] }));
const regionNames = [...new Set(catalog.cities.map((city) => city.region))];
const regions = regionNames.map((name) => ({ value: name, aliases: [name, ...Object.entries(catalog.regionAliases).filter(([, region]) => region === name).map(([alias]) => alias)] }));

export function matchCity(value: string) { return matchPlace(value, cities); }
export function resolveCity(value: string) { return matchCity(value)?.value; }

export function matchDestination(value: string) {
  const city = matchCity(value);
  const region = matchPlace(value, regions);
  // A region and city can share the same name (for example Delhi). An exact city takes precedence.
  if (city && !city.corrected) return { name: city.value.name, corrected: false, cities: [city.value] };
  if (region && !region.corrected) return { name: region.value, corrected: false, cities: catalog.cities.filter((candidate) => candidate.region === region.value) };
  if (city && region) return undefined;
  if (city) return { name: city.value.name, corrected: true, cities: [city.value] };
  if (region) return { name: region.value, corrected: true, cities: catalog.cities.filter((candidate) => candidate.region === region.value) };
  return undefined;
}

export function resolveDestination(value: string) { return matchDestination(value)?.cities ?? []; }

export function destinationTokens(value: string) {
  return value.split(/[,;\n]+|\s+and\s+/i).map((token) => token.trim()).filter(Boolean);
}

export function placeErrors(regionOrCities: string, startingCity: string): Record<string, string> {
  const errors: Record<string, string> = {};
  const tokens = destinationTokens(regionOrCities);
  if (!tokens.length || tokens.some((token) => !resolveDestination(token).length)) {
    const unknown = tokens.filter((token) => !resolveDestination(token).length);
    errors.regionOrCities = `We couldn't recognize ${unknown.length ? unknown.join(", ") : "your destination"}. Choose a place in our current India coverage; other Indian places may not be covered yet.`;
  }
  if (!resolveCity(startingCity)) {
    errors.startingCity = "We could not recognize your starting city. Choose a city in India from our current coverage; international cities are not supported.";
  }
  return errors;
}
