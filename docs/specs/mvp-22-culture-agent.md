# Spec: Culture agent and final integration

**Milestone:** Multi-agent planner - **Status:** Approved; implemented, verification in progress

## 1. Why
As a traveller, I want activity ideas matched to my interests and the available destinations, so my trip reflects the culture I came to experience.

## 2. Done when
- [ ] The agent suggests suitable cultural and interest-based activities for covered cities, including the group's stated accessibility needs when supplied.
- [ ] After all four agent specs are approved and implemented, the planner combines their independent advice into the existing day cards, with route and budget checks preserved.
- [ ] If any agent or the composer fails, the app offers a safe retry and never displays a partial or unchecked plan.

## 3. Not now
- Verified opening hours, live event listings, reservations, guaranteed accessibility or claims of cultural expertise.
- New destinations, form fields, model provider, dependencies or UI redesign.

---

## 4. Plan
**File and inputs:** `lib/agents/culture.ts`; accept validated interests, covered city names, dates, traveller counts and optional mobility needs, plus an abort signal. Use the shared model and structured output. Suggestions must be considerate, age-appropriate and possible within the planned group context; advise checking venue accessibility rather than claiming it is available.

**Proposed strict Zod output:** `CultureAdvice = { cities: { city: string, ideas: { activity: string, interest: string, practicalNote: string }[] }[] }`. Limit and validate city entries against covered cities, restrict interests to submitted interests (including the supplied Other text), and bound all text and arrays. Suggestions are unverified ideas, not proof of opening hours or availability; the composer chooses only ideas for cities on the validated route. Review narrative for respectful language and avoid invented claims.

**Final integration, gated on all four approvals:** add a composer module using the existing system prompt, `GEMINI_MODEL`, structured `Itinerary` output and `validateGeneratedPlan`. Update the itinerary route to call the four agents concurrently after existing request/reference/quote checks, then call the composer with their validated outputs. Apply the logistics and budget cross-checks from their specs, and preserve all existing route error envelopes. This integration is not authorized until all four specs are approved. Implement agents one at a time, running a key-free build after each; integrate only after the fourth is complete, and build again after integration.

### Shared integration and safeguards
Each agent is independently reviewable and can be implemented and tested behind the existing planner without changing the live route. After all four agent specs are approved and implemented, the culture spec's integration task switches `POST /api/itinerary` to start all four agents concurrently with `Promise.all`, then sends their four validated outputs to a composer. The composer uses Gemini Flash-Lite and `Output.object` with the existing `Itinerary` schema; the existing `validateGeneratedPlan` remains the final authority for dates, cities, route continuity, reference-grounded travel times and the maximum budget. Keep the current API response shape and UI unchanged.

All agents receive the same validated request and prepared reference context independently; no agent depends on another's output. The server validates each strict Zod output and request-specific facts before composition. Stop on any agent failure or invalid output, return existing safe errors, and do not publish a partial or unchecked itinerary. Propagate cancellation and the shared request timeout to all calls; cancel outstanding siblings on failure, use no automatic retries, and do not log personal details. Preserve preflight, currency-rate verification, the existing model constant and server-only key handling. Weather remains a separate non-blocking forecast after generation; agents must not fabricate live forecasts, prices, availability or bookings.

This proposal adds four parallel model calls plus one sequential composer call per generation, compared with one today. It may increase quota usage, cost and latency; the overall timeout and provider limits still apply. No claim of free usage or guaranteed speed is made. Integration should be measured with mocked tests and, if available, a small live test, without logging trip details.

## 5. Tasks
- [x] Approve this spec independently before implementing its agent.
- [ ] Implement the agent and strict schema; validate its output against the input and reviewed references.
- [ ] Add targeted tests for normal, invalid, out-of-scope, cancellation and provider-failure cases.
- [ ] Run `npm run build` without an API key after this agent; run lint and applicable tests.
- [ ] Once all four specs are approved and agents built, integrate parallel execution and the composer; test concurrency, cancellation, invalid output, safe failures and final validation.
- [ ] Run a key-free build after integration; check itinerary generation, editing, chat, weather and currency remain compatible.

## 6. Check
- [ ] Each acceptance criterion is verified, including friendly failure handling after integration.
- [ ] Review `docs/critic-checklist.md`; run `npm test`, `npm run lint`, and `npm run build` without an API key.

## Current implementation
The latest approved flow runs season, logistics and culture concurrently, composes a route-checked draft, then has the budget agent estimate that actual draft. Existing final itinerary and budget validation remains in place. This supersedes the earlier four-parallel-agent sequence above. Unit and integration tests use simulated model responses; one synthetic multi-agent provider run completed successfully. Human review of narrative quality remains a separate check. Activity and cost reference datasets are not yet available: culture suggestions and budget amounts are model-generated, unverified ideas and estimates, not verified facts or prices. The logistics agent uses reviewed route data; the optional OSRM tool is not used to override reviewed planning times.
