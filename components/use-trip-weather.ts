"use client";
import { useEffect, useState } from "react";
import { WeatherResponse } from "@/lib/weather-contract";
import type { WeatherDay } from "@/lib/weather-contract";
import { dateForDay } from "@/lib/trip-request";
import type { TripRequest } from "@/lib/trip-request";
import type { Itinerary } from "@/lib/itinerary";

type Snapshot = { request: TripRequest; itinerary: Itinerary };
type State = { key: string; days: WeatherDay[] | null; error: boolean };
export function useTripWeather(result: Snapshot | null, active: boolean) {
  const [state, setState] = useState<State>({ key: "", days: null, error: false });
  const [retryNumber, setRetry] = useState(0);
  const key = result ? JSON.stringify(result) : "";
  useEffect(() => {
    if (!key || !active) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const snapshot = JSON.parse(key) as Snapshot;
        const response = await fetch("/api/weather", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tripRequest: snapshot.request, itinerary: snapshot.itinerary }), signal: controller.signal, cache: "no-store" });
        const parsed = WeatherResponse.safeParse(await response.json());
        if (!response.ok || !parsed.success || parsed.data.days.length !== snapshot.itinerary.days.length || parsed.data.days.some((day, index) => day.day !== index + 1 || day.city !== snapshot.itinerary.days[index].city || day.date !== dateForDay(snapshot.request.startDate, index + 1))) throw new Error("Invalid weather response");
        if (!controller.signal.aborted) setState({ key, days: parsed.data.days, error: false });
      } catch { if (!controller.signal.aborted) setState({ key, days: null, error: true }); }
    })();
    return () => controller.abort();
  }, [key, active, retryNumber]);
  return { days: state.key === key ? state.days : null, error: state.key === key && state.error, loading: active && (state.key !== key || (!state.days && !state.error)), retry: () => setRetry((n) => n + 1) };
}
