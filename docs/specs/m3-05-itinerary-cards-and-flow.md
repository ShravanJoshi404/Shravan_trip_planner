# Spec: Day cards and complete planning experience

**Milestone:** M3 / specification 5 of 5 · **Status:** Done · **Review:** Iteration 3 — user decisions recorded

> Current contract: [MVP refinement 6](mvp-06-budget-and-group-controls.md) supersedes earlier cost ranges and group controls. Costs are single predicted estimates, the predicted total must fit the maximum budget, groups allow 1-15, counts use up/down controls, mobility is free text, and the quote feature is removed. Historical checks below document the original milestone.

> Current flow: [Refinement 7](mvp-07-direct-generation-and-compact-summary.md) replaces the review step with direct Generate trip submission and a compact summary before the itinerary. Earlier review checks below are historical.

## 1. Why
As a traveller, I want to review a short day-by-day draft, understand its travel
and cost assumptions, and change my trip details without starting over.

## 2. Done when
- [x] A complete supported request generates a title, summary, the exact requested
  number of ordered day cards, a whole-trip estimated INR range, and tips.
- [x] Each card shows day, city, theme, morning, afternoon, evening, transport
  route/mode/approximate hours, and a whole-group daily INR estimate range.
- [x] Generating, success, input correction, unsupported coverage, and recoverable
  error states are distinct; double submission is prevented.
- [x] Editing preserves the form and labels earlier results as an outdated draft.
  Failed regeneration preserves the earlier draft; late responses never replace
  results for a newer request.
- [x] Cards, cost messages, error recovery, direct destination entry, and focus changes work
  on mobile and with a keyboard; the existing quote feature remains usable.

## 3. Not now
Inline day editing, drag-and-drop days, exports, sharing, saved itineraries,
bookings, currency conversion, interactive maps (after the MVP), or an
instruction to automatically push to main.

---

## 4. Plan

**Depends on:** [Specs 1–4](m1-01-product-and-itinerary-contract.md).
**Files:** Add a small client planning controller, components/itinerary.tsx and
components/day-card.tsx; connect the form and /api/itinerary; update app/page.tsx
and styling only where needed. Prefer a server-rendered page with client islands
for the form and request state.

### User interface
The landing page keeps its night-sky theme, with the trip
form as the main planning entry. The traveller enters a region or cities directly.
The primary action is "Generate itinerary" after validation and review.
Cards appear below the form, avoiding an unexplained navigation to another page.
Interactive maps are outside the MVP and can be added after this flow works.

Results begin with the trip title, short summary, a compact request recap, and
the computed predicted total estimate. Each day card presents:
- A day number, city, and theme.
- Morning / Afternoon / Evening sections, including explicit rest periods.
- An intercity travel strip: mode, from → to, and approximate hours.
  For mode "none", say "Stay in [city] — no intercity transfer."
- "Predicted group cost (estimate): ₹amount"; group/trip budget scope follows spec 1.

Tips follow the cards, including relevant seasonal cautions and practical
assumptions. Use INR formatting appropriate to India. No exact-price claim,
invented booking link, or assertion of confirmed accessibility is displayed.
The predicted total may not exceed the maximum budget. Both server and client reject an over-budget success response. Actual prices may vary.

### Interaction states
- **Incomplete/editing:** Field questions explain what to provide.
- **Ready:** Review details and explicitly choose "Generate itinerary".
- **Generating:** Announce progress; disable duplicate generation. Keep entered
  details. Allow cancelling via an AbortController and returning to the form.
  Cancelling the browser request may not prevent provider usage already incurred.
- **Success:** Validate the success payload before rendering and move focus to the
  results heading. Announce completion without repeatedly reading every card.
- **Correction:** Attach API field errors to inputs; unsupported coverage suggests
  choosing a covered destination or starting city.
- **Service error:** Show a friendly explanation and an explicit retry action.
  Retry uses the same validated answers and never occurs automatically.
- **Changed details:** Mark the old draft as based on previous answers. Abort/
  ignore any request whose snapshot no longer matches the active request.
  A failed new attempt does not erase a previous successful itinerary.

### Component responsibilities
The controller owns form values, request snapshots, loading/error state, and
the current/previous result. Destination input comes directly from the form;
the controller does not import or depend on map components or geometry.
Cards are presentational and receive typed Itinerary day data. They neither call Gemini nor calculate
travel times. The API owns validation and generation.

**Data shapes:** Consume TripRequest and Itinerary from their shared modules;
keep loading/error flags outside the Itinerary object. The backend error
envelope comes from spec 4. Do not render arbitrary provider HTML or raw output.

**Model call:** Only the backend call from spec 4, on explicit generation/retry.

## 5. Tasks
- [x] Build cards against a valid fixture so presentation is reviewable before API wiring.
- [x] Connect form submission to the API and implement request/result state.
- [x] Add corrections, cancellation/retry, stale-result handling, cost warnings,
  and accessible focus/announcements.
- [x] Review a four-day example (Rajasthan is illustrative, not required),
  one-day and four-traveller boundaries, a limited-mobility group,
  a transfer/rest day, unsupported coverage, a failed regeneration, and mobile layout.
- [x] Run npm run build after every small task; run lint, key-free build, and a
  controlled end-to-end generation before marking the feature Done.

## 6. Check
- [x] Every acceptance criterion and the complete form → validation → API → cards flow works.
- [x] Day count, travel continuity, group cost scope, and estimates match the contract.
- [x] Incomplete inputs cause no AI call; secrets stay on the server.
- [x] docs/critic-checklist.md passes; npm run lint and npm run build pass without a key.
- [x] These five specs are approved before their application-code tasks begin.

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
