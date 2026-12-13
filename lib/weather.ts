import { readBoundedJson } from "@/lib/http-json";
import { tool } from "ai";
import { z } from "zod";
import { geocodeCity } from "@/lib/geocode-city";
import { dateForDay, tripDays } from "@/lib/trip-request";
import type { TripRequest } from "@/lib/trip-request";
import type { Itinerary } from "@/lib/itinerary";
import type { WeatherDay } from "@/lib/weather-contract";

const WeatherInput = z.strictObject({ city: z.string().min(1).max(100), startDate: z.iso.date(), endDate: z.iso.date() }).refine((input) => tripDays(input.startDate, input.endDate) >= 1 && tripDays(input.startDate, input.endDate) <= 4);
const Forecast = z.object({ timezone: z.literal("Asia/Kolkata"), daily_units: z.object({ temperature_2m_max: z.literal("\u00b0C"), precipitation_probability_max: z.literal("%") }), daily: z.object({ time: z.array(z.iso.date()), temperature_2m_max: z.array(z.number().finite().nullable()), precipitation_probability_max: z.array(z.number().min(0).max(100).nullable()) }) });
const cache = new Map<string, { expires: number; data: z.infer<typeof Forecast>; fetchedAt: string }>();
export function indiaToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}
export async function fetchWeather(input: z.infer<typeof WeatherInput>, signal?: AbortSignal, now = new Date()) {
  const parsed = WeatherInput.parse(input);
  const today = indiaToday(now);
  if (parsed.startDate < today || parsed.endDate > dateForDay(today, 16) || parsed.endDate < parsed.startDate) throw new Error("Dates outside forecast window");
  const coords = await geocodeCity(parsed.city, signal);
  if (!coords) return null;
  const key = [parsed.city, parsed.startDate, parsed.endDate].join(":");
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return { ...cached.data, fetchedAt: cached.fetchedAt };
  const params = new URLSearchParams({ latitude: String(coords.latitude), longitude: String(coords.longitude), timezone: "Asia/Kolkata", daily: "temperature_2m_max,precipitation_probability_max", temperature_unit: "celsius", start_date: parsed.startDate, end_date: parsed.endDate });
  const response = await fetch("https://api.open-meteo.com/v1/forecast?" + params, { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(6000)]) : AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error("Forecast unavailable");
  const data = Forecast.parse(await readBoundedJson(response));
  const { time, temperature_2m_max, precipitation_probability_max } = data.daily;
  if (time.length !== temperature_2m_max.length || time.length !== precipitation_probability_max.length || new Set(time).size !== time.length) throw new Error("Invalid forecast");
  const fetchedAt = new Date().toISOString();
  if (cache.size >= 128) cache.delete(cache.keys().next().value!);
  cache.set(key, { expires: Date.now() + 30 * 60 * 1000, data, fetchedAt });
  return { ...data, fetchedAt };
}
export const getWeather = tool({ description: "Get a city's daily weather forecast for dates in the next 16 India-local calendar days.", inputSchema: WeatherInput, execute: async (input, options) => fetchWeather(input, options.abortSignal) });

export async function weatherForTrip(request: TripRequest, itinerary: Itinerary, signal?: AbortSignal, now = new Date()) {
  const today = indiaToday(now), last = dateForDay(today, 16);
  const days: WeatherDay[] = itinerary.days.map((day) => {
    const date = dateForDay(request.startDate, day.day);
    return { day: day.day, city: day.city, date, status: date < today ? "past" : date > last ? "future" : "unavailable", maxTemperatureC: null, maxPrecipitationProbabilityPercent: null, fetchedAt: null };
  });
  const cities = [...new Set(days.filter((day) => day.status === "unavailable").map((day) => day.city))];
  await Promise.all(cities.map(async (city) => {
    const matches = days.filter((day) => day.city === city && day.status === "unavailable");
    try {
      const forecast = await fetchWeather({ city, startDate: matches[0].date, endDate: matches[matches.length - 1].date }, signal, now);
      if (!forecast) return;
      for (const day of matches) {
        const index = forecast.daily.time.indexOf(day.date);
        if (index < 0) continue;
        day.maxTemperatureC = forecast.daily.temperature_2m_max[index];
        day.maxPrecipitationProbabilityPercent = forecast.daily.precipitation_probability_max[index];
        day.status = day.maxTemperatureC === null && day.maxPrecipitationProbabilityPercent === null ? "unavailable" : day.maxTemperatureC === null || day.maxPrecipitationProbabilityPercent === null ? "partial" : "available";
        day.fetchedAt = forecast.fetchedAt;
      }
    } catch { /* Keep this city's days unavailable; other cities still work. */ }
  }));
  return { days };
}
