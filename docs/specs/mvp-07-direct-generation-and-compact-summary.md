# Spec: Direct trip generation and compact summary

**Milestone:** MVP refinement 7 - **Status:** Done (approved by the user's implementation request)

## 1. Why
As a traveller, I want one Generate trip action after filling in my answers, followed by a small summary and the itinerary, without a second form-sized review card or confirmation step.

## 2. Done when
- [x] Generate trip validates the form and immediately starts generation with the validated request. No second generate button or review step is required.
- [x] After submission, Your trip at a glance is a compact strip above loading/results, showing route, month/days, group size and maximum budget. Age bands, mobility and interests remain available in collapsed details.
- [x] The summary remains above the itinerary after completion and is not repeated inside the itinerary card.
- [x] Invalid input never starts a request. Duplicate submissions, cancel/edit races, service errors, field corrections, retry and preservation of an earlier draft still work.
- [x] The compact summary wraps on mobile, has accessible labels/focus, and does not overflow.

## 3. Not now
Collapsing the whole form, changing planning rules or data, new dependencies, automatic commits, push or deployment.

## 4. Plan
- **Files:** TripForm, TripPlanner, TripSummary and ItineraryView; update current documentation.
- **Interaction:** Pass the validated request directly to generation, avoiding stale state. Remove the ready/review phase. Keep AbortController/version protection and explicit retries.
- **UI:** One primary form action, small border-separated recap, optional preferences details, inline loading/cancel control, then the itinerary. Maintain predicted-estimate wording and budget checks.
- **Backend/model:** No contract or model changes; reuse POST /api/itinerary.

## 5. Tasks
- [x] Wire direct generation and simplify controller states.
- [x] Replace the review card with a compact summary and remove duplicate recap.
- [x] Verify desktop/mobile, direct requests, input errors, cancel/edit and retry behavior.

## 6. Check
- [x] All acceptance criteria and critic checklist pass for this scope.
- [x] npm run lint, npm test and a key-free npm run build pass.

Verification: ESLint, all 12 existing contract/API tests, and the production build with an explicitly empty API key passed. Desktop and 390px Chrome checks verified direct single-click submission, no calls for invalid inputs, snapshot freshness, duplicate prevention, compact layout/order, optional preferences, single recap, cancellation/edit races, retry, preservation of the prior result, and field/error focus. Browser checks used intercepted synthetic responses; the backend/model contract did not change. No page errors. No commit or push.
