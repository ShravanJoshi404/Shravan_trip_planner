# Spec: Edit the generated itinerary

**Milestone:** MVP refinement 14 - **Status:** Done

## 1. Why
Travelers can discuss a change in chat and then apply it to their itinerary.

## 2. Done when
- [x] The header says Back to form.
- [x] Edit trip opens a place to review or enter an instruction, prefilled from the latest chat question when available.
- [x] Applying the edit revises the cards and trip flow using the request and conversation as context, subject to existing day, India, route, mobility and budget limits.
- [x] Unsupported or unclear requests explain the issue and keep the original itinerary; failures and cancellation preserve it too.
- [x] The chat and edit interface never claim that a suggestion already changed the trip.

## 3. Not now
Bookings, live data, changing form fields via chat, or changing the original trip duration, budget, group or destination list. Direct those changes to Back to form.

## 4. Plan
Add a contextual bounded server endpoint using Gemini Flash-Lite structured output; validate original and edited itineraries, enforce any extracted city-day count constraints and the existing request/route/budget contract. Chat history is untrusted context, and only the user's instruction requests a change. Place Edit trip next to the itinerary and let travelers review the instruction before applying. Abort on navigation/edit, retain the previous plan on failure, and clear old trip conversation on success. No new dependencies or persistent storage.

## 5. Tasks
- [x] Implement server validation and structured editing.
- [x] Add edit interaction and update chat language.
- [x] Verify meaningful API and UI cases, lint, tests and key-free build.

## 6. Check
- [x] Review acceptance criteria and critic checklist; record limitations.


Verified: 21 automated tests, lint, key-free build, and a synthetic live Flash-Lite edit. Browser checks covered chat-prefilled editing, failure preservation, updated cards and timeline, mobile fit and returning to the populated form. The AI interprets natural language; city-day counts extracted by the model are checked against the output, but the interpretation and activity quality still require traveler review. Edits retain the original form constraints. Deployment checks are deferred until the user requests a push.

## Chat integration refinement
The user moved itinerary editing into the chat panel. Travelers enter a change and choose Apply change, or apply their last chat request. The separate itinerary edit panel is removed; the same validation and cancellation behavior apply.

Verified the chat-based edit action at desktop and mobile widths with simulated requests; the existing edit API validation and chat state tests passed.
