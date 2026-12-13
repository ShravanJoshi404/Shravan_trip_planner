# Spec: Logistics agent

**Milestone:** Multi-agent planner - **Status:** Approved; implemented, verification in progress

## 1. Why
As a traveller, I want the trip to use feasible, reviewed connections and appropriate pacing, so travel days are realistic for my group.

## 2. Done when
- [ ] The agent proposes a continuous day-by-day route that starts in the requested starting city and covers each requested destination group within the trip length.
- [ ] Each transfer uses a reviewed directed connection and conservative upper-bound hours, within the existing mobility-dependent daily ceiling.
- [ ] The final itinerary follows the validated route and does not invent a connection; if validation or the agent fails, a safe error replaces an unchecked itinerary.

## 3. Not now
- Live transport schedules, traffic, booking, new routes or guaranteed accessibility.
- A different mobility or trip-length policy.

---

## 4. Plan
**File and inputs:** `lib/agents/logistics.ts`; accept validated `TripRequest`, covered cities, destination groups, starting city, suggested route, permitted directed edges and travel ceiling from `PlanningContext`, and an abort signal. Request a structured response using the shared model.

**Proposed strict Zod output:** `LogisticsAdvice = { days: { day: integer, city: string, travel: { mode: "none" | "road" | "rail" | "flight" | "ferry", from: string, to: string, hours: number }, pacing: string }[] }`. Require exactly the requested sequential days, canonical covered city names and destination coverage. Validate starting city and continuity, zero-hour stays, directed edge/mode and conservative maximum hours against the reference context, and the existing 6/8-hour ceiling. Optional mobility remains optional; if supplied, respect it without claiming confirmed access. The composer receives this route as binding; cross-check the resulting itinerary's day, city and travel fields against it as well as the existing final validator.

### Shared integration and safeguards
Each agent is independently reviewable and can be implemented and tested behind the existing planner without changing the live route. After all four agent specs are approved and implemented, the culture spec's integration task switches `POST /api/itinerary` to start all four agents concurrently with `Promise.all`, then sends their four validated outputs to a composer. The composer uses Gemini Flash-Lite and `Output.object` with the existing `Itinerary` schema; the existing `validateGeneratedPlan` remains the final authority for dates, cities, route continuity, reference-grounded travel times and the maximum budget. Keep the current API response shape and UI unchanged.

All agents receive the same validated request and prepared reference context independently; no agent depends on another's output. The server validates each strict Zod output and request-specific facts before composition. Stop on any agent failure or invalid output, return existing safe errors, and do not publish a partial or unchecked itinerary. Propagate cancellation and the shared request timeout to all calls; cancel outstanding siblings on failure, use no automatic retries, and do not log personal details. Preserve preflight, currency-rate verification, the existing model constant and server-only key handling. Weather remains a separate non-blocking forecast after generation; agents must not fabricate live forecasts, prices, availability or bookings.

This proposal adds four parallel model calls plus one sequential composer call per generation, compared with one today. It may increase quota usage, cost and latency; the overall timeout and provider limits still apply. No claim of free usage or guaranteed speed is made. Integration should be measured with mocked tests and, if available, a small live test, without logging trip details.

## 5. Tasks
- [x] Approve this spec independently before implementing its agent.
- [ ] Implement the agent and strict schema; validate its output against the input and reviewed references.
- [ ] Add targeted tests for normal, invalid, out-of-scope, cancellation and provider-failure cases.
- [ ] Run `npm run build` without an API key after this agent; run lint and applicable tests.

## 6. Check
- [ ] Each acceptance criterion is verified, including friendly failure handling after integration.
- [ ] Review `docs/critic-checklist.md`; run `npm test`, `npm run lint`, and `npm run build` without an API key.

## Current implementation
The latest approved flow runs season, logistics and culture concurrently, composes a route-checked draft, then has the budget agent estimate that actual draft. Existing final itinerary and budget validation remains in place. This supersedes the earlier four-parallel-agent sequence above. Unit and integration tests use simulated model responses; one synthetic multi-agent provider run completed successfully. Human review of narrative quality remains a separate check. Activity and cost reference datasets are not yet available: culture suggestions and budget amounts are model-generated, unverified ideas and estimates, not verified facts or prices. The logistics agent uses reviewed route data; the optional OSRM tool is not used to override reviewed planning times.

## Route reliability refinement
If the AI returns invalid or unparseable route advice, construct the preflight's suggested route using only validated directed reference edges and conservative upper-bound hours, then run the same route validator. A provider outage or cancellation remains an error rather than silently inventing a route. This avoids making users retry for an AI formatting or routing mistake; no unsupported routes are added.
