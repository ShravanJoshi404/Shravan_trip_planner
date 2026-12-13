"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { TripRequest, INTERESTS, MAX_TRAVELERS, MONTHS, TRAVELER_GROUPS, travelerCount, fieldErrorsFrom, parseBudget } from "@/lib/trip-request";
import { placeErrors, destinationTokens, matchDestination, matchCity } from "@/lib/india-places";
import type { FieldErrors } from "@/lib/trip-request";
import { useTrip } from "@/components/trip-provider";
import { PlanningCoverage } from "@/components/planning-coverage";
import type { Coverage } from "@/components/planning-coverage";

const inputId = (path: string) => "trip-" + path.replaceAll(".", "-");
const numeric = (value: string) => value === "" ? Number.NaN : Number(value);

function Question({ path, label, help, error, children }: {
  path: string; label: string; help?: string; error?: string; children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={inputId(path)} className="block text-sm font-medium text-slate-100">{label}</label>
      {children}
      {help && <p id={inputId(path) + "-help"} className="mt-2 text-xs leading-5 text-slate-400">{help}</p>}
      {error && <p id={inputId(path) + "-error"} className="mt-2 text-sm text-rose-200">{error}</p>}
    </div>
  );
}

export function TripForm({ onGenerate, coverage }: {
  onGenerate: (request: TripRequest) => void;
  coverage: Coverage;
}) {
  const { draft, edit: updateDraft, fieldErrors: serverErrors, phase } = useTrip();
  const busy = phase === "loading";
  const [localErrors, setLocalErrors] = useState<FieldErrors>({});
  const errors = { ...localErrors, ...serverErrors };
  const corrections = destinationTokens(draft.regionOrCities).map((token) => ({ token, match: matchDestination(token) })).filter(({ match }) => match?.corrected);
  const startingMatch = matchCity(draft.startingCity);

  useEffect(() => {
    const first = Object.keys(serverErrors)[0];
    if (first) document.getElementById(inputId(first))?.focus();
  }, [serverErrors]);

  function edit(next: typeof draft) {
    setLocalErrors({});
    updateDraft(next);
  }

  function control(path: string, help = false) {
    return {
      id: inputId(path),
      className: "trip-input mt-2",
      "aria-invalid": Boolean(errors[path]),
      "aria-describedby": [
        help ? inputId(path) + "-help" : "",
        errors[path] ? inputId(path) + "-error" : "",
      ].filter(Boolean).join(" ") || undefined,
    };
  }

  function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = TripRequest.safeParse({
      ...draft,
      month: numeric(draft.month), days: numeric(draft.days),
      budgetINR: parseBudget(draft.budgetINR),
      otherInterests: draft.interests.includes("Other") ? draft.otherInterests : undefined,
    });
    if (!parsed.success) {
      const next = fieldErrorsFrom(parsed.error.issues);
      setLocalErrors(next);
      const first = Object.keys(next)[0];
      document.getElementById(inputId(first))?.focus();
      return;
    }
    const geographicErrors = placeErrors(parsed.data.regionOrCities, parsed.data.startingCity);
    if (Object.keys(geographicErrors).length) {
      setLocalErrors(geographicErrors);
      document.getElementById(inputId(Object.keys(geographicErrors)[0]))?.focus();
      return;
    }
    setLocalErrors({});
    onGenerate(parsed.data);
  }

  return (
    <form onSubmit={submit} noValidate className="compact-trip-form" aria-labelledby="trip-form-heading">
      {Object.keys(errors).length > 0 && (
        <div role="alert" className="rounded-xl border border-rose-300/30 bg-rose-950/40 p-4 text-sm text-rose-100">
          Please answer the highlighted questions before planning.
        </div>
      )}

      <fieldset>
        <legend className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <span className="trip-step" aria-hidden="true">01</span>Your journey
        </legend>
        <div className="journey-fields grid grid-cols-2 gap-3">
          <Question path="regionOrCities" label="Region or cities" help="India only. Separate cities with commas." error={errors.regionOrCities}>
            <input {...control("regionOrCities", true)} value={draft.regionOrCities} maxLength={200}
              placeholder="Where would you like to go?" autoComplete="off"
              onChange={(event) => edit({ ...draft, regionOrCities: event.target.value })} />
          </Question>
          {corrections.length > 0 && <p className="col-span-2 text-xs text-amber-100" role="status">Recognized as: {corrections.map(({ token, match }) => token + " → " + match?.name).join(", ")}</p>}
          <Question path="startingCity" label="Starting city in India" help="Your Indian arrival city." error={errors.startingCity}>
            <input {...control("startingCity", true)} value={draft.startingCity} maxLength={100}
              placeholder="Enter your starting city" autoComplete="off"
              onChange={(event) => edit({ ...draft, startingCity: event.target.value })} />
          </Question>
          {startingMatch?.corrected && <p className="col-span-2 text-xs text-amber-100" role="status">Starting city recognized as {startingMatch.value.name}.</p>}
          <Question path="month" label="Travel month" error={errors.month}>
            <select {...control("month")} value={draft.month} onChange={(event) => edit({ ...draft, month: event.target.value })}>
              <option value="">Choose a month</option>
              {MONTHS.map((month, i) => <option key={month} value={i + 1}>{month}</option>)}
            </select>
          </Question>
          <Question path="days" label="Number of days" help="1–4 days in India." error={errors.days}>
            <select {...control("days", true)} value={draft.days} onChange={(event) => edit({ ...draft, days: event.target.value })}>
              <option value="">Choose trip length</option>
              {[1, 2, 3, 4].map((day) => <option key={day} value={day}>{day} {day === 1 ? "day" : "days"}</option>)}
            </select>
          </Question>
        </div>
        <PlanningCoverage coverage={coverage} />
      </fieldset>

      <fieldset>
        <legend className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <span className="trip-step" aria-hidden="true">02</span>Your people
        </legend>
        <div id="trip-travelers" tabIndex={-1} role="group" aria-label="Traveller counts"
          aria-describedby={errors.travelers ? "trip-travelers-error" : "trip-travelers-total"}
          className="min-w-0">
          <div className="grid grid-cols-3 gap-2">
            {TRAVELER_GROUPS.map((group) => (
              <Question key={group.key} path={"travelers." + group.key} label={group.label} error={errors["travelers." + group.key]}>
                <div className="trip-counter mt-2">
                  <input {...control("travelers." + group.key)} type="number" inputMode="numeric" step={1} min={0}
                    max={Math.max(0, MAX_TRAVELERS - travelerCount(draft.travelers) + draft.travelers[group.key])}
                    value={draft.travelers[group.key]}
                    onChange={(event) => edit({ ...draft, travelers: { ...draft.travelers, [group.key]: Number(event.target.value) } })} />
                  <div className="trip-counter-arrows">
                    <button type="button" aria-label={"Increase " + group.key} disabled={travelerCount(draft.travelers) >= MAX_TRAVELERS}
                      onClick={() => edit({ ...draft, travelers: { ...draft.travelers, [group.key]: draft.travelers[group.key] + 1 } })}>
                      <span aria-hidden="true">▲</span>
                    </button>
                    <button type="button" aria-label={"Decrease " + group.key} disabled={draft.travelers[group.key] <= 0}
                      onClick={() => edit({ ...draft, travelers: { ...draft.travelers, [group.key]: Math.max(0, draft.travelers[group.key] - 1) } })}>
                      <span aria-hidden="true">▼</span>
                    </button>
                  </div>
                </div>
              </Question>
            ))}
          </div>
          <p id="trip-travelers-total" aria-live="polite" className="mt-2 text-xs text-slate-400">{travelerCount(draft.travelers)} of {MAX_TRAVELERS} travellers</p>
          {errors.travelers && <p id="trip-travelers-error" className="mt-2 text-sm text-rose-200">{errors.travelers}</p>}
        </div>
        <div className="mt-3">
          <Question path="mobility" label="Mobility needs" help="Describe specific needs, or enter None." error={errors.mobility}>
            <textarea {...control("mobility", true)} value={draft.mobility} rows={2} maxLength={500}
              placeholder="Walking, access or rest needs"
              onChange={(event) => edit({ ...draft, mobility: event.target.value })} />
          </Question>
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <span className="trip-step" aria-hidden="true">03</span>Your style
        </legend>
        <Question path="budgetINR" label="Maximum group budget (INR)" help="Maximum for everyone, for the whole trip." error={errors.budgetINR}>
          <input {...control("budgetINR", true)} inputMode="numeric" value={draft.budgetINR} maxLength={20}
            placeholder="₹ Total trip budget" onChange={(event) => edit({ ...draft, budgetINR: event.target.value })} />
        </Question>
        <details className="budget-notes mt-2 text-xs leading-5 text-slate-400">
          <summary className="trip-text-button">What does the budget include?</summary>
          <p className="mt-2">Accommodation, food, sightseeing and planned transport within India. Excludes international airfare, visas, insurance and purchases. Costs are predicted estimates; actual prices may vary.</p>
        </details>
        <fieldset className="mt-3" aria-describedby={errors.interests ? "trip-interests-error" : undefined}>
          <legend id="trip-interests" tabIndex={-1} className="text-sm font-medium text-slate-100">What interests you?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {INTERESTS.map((interest) => (
              <label key={interest} className="trip-interest">
                <input type="checkbox" value={interest} checked={draft.interests.includes(interest)}
                  onChange={(event) => edit({ ...draft, interests: event.target.checked
                    ? [...draft.interests, interest] : draft.interests.filter((value) => value !== interest) })} />
                <span>{interest}</span>
              </label>
            ))}
          </div>
          {errors.interests && <p id="trip-interests-error" className="mt-2 text-sm text-rose-200">{errors.interests}</p>}
        </fieldset>
        {draft.interests.includes("Other") && <div className="mt-4">
          <Question path="otherInterests" label="Your other interests" error={errors.otherInterests}>
            <input {...control("otherInterests")} value={draft.otherInterests} maxLength={200}
              onChange={(event) => edit({ ...draft, otherInterests: event.target.value })} />
          </Question>
        </div>}
      </fieldset>
      <div className="form-actions">
        <button type="submit" className="trip-primary shrink-0" disabled={busy}>{busy ? "Generating trip…" : "Generate trip"} <span aria-hidden="true">→</span></button>
        <p className="text-xs leading-5 text-slate-400">Generating sends your details to our AI planner. Predicted costs may vary. Return travel is not included.</p>
      </div>
    </form>
  );
}