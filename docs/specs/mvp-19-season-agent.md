# Spec: Season agent

**Milestone:** Multi-agent planner - **Status:** Approved; implemented, verification in progress

## 1. Why
As a traveller, I want seasonal advice matched to my trip dates and destinations, so activities account for typical conditions without presenting them as a forecast.

## 2. Done when
- [ ] The agent uses the reviewed seasonal guidance for each covered city and relevant trip date, including month boundaries.
- [ ] The resulting itinerary and tips take relevant seasonal cautions into account, without inventing forecasts.
- [ ] If agent output is invalid or generation fails, the planner gives a safe retry message and returns no unchecked plan.

## 3. Not now
- Historical weather or changes to the existing weather cards. Forecasts are optional, separate from seasonal guidance, and never block the agent when unavailable.
- New destination coverage or newly invented seasonal reference data.

---

## 4. Plan
**File and inputs:** `lib/agents/season.ts`; accept validated `TripRequest`, the relevant `PlanningContext.seasons` for all eligible cities and days, and an abort signal. Use the existing shared model constant and structured-output API. The later approved agent description adds optional Open-Meteo forecasts within the existing forecast window; unavailable forecasts do not block seasonal guidance.

**Proposed strict Zod output:** `SeasonAdvice = { entries: { day: integer, date: ISO date, city: string, season: string, considerations: string[] }[] }`. Every supplied eligible city/day pair appears exactly once, with the matching date and season label; arrays and text have small explicit bounds. Validate pairs and labels against `context.seasons`, and prompt the model to express only the corresponding reference notes, with no invented temperatures or weather forecast. The composer selects guidance for the cities it actually uses. Schema validation cannot prove narrative fidelity, so test representative prompts and reject reference-contradicting structured identifiers; preserve existing deterministic seasonal tips.

### Shared integration and safeguards
Each agent is independently reviewable and can be implemented and tested behind the existing planner without changing the live route. After all four agent specs are approved and implemented, the culture spec's integration task switches `POST /api/itinerary` to start all four agents concurrently with `Promise.all`, then sends their four validated outputs to a composer. The composer uses Gemini Flash-Lite and `Output.object` with the existing `Itinerary` schema; the existing `validateGeneratedPlan` remains the final authority for dates, cities, route continuity, reference-grounded travel times and the maximum budget. Keep the current API response shape and UI unchanged.

All agents receive the same validated request and prepared reference context independently; no agent depends on another's output. The server validates each strict Zod output and request-specific facts before composition. Stop on any agent failure or invalid output, return existing safe errors, and do not publish a partial or unchecked itinerary. Propagate cancellation and the shared request timeout to all calls; cancel outstanding siblings on failure, use no automatic retries, and do not log personal details. Preserve preflight, currency-rate verification, the existing model constant and server-only key handling. The season agent may also fetch a non-blocking forecast independently of its reviewed seasonal notes; agents must not fabricate live forecasts, prices, availability or bookings. Existing day-card forecasts remain separate.

This proposal adds four parallel model calls plus one sequential composer call per generation, compared with one today. It may increase quota usage, cost and latency; the overall timeout and provider limits still apply. No claim of free usage or guaranteed speed is made. Integration should be measured with mocked tests and, if available, a small live test, without logging trip details.

## 5. Tasks
- [x] Approve this spec independently before implementing its agent.
- [x] Implement the agent and strict schema; validate its output against the input and reviewed references.
- [x] Add targeted tests for normal, invalid, out-of-scope, cancellation and provider-failure cases.
- [x] Run `npm run build` without an API key after this agent; run lint and applicable tests.

## 6. Check
- [ ] Each acceptance criterion is verified, including friendly failure handling after integration.
- [ ] Review `docs/critic-checklist.md`; run `npm test`, `npm run lint`, and `npm run build` without an API key.

## Implementation note
The standalone agent has been implemented and tested with mocked model and forecast responses. It is not connected to the live planner yet; end-to-end itinerary behavior and friendly route errors remain for the separately approved integration. Forecasts are optional and do not influence the model-generated reference-only advice.

## Current implementation
The latest approved flow runs season, logistics and culture concurrently, composes a route-checked draft, then has the budget agent estimate that actual draft. Existing final itinerary and budget validation remains in place. This supersedes the earlier four-parallel-agent sequence above. Unit and integration tests use simulated model responses; one synthetic multi-agent provider run completed successfully. Human review of narrative quality remains a separate check. Activity and cost reference datasets are not yet available: culture suggestions and budget amounts are model-generated, unverified ideas and estimates, not verified facts or prices. The logistics agent uses reviewed route data; the optional OSRM tool is not used to override reviewed planning times.
