# Spec: Season, travel-time, and destination reference data

**Milestone:** M2 / specification 3 of 5 · **Status:** Done · **Review:** Iteration 3 — user decisions recorded

> Current contract: [MVP refinement 6](mvp-06-budget-and-group-controls.md) supersedes earlier cost ranges and group controls. Costs are single predicted estimates, the predicted total must fit the maximum budget, groups allow 1-15, counts use up/down controls, mobility is free text, and the quote feature is removed. Historical checks below document the original milestone.

## 1. Why
As a traveller, I want the planner to use grounded seasonal guidance and realistic
journey times, so my trip is not built around invented travel assumptions.

The repository names india-travel-times.json and india-seasons.json in data/README.md,
but those datasets are currently missing. They must be supplied and checked
before the generation backend is considered ready.

## 2. Done when
- [x] Bundled reference data documents supported destinations, accepted city names,
  month-by-month seasonal guidance, and journey-time ranges with source/review details.
- [x] Every reference file passes its Zod schema; duplicate identifiers, missing
  months, and invalid/reversed time ranges fail verification.
- [x] Before any model call, the backend can resolve a supported request to a
  destination/city set and relevant season/travel data.
- [x] Unsupported destinations, unavailable starting-city links, and missing
  reference coverage produce a useful correction message, never invented values.
- [x] The form shows current verified planning coverage without a hardcoded
  Rajasthan-only restriction. Examples use 1–4 days and 1–4 travellers; examples
  do not determine which destinations the product supports.

## 3. Not now
Live traffic, transport schedules, weather forecasts, route scraping, current
ticket prices, claims of verified accessibility, or guaranteeing all city pairs
across India before their data is available.

---

## 4. Plan

**Depends on:** [Specs 1](m1-01-product-and-itinerary-contract.md)
and [2](m1-02-trip-form.md).
**Files:** Add data/india-destinations.json, data/india-seasons.json,
data/india-travel-times.json, lib/travel-reference.ts, and source/coverage notes
in data/README.md.

### Data shapes
All are Zod-validated data, not prompt text assembled from model guesses.

- **Destinations:** independently defined stable destination IDs, display names,
  supported city IDs and aliases, reference coverage status,
  and any reviewed route/start-city limitations.
- **Seasons:** destination/city ID, month 1–12, concise suitability guidance,
  monsoon/heat/fog caveats where relevant, and source URL/publisher/review date.
  A covered destination must have all 12 months represented.
- **Travel edges:** origin city ID, destination city ID, mode, hours {min,max},
  a short explanation of what the range includes, source URL/publisher/review date.
  Direction is explicit: a reverse journey is usable only if documented.
  Transport durations use consistent door-to-door assumptions, including airport
  or station access/check-in buffers where relevant.

### Preparation and use
Research reusable primary/authoritative sources during implementation; record
licensing/redistribution terms and retrieval dates. Label ranges as typical
estimates, not live timetable guarantees. Review derived estimates explicitly.
Do not ship fictional production facts or silently treat sample fixtures as data.

The product targets travel across India. Rajasthan is only an illustrative
example, not a pilot boundary, mandatory starting region, or state-specific gate.
Build a reusable destination/route catalogue whose verified coverage can grow
across regions as the season and travel-time data is completed.

These reference datasets remain a work in progress. Approval of this spec does
not declare them complete or allow invented values. Record the actually verified
cities, connections, and seasonal entries before marking this spec Done.
An entered destination without verified coverage shows
"Planning for this destination is not available yet" beside the form, together
with supported alternatives. No model call is made for an unsupported request.

For a region request, provide Gemini the covered cities and permitted connections;
for named cities, require those names to resolve unambiguously. Ask the user to
clarify ambiguous or unsupported names. Never ask Gemini to invent a route edge.

Season and journey ranges enter the model context in spec 4 and are checked
again against its result. A route absent from the data is rejected. There is
no hidden fallback to the model's memory.

Rest and pacing instructions use age bands/group mobility plus journey times: arrival
settling-in, lighter transfer days, and regular low-activity periods. These are
planning instructions, not claims of exact future conditions.

**Model call:** None. This is the grounded context needed by the later call.

## 5. Tasks
- [x] Research sources across intended destinations and document verified coverage,
  remaining data gaps, and duration assumptions without a Rajasthan-only gate.
- [x] Add the three reference datasets and their Zod schemas/loaders.
- [x] Implement name resolution and preflight coverage checks.
- [x] Verify complete months, supported entry routes, and an unknown-city case.
- [x] Run npm run build after each small task; run lint before completion.

## 6. Check
- [x] Every acceptance criterion is verified with reviewed reference data.
- [x] No fabricated sources, placeholder production times, or unsourced seasons.
- [x] Coverage gaps and freshness limits are visible and actionable.
- [x] docs/critic-checklist.md passes; npm run lint and npm run build pass with no key.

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
