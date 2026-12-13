# Spec: Compact form, separate results page and route timeline

**Milestone:** MVP refinement 10 - **Status:** Done (approved by the user's implementation request)

> Sidebar/summary correction: [Refinement 12](mvp-12-static-sidebar-and-clear-destinations.md) replaces sticky/internal sidebar scrolling with static normal page flow, and labels Destination and Starting city separately. Earlier sticky-sidebar checks below are historical.

## 1. Why
As a traveller, I want the initial form to fit on my laptop screen and a separate page for the summary, itinerary and an easy-to-scan linear trip flow.

## 2. Done when
- [x] The initial form uses a compact three-column desktop layout; all default fields and Generate trip fit at 1366x768 and 1440x900 without page scrolling. Small screens, zoom, expanded help, optional answers and errors can scroll naturally rather than clipping fields.
- [x] A valid Generate trip action navigates to /itinerary immediately, with a compact summary at the top, followed by loading/error or day-by-day results. The form and changelog are not repeated on the results page.
- [x] A right-hand desktop sidebar shows an ordered start/day/end flow derived from the actual itinerary, including cities, themes and reviewed travel hours. Day links jump to the corresponding cards. The sidebar remains in view while scrolling and fits mobile without horizontal overflow.
- [x] An Edit trip action returns to the populated form. Browser back/forward preserves in-memory draft/results. No trip data is placed in URLs or browser storage; refreshing /itinerary or opening it directly gives an explicit start-trip state.
- [x] Existing validation, budget ceiling, prediction notice, duplicate prevention, cancellation, retry, late-response guards and previous-draft preservation remain intact.
- [x] The Taj Mahal background and photo credit appear on both pages.

## 3. Not now
Accounts, saved/shareable itineraries, browser storage, database, map integration, new dependencies, commits, pushes or deployment.

## 4. Plan
- **Routes:** / is the compact form; /itinerary is results. Use the installed App Router and useRouter for submission navigation.
- **State:** A client provider in the shared root layout owns the draft and generation lifecycle across navigation. Only validated request data is sent to the existing API. Generation does not restart on mounting a route.
- **UI:** Three field groups, shorter helper copy, optional coverage/budget disclosures, and one Generate trip action. Results use a main column and sticky right sidebar, with safe stacking on narrow screens.
- **Components:** Shared scenic shell in layout, TripProvider, controlled TripForm, form-only TripPlanner, results component, and a presentational timeline. Keep schemas and backend unchanged.
- **Timeline:** Start city then one node per generated day; transfers use the returned travel mode/hours. Stays are shown as local days. No inferred return journey or fabricated route is added.

## 5. Tasks
- [x] Add shared state and the two routes while preserving error/cancel protections.
- [x] Compact the form and move the scenic shell/photo credit into the shared layout.
- [x] Add sticky route flow and accessible day anchors.
- [x] Verify desktop fit, mobile, navigation/edit, loading, success, errors and race conditions.

## 6. Check
- [x] Acceptance criteria and applicable critic checklist pass.
- [x] npm run lint, npm test and a production build without a key pass.

Verification: ESLint, all 12 existing contract/API tests, and key-free production builds passed. Chrome checks confirmed no initial scroll at 1366x768 or 1440x900, and no horizontal overflow at 390px. A four-day synthetic route covered immediate navigation/loading, a single summary, four day cards and five flow nodes, sidebar position/stickiness, transfer hours, accessible day-anchor focus, edit/back/forward draft retention without extra requests, service retry, cancellation/edit races, prior-result preservation, server field corrections and refresh/direct-entry empty states. Screenshots of desktop/mobile form/results/timeline were inspected. A live Flash-Lite browser call generated and rendered a 15-traveller, two-day plan on /itinerary within the entered maximum budget. No page errors. No dependencies, key changes, browser storage, commit or push.
