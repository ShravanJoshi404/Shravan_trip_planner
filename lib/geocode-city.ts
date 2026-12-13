import { readBoundedJson } from "@/lib/http-json";
import { z } from "zod";
import { normalizePlace, resolveCity } from "@/lib/india-places";

const Result = z.object({ name: z.string(), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), country_code: z.string(), admin1: z.string().optional(), feature_code: z.string().optional() });
const Response = z.object({ results: z.array(Result).optional() });
const cache = new Map<string, { latitude: number; longitude: number; state: string; expires: number }>();
export async function geocodeCity(name: string, signal?: AbortSignal) {
  const city = resolveCity(name);
  if (!city) return null;
  const cached = cache.get(city.id);
  if (cached && cached.expires > Date.now()) return { latitude: cached.latitude, longitude: cached.longitude, state: cached.state };
  const region = normalizePlace(city.region);
  const names = new Set([city.name, ...city.aliases].map(normalizePlace));
  for (const alias of [city.name, ...city.aliases]) {
    const params = new URLSearchParams({ name: alias + ", " + city.region, countryCode: "IN", count: "1", language: "en", format: "json" });
    const response = await fetch("https://geocoding-api.open-meteo.com/v1/search?" + params, { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(5000)]) : AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error("Geocoding unavailable");
    const parsed = Response.safeParse(await readBoundedJson(response));
    if (!parsed.success) throw new Error("Invalid geocoding response");
    const matches = (parsed.data.results ?? []).filter((item) => item.country_code === "IN" && Boolean(item.admin1) && names.has(normalizePlace(item.name)) && item.feature_code?.startsWith("PPL") && (normalizePlace(item.admin1 ?? "") === region || (city.id === "delhi" && normalizePlace(item.admin1 ?? "").includes("delhi"))));
    if (matches.length === 1) {
      const { latitude, longitude, admin1: state } = matches[0];
      if (!state) return null;
      cache.set(city.id, { latitude, longitude, state, expires: Date.now() + 86400000 });
      return { latitude, longitude, state };
    }
    if (matches.length > 1) return null;
  }
  return null;
}
