import type { WeatherDay } from "@/lib/weather-contract";
import type { ItineraryDay } from "@/lib/itinerary";
import { formatForeign, inrToForeignMinor } from "@/lib/currency-contract";
import type { TripRequest } from "@/lib/trip-request";
import { dateForDay, formatTripDate } from "@/lib/trip-request";
import { formatINR } from "@/lib/itinerary";

export function DayCard({ day, startDate, foreignBudget, weather, weatherError, weatherLoading, retryWeather }: { day: ItineraryDay; startDate: string; foreignBudget?: TripRequest["foreignBudget"]; weather?: WeatherDay; weatherError: boolean; weatherLoading: boolean; retryWeather: () => void }) {
  return (
    <article className="trip-panel overflow-hidden" aria-labelledby={"day-" + day.day + "-heading"}>
      <div className="flex items-start gap-4 border-b border-white/10 p-5 sm:p-6">
        <div className="rounded-xl border border-amber-200/25 bg-amber-200/10 px-3 py-2 text-center">
          <p className="text-[10px] font-semibold tracking-widest text-amber-100 uppercase">Day</p>
          <p className="mt-1 text-2xl font-semibold text-amber-200">{day.day}</p>
        </div>
        <div className="min-w-0">
          <h3 id={"day-" + day.day + "-heading"} tabIndex={-1} className="day-heading text-xl font-semibold break-words">{day.city}</h3>
          <p className="mt-1 text-xs text-amber-100">{formatTripDate(dateForDay(startDate, day.day))}</p>
          <p className="mt-1 text-sm leading-6 text-slate-300">{day.theme}</p>
        </div>
      </div>
      <dl className="grid gap-6 p-5 sm:p-6 md:grid-cols-3">
        {(["morning", "afternoon", "evening"] as const).map((period) => (
          <div key={period}>
            <dt className="trip-eyebrow capitalize">{period}</dt>
            <dd className="mt-3 text-sm leading-7 text-slate-200">{day[period]}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-3 border-t border-white/10 bg-slate-950/30 px-5 py-4 text-xs leading-6 sm:px-6">
        <p className="text-slate-300">
          <span className="font-medium text-slate-100">Travel · </span>
          {day.travel.mode === "none"
            ? "Stay in " + day.city + " — no intercity transfer."
            : day.travel.from + " → " + day.travel.to + " · " + day.travel.mode + " · approximately " + day.travel.hours + " hours"}
        </p>
        {(weatherLoading || weather || weatherError) && <div className="text-slate-300" aria-label="Weather forecast">
          {weatherLoading ? "Checking forecast..." : weatherError || weather?.status === "unavailable" ? <>Forecast unavailable. <button type="button" className="trip-text-button" onClick={retryWeather}>Retry</button></> : weather?.status === "future" ? "Forecast available closer to your trip." : weather?.status === "past" ? "Forecast unavailable for past dates." : <>
            <span>Forecast: high {weather?.maxTemperatureC == null ? "unavailable" : weather.maxTemperatureC + "\u00b0C"} · max precipitation chance {weather?.maxPrecipitationProbabilityPercent == null ? "unavailable" : weather.maxPrecipitationProbabilityPercent + "%"}.</span>
            <span> Forecasts can change. <a href="https://open-meteo.com/" className="underline" target="_blank" rel="noreferrer">Open-Meteo</a></span>
          </>}
        </div>}
        <p className="text-amber-100">Predicted group cost (estimate): {formatINR(day.estCostINR)}{foreignBudget && <> · approximately {formatForeign(inrToForeignMinor(day.estCostINR, foreignBudget.quote.rate), foreignBudget.currency)}</>}</p>
      </div>
    </article>
  );
}