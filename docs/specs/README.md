# How to use the spec template

A spec is a one-page plan you write **before** any code. It keeps you and your AI assistant agreed on what "done" means.

> **Think of it as a recipe card.** You decide the dish and how you'll know it tastes right. The cook (your AI assistant) writes the ingredients and steps. You approve the card before anyone turns on the stove.

```mermaid
flowchart LR
  A["✍️ You write<br/>Why · Done when · Not now"] --> B["🤖 AI drafts<br/>Plan · Tasks"]
  B --> C{"👀 You approve?"}
  C -- "change it" --> B
  C -- "yes" --> D["🛠️ AI builds<br/>one task at a time"]
  D --> E["✅ Check"]
  E --> F["🚀 Push"]
```

## Five steps

1. **Copy the template.** Duplicate `docs/spec-template.md` into this folder and name it after the milestone and feature, for example `docs/specs/m1-trip-form.md`.

2. **Write the top half yourself** (about 5 minutes):
   - **Why:** one user story.
   - **Done when:** 2–5 lines you can try in the browser. Include one for when something goes wrong.
   - **Not now:** what you're deliberately leaving out, so the AI doesn't build it.

3. **Ask your assistant to plan.** Paste this:
   ```
   Read docs/specs/<name>.md. Fill in Plan and Tasks only, then stop and wait for my approval.
   ```

4. **Review, then approve.** Read the Plan and Tasks. Ask for changes until they make sense, then set **Status** to `Approved` and say:
   ```
   Approved. Build the tasks one at a time and tick each one off in the spec.
   ```

5. **Check and ship.** Tick every box in **Check**, set **Status** to `Done`, add a line to the changelog in `app/page.tsx`, and push.

## Example: the top half

```markdown
# Spec: Trip request form

**Milestone:** M1 · **Status:** Draft

## 1. Why
As a traveller, I want to enter where and when I'm going, so that the planner knows what trip to plan.

## 2. Done when
- [ ] When I open the home page, I see a form for start city, destinations, dates and budget.
- [ ] When I submit a valid form, I see a summary of my trip request.
- [ ] When I leave a required field empty, I see which field needs fixing.

## 3. Not now
- Calling the AI (that's M2)
- Saving trips between visits
```

## Tips

- **Keep "Done when" testable.** "The form is nice" can't be checked. "When I leave the city empty, I see 'Start city is required'" can.
- **Small specs ship.** If you have more than about 5 "Done when" lines, split the spec in two.
- **The spec is the source of truth.** If you change your mind mid-build, update the spec first, then ask the AI to follow it.

---

## Trip planner: five specifications for review

**Current state: All five implemented and locally verified; Status Done. Reference-data coverage continues to expand.**

These specifications follow docs/spec-template.md. Read them in order; each adds
one part of the same app. User feedback is recorded in the approved specifications.

| Order | Specification | Owns | Depends on |
| --- | --- | --- | --- |
| 1 | [Product flow and itinerary contract](m1-01-product-and-itinerary-contract.md) | App interaction flow, Itinerary schema, estimated-cost meaning | Nothing |
| 2 | [Trip form and missing-information questions](m1-02-trip-form.md) | Required questions, TripRequest, direct destination entry | 1 |
| 3 | [Travel reference data](m2-03-travel-reference-data.md) | Season guidance, journey ranges, destination coverage | 1–2 |
| 4 | [Gemini planning backend](m2-04-gemini-planning-backend.md) | Exact prompt, structured generation, API, output checks/errors | 1–3 |
| 5 | [Day cards and complete flow](m3-05-itinerary-cards-and-flow.md) | Results, loading/retry/cancellation, editing, accessibility | 1–4 |

### Confirmed
- Budget entry is INR only for the first release.
- The MVP begins with a trip form; the map is deferred until after the MVP.
- Existing map assets do not determine the MVP contracts, UI, or implementation order.
- No application coding before product-spec approval.
- Preserve the supplied system prompt in lib/prompts.ts.
- Use the requested Itinerary fields and structured Gemini output.
- During implementation, run npm run build after every small task.

### Approved decisions
- estCostINR is one whole-group daily predicted INR estimate. Its sum must not exceed the maximum budget. Actual prices may vary.
- First-release duration is 1–4 days, and group size is 1–15 travellers.
- Starting city, child/adult/elder counts, and group mobility requirements are explicit inputs.
- Rajasthan is an example only. There is no Rajasthan-only pilot restriction.
  The product targets India; actual supported routes depend on verified data.
