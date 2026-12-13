"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import type { Itinerary } from "@/lib/itinerary";
import type { TripRequest } from "@/lib/trip-request";

const Entry = z.strictObject({ day: z.number().int().min(1).max(4), city: z.string(), from: z.string(), mode: z.enum(["none", "road", "rail", "flight", "ferry"]), url: z.url().refine((value) => { const url = new URL(value); return url.protocol === "https:" && url.hostname === "www.google.com" && url.pathname.startsWith("/maps/embed/v1/"); }) });
const MapResponse = z.strictObject({ entries: z.array(Entry).min(1).max(4) });
type Data = z.infer<typeof MapResponse>;
export function TripMap({ request, itinerary }: { request: TripRequest; itinerary: Itinerary }) {
  const key = JSON.stringify({ tripRequest: request, itinerary });
  const [state, setState] = useState<{ key: string; data: Data | null; error: boolean }>({ key: "", data: null, error: false });
  const [selected, setSelected] = useState(1);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch("/api/map", { method: "POST", headers: { "Content-Type": "application/json" }, body: key, signal: controller.signal, cache: "no-store" });
        const parsed = MapResponse.safeParse(await response.json());
        if (!response.ok || !parsed.success) throw new Error("Map unavailable");
        if (!controller.signal.aborted) setState({ key, data: parsed.data, error: false });
      } catch { if (!controller.signal.aborted) setState({ key, data: null, error: true }); }
    })();
    return () => controller.abort();
  }, [key, retry]);
  const data = state.key === key ? state.data : null;
  const entry = data?.entries.find((item) => item.day === selected) ?? data?.entries[0];
  return <section className="trip-panel mt-6 p-5 sm:p-8" aria-labelledby="trip-map-heading">
    <h3 id="trip-map-heading" className="text-xl font-semibold">Your trip on the map</h3>
    <p className="mt-2 text-sm text-slate-300">Select a day to view its destination or road journey. Google Maps receives the displayed locations.</p>
    <ol className="mt-4 flex flex-wrap gap-2" aria-label="Itinerary map days">{itinerary.days.map((day) => <li key={day.day}><button type="button" className="trip-text-button" aria-pressed={entry?.day === day.day} onClick={() => setSelected(day.day)}>Day {day.day}: {day.city}</button></li>)}</ol>
    {state.key === key && state.error ? <p className="mt-4 text-sm text-slate-300">Map unavailable. Your itinerary is still available. <button type="button" className="trip-text-button" onClick={() => setRetry((n) => n + 1)}>Retry</button></p> : !entry ? <p className="mt-4 text-sm text-slate-300" role="status">Loading map...</p> : <>
      <p className="mt-4 text-sm text-slate-300">{entry.mode === "road" ? `Day ${entry.day}: ${entry.from} to ${entry.city} by road. Google may show a different route or estimate.` : `Day ${entry.day}: ${entry.city} destination${entry.mode === "none" ? "" : ` (${entry.mode} journey; route not shown)`}.`}</p>
      <iframe key={entry.url} title={`Map for day ${entry.day}: ${entry.city}`} src={entry.url} className="mt-3 h-72 w-full rounded-xl border-0" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
    </>}
  </section>;
}
