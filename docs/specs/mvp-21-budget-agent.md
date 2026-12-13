# Spec: Budget agent

**Milestone:** Multi-agent planner - **Status:** Approved; implemented, verification in progress

## 1. Why
As a traveller, I want a realistic group spending plan within my maximum budget, so estimated costs are transparent rather than presented as live prices.

## 2. Done when
- [ ] The agent proposes whole-group daily INR estimates whose total does not exceed the validated maximum budget.
- [ ] The composer uses the approved daily estimates, and the itinerary continues to label all costs as predictions, not quotes.
- [ ] If the agent cannot form a plausible plan within the limit or returns invalid estimates, the user receives a safe error or an actionable budget message.

## 3. Not now
- Live rates or ticket prices, booking, guaranteed affordability, forced price reductions, or new currency support.
- Altering the currently approved budget scope or foreign-currency quote validation.

---

## 4. Plan
**File and inputs:** `lib/agents/budget.ts`; accept validated `TripRequest` (including the verified INR ceiling), relevant covered cities and trip duration, and an abort signal. Independently propose budget guidance using the shared model; no agent result is needed first.

**Proposed strict Zod output:** `BudgetAdvice = { status: "feasible" | "infeasible", dailyEstimates: { day: integer, estCostINR: integer }[], explanation: string }`. For feasible results require exactly one ordered entry per day, nonnegative whole INR amounts and a sum at or below the requested maximum. For infeasible results require no daily estimates; return an actionable existing-style budget error instead of composing. Validate amounts and totals, and retain the predicted-estimate disclaimer and current scope. The composer must use the validated day estimates exactly; cross-check final costs against them and the existing budget validator. These are model predictions, not verified market prices: passing arithmetic checks does not establish real-world affordability. An agent's infeasible assessment is not proof no trip is possible.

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
