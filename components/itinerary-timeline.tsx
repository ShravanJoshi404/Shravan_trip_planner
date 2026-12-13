"use client";

import Link from "next/link";
import type { Itinerary } from "@/lib/itinerary";

export function ItineraryTimeline({ itinerary, previous = false }: { itinerary: Itinerary; previous?: boolean }) {
  return (
    <aside className="trip-panel route-sidebar" aria-labelledby="trip-flow-heading">
      <p className="trip-eyebrow">The journey at a glance</p>
      <h2 id="trip-flow-heading" className="mt-2 text-lg font-semibold">{previous ? "Previous trip flow" : "Trip flow"}</h2>
      <nav aria-label="Day-by-day trip flow">
        <ol className="route-flow">
          <li className="route-start">
            <span className="route-dot" aria-hidden="true" />
            <span className="route-label">Start</span>
            <p className="font-medium break-words">{itinerary.days[0].travel.from}</p>
          </li>
          {itinerary.days.map((day, index) => (
            <li key={day.day}>
              <p className="route-leg">{day.travel.mode === "none" ? "Local day · no transfer" : day.travel.mode + " · about " + day.travel.hours + " hours"}</p>
              <Link href={"#day-" + day.day + "-heading"} scroll={false} className="route-stop"
                onClick={() => {
                  const heading = document.getElementById("day-" + day.day + "-heading");
                  heading?.scrollIntoView({ block: "start" });
                  heading?.focus({ preventScroll: true });
                }}>
                <span className="route-dot" aria-hidden="true">{day.day}</span>
                <span className="route-label">Day {day.day}</span>
                <span className="block font-semibold break-words">{day.city}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-400 break-words">{day.theme}</span>
              </Link>
              {index === itinerary.days.length - 1 && <p className="mt-2 text-[11px] text-amber-100">Trip ends here</p>}
            </li>
          ))}
        </ol>
      </nav>
    </aside>
  );
}