- Season and travel-time datasets are a work in progress. Track gaps, and do not
  replace missing reference facts with invented values.
- Keep the existing Gemini Flash-Lite selection, imported through GEMINI_MODEL
  from lib/model.ts. Do not change to full Flash.
- Budget entry remains INR only. Daily costs cover the entire group.
- The existing budget scope and trip-end assumptions are documented in spec 1.
- Keep the map deferred until after the MVP.

### Implementation sequence
Contracts → form and missing questions → reference data → Flash-Lite backend →
day cards and complete flow. Implement small tasks in dependency order and run
npm run build after every task. Reference-data readiness is a separate check
from spec approval. Approval does not itself request a commit, push, or deployment.

### Iteration 2 changes
Removed the map entry, map handoff, geometry identifiers, and map-specific tasks
from the five MVP specs. The independent form → validation → backend → day cards
flow is now the complete MVP. The map may be reconsidered after the MVP is built.

### Iteration 3 approval record
Recorded the user's approvals: min/max cost ranges; required starting-city,
age and mobility inputs; Rajasthan as an example rather than a pilot; 1–4 day
and 1–4 traveller limits; and the existing Flash-Lite model. All five specs
were approved; implementation acceptance checks are now recorded in each spec.

### Implementation outcome
The MVP is now form → review → reference preflight → Flash-Lite structured output
→ validated day cards. There is no map integration or example itinerary on the
page. Builds were run after each implementation step. npm test, lint, desktop/
mobile interaction checks and real generation were verified locally.
No commit, push or deployment was requested.

### Traveller controls refinement
The user requested child (under 17), adult (17–65), and elder (over 65) count dropdowns, with one mobility dropdown for the group. This supersedes the earlier individual-age/per-person mobility decision; the combined limit remains 1–4 travellers.

### Current refinement (supersedes earlier cost/group controls)
See [Budget ceiling and group controls](mvp-06-budget-and-group-controls.md). The user requested a single predicted estimate instead of a range, an enforced maximum predicted total, 15 travellers, up/down count controls, free-text mobility, India-only destination errors, and removal of the quote feature. Earlier iteration records describe the historical design.

### Direct generation and compact summary
[Refinement 7](mvp-07-direct-generation-and-compact-summary.md) supersedes the separate review stage. Generate trip submits valid form answers immediately; a compact recap with optional preferences appears before the itinerary.

### Scenic background
[Refinement 8](mvp-08-munnar-background.md) records the selected Munnar tea-hill background, local photo asset, dark overlay and credit.

### Taj Mahal background
[Refinement 9](mvp-09-taj-mahal-background.md) replaces Munnar with the Taj Mahal at the user's request, retaining the local asset, dark overlay, responsive crop and photo credit.

### Two-page flow and route timeline
[Refinement 10](mvp-10-two-page-flow-and-timeline.md) moves generation/results to /itinerary, compacts the initial form to fit a laptop viewport, and adds a trip-flow sidebar (moved to the left by refinement 11). It supersedes the earlier single-page form/results placement. Drafts/results persist in memory across client navigation, with an explicit empty state after refresh.

### Static sidebar and destination labels
[Refinement 12](mvp-12-static-sidebar-and-clear-destinations.md) implements the requested static, non-scrollable sidebar and distinguishes a requested region from the starting city in the summary. The chat feature was subsequently approved.

### Streaming trip chat
[Refinement 11](mvp-11-streaming-trip-chat.md) adds contextual streaming chat on the right, keeps the static route flow on the left, and leaves day cards in the center. Chat does not apply itinerary changes.

### Edit an itinerary
[Refinement 14](mvp-14-edit-trip.md) adds an Edit trip control for applying a change discussed in chat, while the header returns to the form.

### Trip dates
[Refinement 15](mvp-15-trip-dates.md) replaces the month and duration selectors with start and end dates and derives the inclusive trip length.

### Weather and currency
[Refinement 16](mvp-16-itinerary-weather.md) adds day-card forecasts. [Refinement 17](mvp-17-currency-conversion.md) adds INR, USD, EUR and GBP budget estimates with dated reference rates.
