# Spec: Product flow and itinerary contract

**Milestone:** M1 / specification 1 of 5 · **Status:** Done · **Review:** Iteration 3 — user decisions recorded

> Current contract: [MVP refinement 6](mvp-06-budget-and-group-controls.md) supersedes earlier cost ranges and group controls. Costs are single predicted estimates, the predicted total must fit the maximum budget, groups allow 1-15, counts use up/down controls, mobility is free text, and the quote feature is removed. Historical checks below document the original milestone.

## 1. Why
As an international or domestic traveller, I want a short, realistic India itinerary
based on my destination, travel month, available time, group, budget, and interests,
so that I can decide how to spend my trip.

The app starts with describing a trip in a form, generating a draft,
and reviewing day cards. A successful result explains activities, travel, rest,
estimated costs, and relevant seasonal advice. It does not book travel.

## 2. Done when
- [x] The request form, Gemini response, API, and day cards use one documented
  contract; a malformed response cannot reach the renderer.
- [x] A valid itinerary has exactly the requested number of sequential days,
  starting at day 1, and a title, summary, and practical tips.
- [x] Each day contains morning, afternoon, evening, one intercity travel segment
  or no travel, and an estimated INR cost range for the whole group.
- [x] The UI explains what the budget includes and labels all costs as estimates.
- [x] Requests missing required information are returned to the form before an
  itinerary model call; the system never silently chooses traveller details.

## 3. Not now
Bookings, live inventory or prices, accounts, saved trips, payments, chat,
Interactive map (deferred until after the MVP), international flight planning,
automatic location lookup, multi-agent
orchestration, automatic commits, pushes, or deployment.

---

## 4. Plan

**Dependencies:** None. This specification owns the output contract. Specifications
[2](m1-02-trip-form.md), [3](m2-03-travel-reference-data.md),
[4](m2-04-gemini-planning-backend.md), and
[5](m3-05-itinerary-cards-and-flow.md) build on it.

### Product and component interactions

~~~mermaid
flowchart TD
  A[Open the landing-page trip form] --> B[Enter destination and trip details]
  B --> C{Required information complete?}
  C -- No --> D[Show field questions and keep entered values]
  D --> B
  C -- Yes --> E[POST trip request to our server]
  E --> F[Validate request and load season/travel reference data]
  F --> G{Supported and feasible?}
  G -- No --> D
  G -- Yes --> H[Gemini returns structured Itinerary]
  H --> I[Validate shape, route sequence, travel hours and cost ranges]
  I -- Valid --> J[Render day cards, total estimate and tips]
  I -- Invalid --> K[Show recoverable error; keep trip details]
  J --> L[Edit details and explicitly generate a new draft]
  L --> B
~~~

- **UI:** The landing-page form collects the destination and missing details;
  a results area renders validated cards and feedback. The MVP starts directly
  from the form and has no geographic-map dependency.
- **Backend:** A Next.js route receives the request, checks reference coverage,
  calls Gemini on the server, validates the output, and returns JSON.
- **Other components:** Zod schemas are the shared agreement; local reference
  files supply seasons and travel times; prompt instructions guide the model.
  No database is required.
- **Files:** Add lib/itinerary.ts with a Zod schema exported under the exact name
  **Itinerary**, and a request-aware validation helper. Its inferred TypeScript
  type is reused by the backend and UI. The request schema is owned by spec 2.

### Itinerary: exact top-level and day fields

    Itinerary = {
      tripTitle: nonempty string,
      summary: nonempty string,
      days: [{
        day: positive integer,
        city: nonempty string,
        theme: nonempty string,
        morning: nonempty string,
        afternoon: nonempty string,
        evening: nonempty string,
        travel: {
          mode: "none" | "road" | "rail" | "flight" | "ferry",
          from: nonempty string,
          to: nonempty string,
          hours: nonnegative finite number
        },
        estCostINR: nonnegative integer
      }],
      tips: nonempty string[]
    }

**Current interpretation:** estCostINR is a single predicted group cost estimate. Actual prices may vary; amounts are not quotes or guaranteed prices.

Rules: the summed predicted total must not exceed budgetINR; 1–4 days in this first release; day values are sequential.
City means the day's destination/overnight city. A transfer ends there and starts
in the previous day's city (or starting city on day 1). A stay/local/rest day has
mode "none", from = to = city, and hours = 0; local sightseeing is described in the
activities. Hours are approximate intercity journey hours, not an activity duration.
Short activity text can explicitly describe rest or a quiet period.

Budget is **INR only**, confirmed by the user. Daily ranges cover the whole group:
accommodation, food, sightseeing, and the stated in-India transport segment.
International airfare, visas, insurance, and purchases are excluded and disclosed.
The total predicted estimate is calculated by summing daily amounts. Over-budget drafts are rejected.
The trip ends in the final city; return travel is not assumed.
Starting city means the traveller's Indian starting/arrival city.

**Model call:** None in this step. A schema validates structure, not the factual
accuracy of narrative recommendations; reference checks and review follow.

## 5. Tasks
- [x] Record the approved cost-range shape, 1–4 day limit, and 1–4 traveller limit.
- [x] Implement the shared Itinerary schema and request-aware invariants.
- [x] Check one valid fixture and meaningful invalid cases (missing field, reversed
  cost range, wrong day count, broken route sequence).
- [x] Run npm run build after each small implementation task; run lint before completion.

## 6. Check
- [x] Every acceptance criterion is demonstrated using fixtures; no AI call is needed.
- [x] The exact Itinerary name and all requested fields are retained.
- [x] docs/critic-checklist.md applies; generation/deployment checks are not yet applicable.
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
