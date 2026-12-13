import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { z } from "zod";
import { GEMINI_MODEL } from "@/lib/model";
import { PlanningError } from "@/lib/planning-error";
import { dateForDay } from "@/lib/trip-request";
import type { TripRequest } from "@/lib/trip-request";
import type { PlanningContext } from "@/lib/travel-reference";
import { fetchWeather, indiaToday } from "@/lib/weather";
import { WeatherDay } from "@/lib/weather-contract";

const Entry = z.strictObject({
  day: z.number().int().min(1).max(4), date: z.iso.date(),
  city: z.string().trim().min(1).max(100), season: z.string().trim().min(1).max(100),
  considerations: z.array(z.string().trim().min(1).max(600)).min(1).max(4),
});
const ProviderAdvice = z.object({ entries: z.array(z.object({ day: z.number(), date: z.string(), city: z.string(), season: z.string(), considerations: z.array(z.string()) })) });
const ModelAdvice = z.strictObject({ entries: z.array(Entry).min(1).max(100) });
export const SeasonAdvice = z.strictObject({ entries: z.array(Entry).min(1).max(100), forecasts: z.array(WeatherDay).min(1).max(100) });
export type SeasonAdvice = z.infer<typeof SeasonAdvice>;

type ModelCall = (reference: PlanningContext["seasons"], signal: AbortSignal) => Promise<unknown>;
type ForecastCall = typeof fetchWeather;
type Dependencies = { model?: ModelCall; forecast?: ForecastCall; now?: Date };

async function callSeasonModel(reference: PlanningContext["seasons"], signal: AbortSignal): Promise<unknown> {
  const { output } = await generateText({
    model: google(GEMINI_MODEL),
    system: "You are a season specialist. For each supplied city and date, select one or more exact considerations from that entry's notes. Preserve the day, date, city and season exactly. Return every entry exactly once. Do not add facts, weather forecasts, numbers, or advice from memory. Seasonal patterns are not forecasts.",
    prompt: JSON.stringify({ reference }), output: Output.object({ schema: ProviderAdvice }),
    abortSignal: signal, maxRetries: 0, maxOutputTokens: 8000,
  });
  return output;
}

export function validateSeasonAdvice(raw: unknown, request: TripRequest, context: PlanningContext) {
  const parsed = ModelAdvice.safeParse(raw);
  const expected = context.seasons;
  const key = (x: { day: number; city: string }) => JSON.stringify([x.day, x.city]);
  const byKey = new Map(expected.map((item) => [key(item), item]));
  if (!parsed.success || byKey.size !== expected.length || parsed.data.entries.length !== expected.length) {
    throw new PlanningError(502, "INVALID_SEASON_ADVICE", "Seasonal guidance was incomplete. Please try again.");
  }
  const seen = new Set<string>();
  for (const entry of parsed.data.entries) {
    const id = key(entry), ref = byKey.get(id);
    if (!ref || seen.has(id) || entry.day > request.days || entry.date !== dateForDay(request.startDate, entry.day) ||
        entry.date !== ref.date || entry.season !== ref.season || entry.considerations.some((note) => !ref.notes.includes(note))) {
      throw new PlanningError(502, "INVALID_SEASON_ADVICE", "Seasonal guidance could not be verified. Please try again.");
    }
    seen.add(id);
  }
  return parsed.data.entries;
}

async function optionalForecasts(context: PlanningContext, signal: AbortSignal, fetchForecast: ForecastCall, now: Date) {
  const today = indiaToday(now), last = dateForDay(today, 16);
  const days: z.infer<typeof WeatherDay>[] = context.seasons.map(({ day, date, city }) => ({
    day, date, city, status: date < today ? "past" : date > last ? "future" : "unavailable",
    maxTemperatureC: null, maxPrecipitationProbabilityPercent: null, fetchedAt: null,
  }));
  const cities = [...new Set(days.filter((day) => day.status === "unavailable").map((day) => day.city))];
  for (let index = 0; index < cities.length; index += 4) {
    signal.throwIfAborted();
    await Promise.all(cities.slice(index, index + 4).map(async (city) => {
      const matching = days.filter((day) => day.city === city && day.status === "unavailable").sort((a, b) => a.date.localeCompare(b.date));
      try {
        const forecast = await fetchForecast({ city, startDate: matching[0].date, endDate: matching[matching.length - 1].date }, signal, now);
        if (!forecast) return;
        for (const day of matching) {
          const i = forecast.daily.time.indexOf(day.date);
          if (i < 0) continue;
          day.maxTemperatureC = forecast.daily.temperature_2m_max[i];
          day.maxPrecipitationProbabilityPercent = forecast.daily.precipitation_probability_max[i];
          day.status = day.maxTemperatureC === null && day.maxPrecipitationProbabilityPercent === null ? "unavailable" : day.maxTemperatureC === null || day.maxPrecipitationProbabilityPercent === null ? "partial" : "available";
          day.fetchedAt = forecast.fetchedAt;
        }
      } catch { signal.throwIfAborted(); }
    }));
  }
  signal.throwIfAborted();
  return days;
}

export async function runSeasonAgent(request: TripRequest, context: PlanningContext, signal: AbortSignal, dependencies: Dependencies = {}): Promise<SeasonAdvice> {
  signal.throwIfAborted();
  const [raw, forecasts] = await Promise.all([
    (dependencies.model ?? callSeasonModel)(context.seasons, signal),
    optionalForecasts(context, signal, dependencies.forecast ?? fetchWeather, dependencies.now ?? new Date()),
  ]);
  signal.throwIfAborted();
  return SeasonAdvice.parse({ entries: validateSeasonAdvice(raw, request, context), forecasts });
}
