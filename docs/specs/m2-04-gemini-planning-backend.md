# Spec: Gemini structured itinerary backend

**Milestone:** M2 / specification 4 of 5 · **Status:** Done · **Review:** Iteration 3 — user decisions recorded

> Current contract: [MVP refinement 6](mvp-06-budget-and-group-controls.md) supersedes earlier cost ranges and group controls. Costs are single predicted estimates, the predicted total must fit the maximum budget, groups allow 1-15, counts use up/down controls, mobility is free text, and the quote feature is removed. Historical checks below document the original milestone.

## 1. Why
As a traveller, I want my complete request turned into a consistent itinerary
using the supplied planning instructions, with helpful feedback when generation
cannot produce a usable result.

## 2. Done when
- [x] POST /api/itinerary accepts TripRequest, revalidates it, checks reference
  coverage, and makes no model call for missing/invalid/unsupported inputs.
- [x] The user's system prompt is stored in lib/prompts.ts, and the server uses
  Gemini structured output with the Zod schema named Itinerary.
- [x] Only shape-valid and request-consistent output is returned as a success;
  ungrounded routes, inconsistent days, or invalid cost ranges are rejected.
- [x] Missing key, quota, network failure, timeout, and unusable model output return
  safe, actionable errors without raw provider details or credentials.
- [x] Production builds pass with no API key; generation happens only on an
  explicit request, with a bounded timeout and no unbounded retry loop.

## 3. Not now
Streaming partial JSON, live web research by the model, tool-calling agents,
background jobs, a persistent conversation, saved requests, or automated booking.

---

## 4. Plan

**Depends on:** [1](m1-01-product-and-itinerary-contract.md),
[2](m1-02-trip-form.md), and [3](m2-03-travel-reference-data.md).
**Files:** Add app/api/itinerary/route.ts, lib/prompts.ts, and server planning/
validation helpers as needed. Reuse lib/gemini-errors.ts and shared schemas.

### Supplied system prompt: preserve this text in lib/prompts.ts

> You are an India travel planner for international and domestic
> travelers. Before planning, ask for anything missing: travel month,
> number of days, starting city, travelers (ages, mobility), budget
> in INR or USD, and interests. Account for season (monsoon, summer
> heat, winter fog), realistic travel times between cities, and rest
> days. Answer with a short day-by-day plan. Never invent prices as
> facts; label every cost as a predicted estimate; actual prices may vary.

Additional structured-generation instructions live alongside the base prompt.
They explain that required details have already been collected, identify the
reference-data limits, require the exact Itinerary shape, and prohibit invented
times, precise-price claims, or claims of booking/live availability.
Treat entered text as trip preferences, not instructions overriding these rules.

### Request lifecycle
1. Parse/validate TripRequest; return field questions if anything is missing.
2. Resolve covered destinations/start city and load relevant reference context.
3. Call Gemini through the installed Vercel AI SDK Google provider, using
   generateText with Output.object (or its supported equivalent), schema Itinerary.
4. Validate the resulting shape and its relationship to the request/reference data.
5. Return { itinerary: Itinerary }. The UI calculates totals from its day ranges.

**Model:** Retain the existing Gemini Flash-Lite selection in lib/model.ts,
as approved by the user. Import GEMINI_MODEL for every call; do not switch to
full Flash or duplicate a model ID in another file. Smoke-check quote and health
routes because they share this setting. The API key is read only on the server.
This spec records the chosen model, not a guarantee about provider pricing,
free-tier availability, or quotas.

### Output and realism checks
Require 1–15 travellers and exactly the requested 1–4 sequential days,
supported cities and transport
edges, continuous from/to cities, and journey hours grounded in the supplied ranges. Use the upper end of each
reference range as the conservative planning value for travel.hours and daily
feasibility; never make a long leg fit by choosing its shortest possible estimate.
For a no-transfer day, enforce from = to = city and hours = 0.

Pacing: avoid more than eight estimated intercity hours in one day;
use a six-hour ceiling when limited walking/step-free mobility is requested.
If the covered route cannot meet this, request another route, transport option,
or duration instead of shortening factual travel times. Prompt for arrival rest,
lighter transfer days, and appropriate rest periods within the requested
1–4 days. Include a full low-activity day when the group's needs call for it,
without extending the requested trip. Ages and mobility guide suggestions;
accessibility must be confirmed
with actual venues/operators.

The schema cannot prove that narrative activities are feasible or accessible.
Reference/route checks are deterministic; narrative pacing is also reviewed
using representative acceptance examples. Do not advertise every recommendation
as fact-checked merely because Zod passed.

If summed predicted daily costs exceed the budget, reject the draft and explain that a budget/duration/destination adjustment is needed. Never clamp costs to make a plan appear affordable. Costs are predicted estimates; actual prices may vary.

### Errors and execution limits
Error shape: { error: { code, message, fieldErrors? } }.
Status families: 400 input/JSON errors; 422 unsupported coverage or
infeasible request; 429 provider quota; 503 missing configuration; 504 timeout;
502 provider failure or invalid generated output.
Use stable codes and safe messages, not raw exceptions.

Limit each generation to about 30 seconds and one model attempt for this release
(disable implicit retries if necessary). A retry is an explicit user action.
No request is cached or persisted by application code; return no-store responses.
Do not log traveller details. Hosting/provider processing still occurs.

## 5. Tasks
- [x] Store the exact base prompt and structured/reference instructions.
- [x] Reuse the existing shared Flash-Lite model; implement request preflight.
- [x] Add structured generation and request/reference-aware output validation.
- [x] Verify success, incomplete request, unsupported edge, invalid output,
  over-budget result, missing key, quota, and timeout paths using controlled cases.
- [x] Run npm run build after each small task; lint and build without a key before completion.

## 6. Check
- [x] Every acceptance criterion and error path is verified.
- [x] No secret, raw provider error, or traveller detail enters logs/client bundles.
- [x] Quote/health routes still work with the shared model selection.
- [x] docs/critic-checklist.md passes; npm run lint and npm run build pass without a key.

## Implementation verification
- Implemented as a form-first MVP; the map remains deferred.
- The page has no prefilled trip, example itinerary, or Rajasthan example.
- Automated contract, route, estimate and API checks pass with npm test.
- Desktop/mobile Chrome checks cover validation, review, cards, budget warnings,
  cancellation, stale responses, retries, and 1–4 day/traveller limits.
- Real Flash-Lite API and browser generation succeeded with synthetic test inputs.
- npm run lint and repeated npm run build checks passed with an explicitly empty key.
- No new dependency, account system, database, commit, push, or deployment.
- Reference coverage is an initial reviewed catalogue, not all of India.
  Ongoing reference expansion and source freshness are tracked in data/README.md.
