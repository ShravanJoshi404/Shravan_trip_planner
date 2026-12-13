"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useTrip } from "@/components/trip-provider";
import { TripSummary } from "@/components/trip-summary";
import { ItineraryView } from "@/components/itinerary";
import { useTripWeather } from "@/components/use-trip-weather";
import { TripEdit } from "@/components/trip-edit";
import { TripChat } from "@/components/trip-chat";
import { ItineraryTimeline } from "@/components/itinerary-timeline";

export function TripResults() {
  const { request, result, phase, stale, message, fieldErrors, generate, cancel, editingTrip, cancelEdit } = useTrip();
  const router = useRouter();
  const pathname = usePathname();
  const weather = useTripWeather(result, pathname === "/itinerary" && Boolean(result) && !stale && phase !== "loading");
  useEffect(() => {
    if (!request && !result && phase === "editing") router.replace("/");
  }, [request, result, phase, router]);
  const summaryHeading = useRef<HTMLHeadingElement>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const errorHeading = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (phase === "loading" || phase === "editing") summaryHeading.current?.focus();
    if (phase === "done") resultsHeading.current?.focus();
    if (phase === "error") errorHeading.current?.focus();
  }, [phase]);
  const summaryRequest = request ?? result?.request;
  return (
    <main className="results-page">
      <header className="planner-header">
        <Link href="/" className="planner-brand" onClick={() => { if (editingTrip) cancelEdit(); else if (phase === "loading") cancel(); }}>India Trip Planner</Link>
        <Link href="/" className="trip-secondary text-sm" onClick={() => { if (editingTrip) cancelEdit(); else if (phase === "loading") cancel(); }}>← Back to form</Link>
      </header>
      {!summaryRequest ? (
        <section className="trip-panel empty-trip">
          <p className="trip-eyebrow">Let&apos;s begin</p>
          <h1 className="mt-3 text-2xl font-semibold">Your itinerary starts with your trip details.</h1>
          <p className="mt-3 text-sm leading-6 text-slate-300">Enter your preferences to generate a trip. Drafts stay in this tab until you refresh.</p>
          <Link href="/" className="trip-primary mt-6">Plan a trip</Link>
        </section>
      ) : <>
        <section aria-labelledby="trip-summary-heading" className="trip-panel result-summary">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h1 id="trip-summary-heading" ref={summaryHeading} tabIndex={-1} className="text-sm font-semibold text-amber-100 focus-visible:outline-2 focus-visible:outline-amber-200">{!request && stale ? "Previous trip at a glance" : "Your trip at a glance"}</h1>
            {phase === "loading" && <button className="trip-text-button text-xs" type="button" onClick={cancel}>Cancel generation</button>}
          </div>
          <TripSummary request={summaryRequest} />
        </section>
        <div aria-live="polite" aria-atomic="true">
          {phase === "loading" && <p role="status" className="result-status">Shaping your itinerary and checking the route. This can take up to 30 seconds.</p>}
          {phase === "done" && <p className="sr-only" role="status">Your itinerary is ready below.</p>}
          {message && phase !== "error" && <p className="result-status">{message}</p>}
        </div>
        {phase === "error" && <div role="alert" className="result-error">
          <p tabIndex={-1} ref={errorHeading}>{message}</p>
          {Object.keys(fieldErrors).length ? <Link href="/" className="trip-secondary mt-4">Correct trip details</Link>
            : <button type="button" className="trip-secondary mt-4" onClick={() => { if (request) void generate(request); }}>Try again</button>}
        </div>}
        {phase === "editing" && request && <button type="button" className="trip-primary mt-4" onClick={() => void generate(request)}>Generate trip</button>}
        <div className="results-grid">
          {result ? <ItineraryTimeline itinerary={result.itinerary} previous={stale} /> : phase === "loading" ? <aside className="trip-panel route-sidebar"><h2 className="text-lg font-semibold">Trip flow</h2><p className="mt-3 text-sm leading-6 text-slate-400">Your route will appear here once the itinerary is ready.</p></aside> : null}
          <div className="min-w-0">
            {result ? <><TripEdit /><ItineraryView itinerary={result.itinerary} request={result.request} stale={stale} headingRef={resultsHeading} weather={weather} /></>
              : phase === "loading" ? <div className="trip-panel planning-placeholder" aria-hidden="true"><span className="planning-orbit" /><p>Making room for a great journey.</p></div> : null}
          </div>
          {result && <TripChat />}
        </div>
      </>}
    </main>
  );
}
