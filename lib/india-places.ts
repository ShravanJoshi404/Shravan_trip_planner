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

export function resolveCity(value: string) {
  const normalized = normalizePlace(value);
  return catalog.cities.find((city) => [city.name, city.id, ...city.aliases]
    .some((alias) => normalizePlace(alias) === normalized));
}

export function resolveDestination(value: string) {
  const city = resolveCity(value);
  const region = catalog.regionAliases[normalizePlace(value)] ?? value;
  return city ? [city] : catalog.cities.filter((candidate) =>
    normalizePlace(candidate.region) === normalizePlace(region));
}

export function destinationTokens(value: string) {
  return value.split(/[,;\n]+|\s+and\s+/i).map((token) => token.trim()).filter(Boolean);
}

export function placeErrors(regionOrCities: string, startingCity: string): Record<string, string> {
  const errors: Record<string, string> = {};
  const tokens = destinationTokens(regionOrCities);
  if (!tokens.length || tokens.some((token) => !resolveDestination(token).length)) {
    errors.regionOrCities = "Only destinations in India are supported. Choose a region or city from our current India coverage; other Indian places may not be covered yet.";
  }
  if (!resolveCity(startingCity)) {
    errors.startingCity = "Your starting city must be in India and in our current coverage. International starting cities are not supported.";
  }
  return errors;
}
