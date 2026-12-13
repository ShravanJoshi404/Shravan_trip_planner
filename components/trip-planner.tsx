"use client";

import { useEffect, useRef, useState } from "react";
import type { TripRequest, FieldErrors } from "@/lib/trip-request";
import type { Itinerary } from "@/lib/itinerary";
import { ItineraryResponse, PlannerErrorResponse, checkItineraryRequest } from "@/lib/itinerary";
import { resolveCity } from "@/lib/india-places";
import { TripForm } from "@/components/trip-form";
import { TripSummary } from "@/components/trip-summary";
import { ItineraryView } from "@/components/itinerary";
import { PlanningCoverage } from "@/components/planning-coverage";
import type { Coverage } from "@/components/planning-coverage";

type Phase = "editing" | "loading" | "done" | "error";
type Result = { request: TripRequest; itinerary: Itinerary };
const EMPTY_ERRORS: FieldErrors = {};

export function TripPlanner({ coverage }: { coverage: Coverage }) {
  const [request, setRequest] = useState<TripRequest | null>(null);
  const [phase, setPhase] = useState<Phase>("editing");
  const [result, setResult] = useState<Result | null>(null);
  const [stale, setStale] = useState(false);
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>(EMPTY_ERRORS);
  const version = useRef(0);
  const active = useRef<AbortController | null>(null);
  const summaryHeading = useRef<HTMLHeadingElement>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const errorHeading = useRef<HTMLParagraphElement>(null);

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (phase === "loading") summaryHeading.current?.focus();
    if (phase === "done") resultsHeading.current?.focus();
    if (phase === "error" && Object.keys(fieldErrors).length === 0) errorHeading.current?.focus();
  }, [phase, fieldErrors]);

  function edit() {
    version.current += 1;
    active.current?.abort();
    active.current = null;
    setRequest(null);
    setPhase("editing");
    setFieldErrors(EMPTY_ERRORS);
    setMessage("");
    if (result) setStale(true);
  }

  function cancel() {
    version.current += 1;
    active.current?.abort();
    active.current = null;
    setPhase("editing");
    setMessage("Generation cancelled. Your details are still here.");
    summaryHeading.current?.focus();
  }

  async function generate(snapshot: TripRequest) {
    if (active.current) return;
    setRequest(snapshot);
    setStale(result !== null && JSON.stringify(snapshot) !== JSON.stringify(result.request));
    const attempt = ++version.current;
    const controller = new AbortController();
    active.current = controller;
    setPhase("loading");
    setMessage("");
    setFieldErrors(EMPTY_ERRORS);
    try {
      const response = await fetch("/api/itinerary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(snapshot),
        signal: controller.signal,
        cache: "no-store",
      });
      const data: unknown = await response.json();
      if (attempt !== version.current) return;
      if (!response.ok) {
        const problem = PlannerErrorResponse.safeParse(data);
        setMessage(problem.success ? problem.data.error.message : "We couldn't complete the plan. Please try again.");
        setFieldErrors(problem.success ? problem.data.error.fieldErrors ?? EMPTY_ERRORS : EMPTY_ERRORS);
        setPhase("error");
        return;
      }
      const parsed = ItineraryResponse.safeParse(data);
      if (!parsed.success || checkItineraryRequest(parsed.data.itinerary, { ...snapshot, startingCity: resolveCity(snapshot.startingCity)?.name ?? snapshot.startingCity }) !== null) {
        setMessage("The itinerary response was incomplete. Your details are saved; please try again.");
        setPhase("error");
        return;
      }
      setResult({ request: snapshot, itinerary: parsed.data.itinerary });
      setStale(false);
      setPhase("done");
    } catch {
      if (attempt !== version.current || controller.signal.aborted) return;
      setMessage("We couldn't reach the planner. Check your connection and try again.");
      setPhase("error");
    } finally {
      if (attempt === version.current) active.current = null;
    }
  }

  const summaryRequest = request ?? result?.request;

  return (
    <section aria-labelledby="trip-form-heading" className="mt-12 text-left">
      <div className="trip-panel p-5 sm:p-8">
        <p className="trip-eyebrow">A little about your journey</p>
        <h2 id="trip-form-heading" className="mt-2 mb-3 text-2xl font-semibold sm:text-3xl">Make room for a great trip.</h2>
        <p className="mb-8 text-sm leading-6 text-slate-300">Tell us where, when and who. We&apos;ll help shape a short escape at your pace.</p>
        <TripForm onGenerate={generate} onEdit={edit} serverErrors={fieldErrors} busy={phase === "loading"} />
        <PlanningCoverage coverage={coverage} />
      </div>

      {summaryRequest && (
        <section aria-labelledby="trip-summary-heading" className="mt-6 border-y border-white/15 py-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 id="trip-summary-heading" ref={summaryHeading} tabIndex={-1} className="text-sm font-semibold text-amber-100 focus-visible:outline-2 focus-visible:outline-amber-200">
              {!request && stale ? "Previous trip at a glance" : "Your trip at a glance"}
            </h3>
            {phase === "loading" && <button className="trip-text-button shrink-0 text-xs" type="button" onClick={cancel}>Cancel generation</button>}
          </div>
          <TripSummary request={summaryRequest} />
        </section>
      )}

      <div aria-live="polite" aria-atomic="true" className="mt-4">
        {phase === "loading" && <p className="text-sm leading-6 text-amber-100" role="status">Shaping your itinerary and checking the route. This can take up to 30 seconds.</p>}
        {phase === "done" && <p className="sr-only" role="status">Your itinerary is ready below.</p>}
        {message && phase !== "error" && <p className="text-sm text-slate-300">{message}</p>}
      </div>

      {phase === "error" && (
        <div role="alert" className="mt-5 rounded-2xl border border-rose-200/30 bg-rose-950/40 p-5 text-rose-100">
          <p tabIndex={-1} ref={errorHeading} className="text-sm leading-7">{message}</p>
          {Object.keys(fieldErrors).length > 0
            ? <p className="mt-3 text-xs leading-6">Update the highlighted answers above, then choose Generate trip again.</p>
            : <button className="trip-secondary mt-4" type="button" onClick={() => { if (request) void generate(request); }}>Try again</button>}
        </div>
      )}

      {result && <ItineraryView itinerary={result.itinerary} request={result.request} stale={stale} headingRef={resultsHeading} />}
    </section>
  );
}