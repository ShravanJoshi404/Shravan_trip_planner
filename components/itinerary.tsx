import type { Itinerary as ItineraryData } from "@/lib/itinerary";
import { formatForeign, inrToForeignMinor } from "@/lib/currency-contract";
import { totalCost, formatINR } from "@/lib/itinerary";
import type { TripRequest } from "@/lib/trip-request";
import type { WeatherDay } from "@/lib/weather-contract";
import { DayCard } from "@/components/day-card";
import { TripMap } from "@/components/trip-map";

export function ItineraryView({ itinerary, request, stale, headingRef, weather }: {
  itinerary: ItineraryData;
  request: TripRequest;
  stale: boolean;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  weather: { days: WeatherDay[] | null; error: boolean; loading: boolean; retry: () => void };
}) {
  const cost = totalCost(itinerary);
  return (
    <section className="text-left" aria-labelledby="itinerary-heading">
      {stale && <p role="status" className="mb-5 rounded-xl border border-amber-200/30 bg-amber-200/10 p-4 text-sm leading-6 text-amber-100">
        Previous draft · your trip details have changed. Choose Generate trip again to update this itinerary.
      </p>}
      <div className="trip-panel p-5 sm:p-8">
        <p className="trip-eyebrow">{stale ? "Your previous journey" : "Your journey, day by day"}</p>
        <h2 id="itinerary-heading" tabIndex={-1} ref={headingRef} className="mt-3 text-2xl font-semibold break-words focus-visible:outline-2 focus-visible:outline-amber-200 sm:text-3xl">{itinerary.tripTitle}</h2>
        <p className="mt-4 text-sm leading-7 text-slate-300">{itinerary.summary}</p>
        <div className="mt-6 rounded-xl border border-amber-200/20 bg-amber-200/5 p-4">
          <p className="text-xs font-medium text-slate-300">Predicted total cost (estimate)</p>
          <p className="mt-2 text-2xl font-semibold text-amber-100">{formatINR(cost)}</p>
          {request.foreignBudget && <p className="mt-2 text-sm text-amber-100">Approximately {formatForeign(inrToForeignMinor(cost, request.foreignBudget.quote.rate), request.foreignBudget.currency)} (exchange estimate; rate dated {request.foreignBudget.quote.date})</p>}
          <p className="mt-2 text-xs leading-6 text-slate-400">Predicted estimates, not live quotes. Actual prices may vary. Includes accommodation, meals, sightseeing and planned transport within India.</p>
          <p className="mt-2 text-xs leading-6 text-slate-400">Maximum group budget: {formatINR(request.budgetINR)}. Confirm actual prices before booking.</p>
        </div>

      </div>
      <div className="mt-6 space-y-5">
        {itinerary.days.map((day) => <DayCard key={day.day} day={day} startDate={request.startDate} foreignBudget={request.foreignBudget} weather={weather.days?.[day.day - 1]} weatherError={weather.error} weatherLoading={weather.loading} retryWeather={weather.retry} />)}
      </div>
      <TripMap request={request} itinerary={itinerary} />
      <aside className="trip-panel mt-6 p-5 sm:p-8" aria-labelledby="trip-tips">
        <h3 id="trip-tips" className="text-xl font-semibold">Before you go</h3>
        <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-7 text-slate-300">
          {itinerary.tips.map((tip, index) => <li key={index}>{tip}</li>)}
        </ul>
        <p className="mt-6 border-t border-white/10 pt-4 text-xs leading-6 text-slate-400">Confirm transport, opening times and accessibility directly before travel. International airfare, visas, insurance, purchases and an unplanned return trip are excluded.</p>
      </aside>
    </section>
  );
}