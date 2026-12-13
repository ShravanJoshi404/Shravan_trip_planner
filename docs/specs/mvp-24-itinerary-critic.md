# Spec: Itinerary critic and guardrails

**Status:** Implemented and verified.

## Why
Review each generated itinerary for travel quality before showing it.

## Done when
- A structured critic scores itinerary-specific checklist concerns and returns pass or actionable fixes.
- Existing deterministic route, schema, date and budget checks remain mandatory; a critic cannot waive them.
- On a failed critique, the composer receives the draft and fixes once, the revised plan is re-budgeted and checked again, and a second failure returns a safe error. No further revisions.
- Provider failures, cancellation, invalid critic responses and timeouts do not expose raw errors or return an unchecked itinerary.

## Not now
The critic does not claim to verify deployment, source code, security configuration, actual venue availability or real prices. Those checklist items remain engineering checks.

## Plan
Use Gemini Flash-Lite with structured output and strict Zod validation. Judge pacing, seasonal suitability, accessibility needs, feasibility and unverified claims against supplied request/reference data, not invented facts. Return score 0-100, pass/fail and bounded fixes. Pass requires score >= 70 with no fixes; fail requires fixes. Existing server validation remains authoritative. Run after budget, then at most one rewrite and second review. Recalculate budget after revision. No model retries; respect the shared cancellation/timeout.

## Checks
Unit and integration tests cover pass, failed then fixed, repeated failure, invalid critic response, provider errors, cancellation, budget recheck, and exact one-revision limit. Run tests, lint and key-free build. Model judgment is probabilistic and cannot guarantee safety or factual accuracy.

A synthetic live request passed; one-revision and repeated-failure paths were verified with controlled tests. The critic score is an internal model judgment and is not a guarantee of factual accuracy.
