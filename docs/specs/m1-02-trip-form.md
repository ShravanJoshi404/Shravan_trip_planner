# Spec: Trip form and missing-information questions

**Milestone:** M1 / specification 2 of 5 · **Status:** Done · **Review:** Iteration 4 — grouped traveller counts requested by the user

> Current contract: [MVP refinement 6](mvp-06-budget-and-group-controls.md) supersedes earlier cost ranges and group controls. Costs are single predicted estimates, the predicted total must fit the maximum budget, groups allow 1-15, counts use up/down controls, mobility is free text, and the quote feature is removed. Historical checks below document the original milestone.

> Current flow: [Refinement 7](mvp-07-direct-generation-and-compact-summary.md) replaces the review step with direct Generate trip submission and a compact summary before the itinerary. Earlier review checks below are historical.

## 1. Why
As a traveller, I want to provide my trip requirements and answer any missing
questions before planning, so the itinerary reflects my actual circumstances.

## 2. Done when
- [x] The trip form is visible on the landing page. The traveller enters a
  region or cities directly; no map selection is required.
- [x] The form collects all fields below, including starting city, child/adult/elder counts
  and group mobility needs; nothing required is inferred from an example/default.
- [x] An incomplete or invalid submission shows specific field messages, focuses
  the first invalid field, keeps all answers, and makes no model call.
- [x] A valid submission produces a reviewable request summary; the user can edit
  it. Generation is connected only when spec 4 and spec 5 are implemented.
- [x] The form works on a narrow screen and with keyboard and screen-reader labels;
  editing one answer never unexpectedly resets other answers.

## 3. Not now
Chat-based interviewing, automatic currency conversion, USD input, exact-date
calendars, booking, profiles, persistence across refresh, uploading traveller data,
or interactive-map integration (deferred until after the MVP).

---

## 4. Plan

**Depends on:** [Spec 1](m1-01-product-and-itinerary-contract.md).
**Files:** Add components/trip-form.tsx and lib/trip-request.ts. Place the form
on the landing page with a small planner client wrapper to own answers and review
state. The eventual request to the backend follows spec 4.

### Fields and validation

| Field | User example | Approved first-release behaviour |
| --- | --- | --- |
| Region or cities | Rajasthan / Jaipur, Jodhpur, Udaipur | Required text, 2–200 characters; entered directly by the traveller. Resolve to supported reference names before generation. |
| Travel month | December | Required month selector, stored as integer 1–12; no guessed month. |
| Number of days | 4 | Required integer 1–4, clearly labelled as days within India. |
| Starting city | Delhi | Required Indian starting/arrival city, 2–100 characters. International visitors provide their Indian arrival city. |
| Travellers | 2 adults, 1 senior | Three number steppers (0–15 each): children under 17, adults 17–65 inclusive, elders over 65. Combined total must be 1–15; increment arrows are disabled at 15. Direct numeric entry and keyboard arrows are supported. No exact ages or names. |
| Mobility | Prefer light walking | One required text box for the whole group, 1–500 characters. Enter specific needs or explicitly enter None. |
| Budget (INR) | ₹1,50,000 | Required positive whole-INR total for the entire group and trip. Accept display grouping but normalize before schema validation. |
| Interests | Forts, food | At least one choice from simple options such as history, food, nature, wildlife, beaches, culture; optional "other" text up to 200 characters. |

Starting city, age bands, and group mobility supply planning context. The user explicitly approved replacing individual ages and mobility rows with these grouped controls.
Approved group limit: 1–15 travellers. Validate both limits in the browser and on the server.
Budget inclusion/exclusion follows spec 1 and appears beside the input.

### Request contract

Export a shared Zod **TripRequest** schema from lib/trip-request.ts:

    {
      regionOrCities: string,
      month: integer,
      days: integer,
      startingCity: string,
      travelers: { children: integer, adults: integer, elders: integer },
      mobility: nonempty string,
      budgetINR: positive integer,
      interests: string[],
      otherInterests?: string
    }

No names, passport details, or contact details are collected.
Client validation gives immediate feedback; the backend validates the same shape
again because browser validation can be bypassed.

### Form interaction
The traveller starts at the landing-page form and enters a region or cities.
Missing answers produce specific questions beside their fields, without
triggering Gemini. Editing preserves the other answers. A valid submission
shows a compact request summary for review before generation.
Existing results are marked out of date after a form change; clearing or
replacing them follows spec 5. No map state, geometry, or region-click event is
an input to this MVP.

The form shows an INR budget only. The supplied prompt's ability to discuss USD
is retained in its wording, but USD entry is outside this first release.

**Model call:** None for collecting or validating missing information.
Visible field questions fulfil "ask for anything missing" without forcing a
conversation into the Itinerary output schema.

## 5. Tasks
- [x] Implement shared input validation and accessible traveller count dropdowns and group mobility.
- [x] Add the form, inline questions, error summary, and valid-request review state.
- [x] Connect direct destination entry and request review without losing edits.
- [x] Check blank submission, mixed age bands and group mobility, INR grouping,
  mobile layout, keyboard focus, and edit preservation.
- [x] Run npm run build after each small task; run lint before completion.

## 6. Check
- [x] Every acceptance criterion is demonstrated; no Gemini request occurs yet.
- [x] Invalid counts, zero budget, missing mobility, day counts outside 1–4,
  and groups outside 1–4 are rejected; both boundaries (1 and 4) are accepted.
- [x] docs/critic-checklist.md passes for this scope.
- [x] npm run lint and npm run build pass with no API key.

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

### Iteration 4 acceptance checks
- [x] Three count dropdowns and one group mobility dropdown replace individual rows.
- [x] Zero people, totals above four, fractional/negative counts and missing mobility are rejected on client and server.
- [x] Review and generation use real age-band counts without inventing exact ages.
- [x] Desktop/mobile interaction, lint, tests and a key-free production build pass.

Iteration 4 verification: all 11 automated tests, ESLint, and the production build with an empty API key passed. Chrome checks covered zero-person focus, required group mobility, mixed counts, disabled options over four, request payload, review, edits, a single adult, and a 390px mobile layout. Generation rendering was checked with an intercepted synthetic response; no live model request was made for this refinement.
