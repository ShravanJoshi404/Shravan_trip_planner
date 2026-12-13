"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { TripRequest, FieldErrors } from "@/lib/trip-request";
import type { Itinerary } from "@/lib/itinerary";
import { ItineraryResponse, PlannerErrorResponse, checkItineraryRequest } from "@/lib/itinerary";
import { resolveCity } from "@/lib/india-places";
import { useTripConversation } from "@/components/use-trip-conversation";
import { emptyTripDraft } from "@/lib/trip-draft";
import type { TripDraft } from "@/lib/trip-draft";

type Phase = "editing" | "loading" | "done" | "error";
type Result = { request: TripRequest; itinerary: Itinerary };
const EMPTY_ERRORS: FieldErrors = {};

function usePlannerState() {
  const [draft, setDraft] = useState(emptyTripDraft);
  const [request, setRequest] = useState<TripRequest | null>(null);
  const [phase, setPhase] = useState<Phase>("editing");
  const [result, setResult] = useState<Result | null>(null);
  const [stale, setStale] = useState(false);
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>(EMPTY_ERRORS);
  const version = useRef(0);
  const active = useRef<AbortController | null>(null);
  const conversation = useTripConversation(result, stale || phase === "loading");

  useEffect(() => () => active.current?.abort(), []);
  function edit(next: TripDraft) {
    setDraft(next);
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
      conversation.resetConversation();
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

  return { draft, request, phase, result, stale, message, fieldErrors, edit, cancel, generate, conversation };
}

const TripContext = createContext<ReturnType<typeof usePlannerState> | null>(null);

export function TripProvider({ children }: { children: ReactNode }) {
  const state = usePlannerState();
  return <TripContext.Provider value={state}>{children}</TripContext.Provider>;
}

export function useTrip() {
  const state = useContext(TripContext);
  if (!state) throw new Error("Trip components require TripProvider.");
  return state;
}
