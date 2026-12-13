import { tool } from "ai";
import { z } from "zod";
import { geocodeCity } from "@/lib/geocode-city";
import { readBoundedJson } from "@/lib/http-json";
import { resolveCity, reviewedTravelEdge } from "@/lib/travel-reference";

export const TravelTimeInput = z.strictObject({
  from: z.string().trim().min(1).max(100),
  to: z.string().trim().min(1).max(100),
  mode: z.enum(["road", "rail", "flight"]),
});
const RouteResponse = z.object({
  code: z.literal("Ok"),
  routes: z.array(z.object({ distance: z.number().finite().nonnegative(), duration: z.number().finite().nonnegative() })).min(1),
});

export async function travelTime(input: z.infer<typeof TravelTimeInput>, signal?: AbortSignal) {
  const { from, to, mode } = TravelTimeInput.parse(input);
  signal?.throwIfAborted();
  const origin = resolveCity(from), destination = resolveCity(to);
  const unavailable = { status: "unavailable" as const, mode, reason: "No reviewed travel estimate is available for this route." };
  if (!origin || !destination || origin.id === destination.id) return unavailable;
  const fallback = () => {
    signal?.throwIfAborted();
    const edge = reviewedTravelEdge(origin.id, destination.id, mode);
    return edge ? { status: "available" as const, mode, source: "reference" as const, distanceKm: null, hours: edge.hours.max, observedAt: null } : unavailable;
  };
  // Only a server-configured deployment is used. No endpoint means a safe reference fallback.
  const endpoint = process.env.OSRM_BASE_URL;
  if (mode !== "road" || !endpoint) return fallback();
  try {
    const base = new URL(endpoint);
    if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash) return fallback();
    const [a, b] = await Promise.all([geocodeCity(origin.name, signal), geocodeCity(destination.name, signal)]);
    signal?.throwIfAborted();
    if (!a || !b) return fallback();
    const url = new URL(base.toString().replace(/\/$/, "") + `/route/v1/driving/${a.longitude},${a.latitude};${b.longitude},${b.latitude}`);
    url.searchParams.set("overview", "false");
    const response = await fetch(url, { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(6000)]) : AbortSignal.timeout(6000) });
    if (!response.ok) return fallback();
    const result = RouteResponse.safeParse(await readBoundedJson(response));
    if (!result.success) return fallback();
    const route = result.data.routes[0];
    return { status: "available" as const, mode, source: "osrm" as const, distanceKm: route.distance / 1000, hours: route.duration / 3600, observedAt: new Date().toISOString() };
  } catch {
    signal?.throwIfAborted();
    return fallback();
  }
}

export const getTravelTime = tool({
  description: "Get an estimated travel time between supported Indian cities. Road times exclude live traffic; reference estimates are not timetables.",
  inputSchema: TravelTimeInput,
  execute: async (input, options) => travelTime(input, options.abortSignal),
});
