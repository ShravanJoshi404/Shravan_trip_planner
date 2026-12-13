import { formatTripDate, TRAVELER_GROUPS, travelerCount } from "@/lib/trip-request";
import type { TripRequest } from "@/lib/trip-request";
import { formatForeign } from "@/lib/currency-contract";
import { formatINR } from "@/lib/itinerary";

export function TripSummary({ request }: { request: TripRequest }) {
  const count = travelerCount(request.travelers);
  return (
    <div className="text-sm">
      <dl className="flex flex-wrap gap-x-5 gap-y-1 leading-6 text-slate-100">
        <div className="min-w-0 break-words"><dt className="inline text-xs text-slate-400">Destination: </dt><dd className="inline font-medium">{request.regionOrCities}</dd></div>
        <div className="min-w-0 break-words"><dt className="inline text-xs text-slate-400">Starting city: </dt><dd className="inline font-medium">{request.startingCity}</dd></div>
      </dl>
      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs leading-6 text-slate-300" aria-label="Trip overview">
        <li>{formatTripDate(request.startDate)} - {formatTripDate(request.endDate)} · {request.days} {request.days === 1 ? "day" : "days"}</li>
        <li>{count} {count === 1 ? "traveller" : "travellers"}</li>
        <li>Budget up to {request.foreignBudget ? <>{formatForeign(request.foreignBudget.amountMinorUnits, request.foreignBudget.currency)} (estimated {formatINR(request.budgetINR)}; rate {request.foreignBudget.quote.date})</> : formatINR(request.budgetINR)}</li>
      </ul>
      <details className="mt-1 text-xs leading-6 text-slate-400">
        <summary className="trip-text-button w-fit">Group &amp; preferences</summary>
        <dl className="mt-2 space-y-1">
          <div className="flex flex-wrap gap-x-2"><dt className="text-slate-300">Group:</dt>
            <dd>{TRAVELER_GROUPS.filter((group) => request.travelers[group.key] > 0)
              .map((group) => request.travelers[group.key] + " " + (request.travelers[group.key] === 1 ? group.singular : group.plural)).join(" · ")}</dd>
          </div>
          <div><dt className="inline text-slate-300">Mobility: </dt><dd className="inline whitespace-pre-wrap break-words">{request.mobility || "Not specified"}</dd></div>
          <div><dt className="inline text-slate-300">Interests: </dt><dd className="inline break-words">{request.interests.join(" · ")}{request.otherInterests ? " — " + request.otherInterests : ""}</dd></div>
        </dl>
      </details>
    </div>
  );
}
