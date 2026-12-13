# Spec: Specific itinerary activities

**Status:** Implemented and verified.

## Why
Travelers need useful, concrete suggestions for what to do, not generic directions to find landmarks or local food themselves.

## Done when
- Sightseeing days name a suitable place or specific locally distinctive experience and say what to do there, for supported destinations.
- Culture agent and composer avoid vague filler; the critic flags an entire sightseeing day without a specific recommendation and requests a revision.
- Required rest, slower pacing, mobility needs and long-transfer days are respected. No accessibility, opening hours, prices, or activity availability is invented or guaranteed.
- If the model cannot confidently identify a suitable place, it does not fabricate one; existing review and validation failure handling applies.

## Plan
Strengthen shared planning instructions, culture generation and the critic; preserve the existing route, budget, weather and one-revision checks. Suggestions remain model-generated and unverified because the project has no reviewed attractions database. Check a representative real generated itinerary and a critic example; run tests, lint, and key-free build.

Verification: a synthetic vague itinerary was flagged by the live critic; a separate synthetic itinerary included named places and locally specific food. Tests, lint and key-free production build passed. Model-generated suggestions remain unverified and require confirmation.
