import { MONTHS, TRAVELER_GROUPS, travelerCount } from "@/lib/trip-request";
import type { TripRequest } from "@/lib/trip-request";
import { formatINR } from "@/lib/itinerary";

export function TripSummary({ request }: { request: TripRequest }) {
  const count = travelerCount(request.travelers);
  return (
    <div className="text-sm">
      <p className="font-medium break-words text-slate-100">
        <span className="sr-only">Starting city: </span>{request.startingCity}
        <span aria-hidden="true"> → </span><span className="sr-only">. Destination: </span>{request.regionOrCities}
      </p>
      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs leading-6 text-slate-300" aria-label="Trip overview">
        <li>{MONTHS[request.month - 1]} · {request.days} {request.days === 1 ? "day" : "days"}</li>
        <li>{count} {count === 1 ? "traveller" : "travellers"}</li>
        <li>Budget up to {formatINR(request.budgetINR)}</li>
      </ul>
      <details className="mt-1 text-xs leading-6 text-slate-400">
        <summary className="trip-text-button w-fit">Group &amp; preferences</summary>
        <dl className="mt-2 space-y-1">
          <div className="flex flex-wrap gap-x-2"><dt className="text-slate-300">Group:</dt>
            <dd>{TRAVELER_GROUPS.filter((group) => request.travelers[group.key] > 0)
              .map((group) => request.travelers[group.key] + " " + (request.travelers[group.key] === 1 ? group.singular : group.plural)).join(" · ")}</dd>
          </div>
          <div><dt className="inline text-slate-300">Mobility: </dt><dd className="inline whitespace-pre-wrap break-words">{request.mobility}</dd></div>
          <div><dt className="inline text-slate-300">Interests: </dt><dd className="inline break-words">{request.interests.join(" · ")}{request.otherInterests ? " — " + request.otherInterests : ""}</dd></div>
        </dl>
      </details>
    </div>
  );
}
