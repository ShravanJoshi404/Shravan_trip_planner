# Spec: Budget ceiling and simpler group controls

**Milestone:** MVP refinement / specification 6 - **Status:** Done (approved by the user's implementation request)

## 1. Why
As a traveller, I want a plan within my maximum INR budget, simple group counts up to 15, and space to describe mobility needs. This planner is for destinations in India.

## 2. Done when
- [x] Each day has one predicted whole-group INR estimate, clearly labelled with an actual-prices-may-vary notice; the summed total never exceeds the entered budget in an accepted plan. Over-budget output returns an actionable error, never a clamped or fabricated affordable total.
- [x] Child (under 17), adult (17-65 inclusive), and elder (over 65) counts have visible up/down buttons, direct numeric entry, and keyboard arrows. Combined count is 1-15.
- [x] Mobility is a text box (maximum 500 characters). Enter specific needs or explicitly enter None. Review preserves the text and the model uses it for group pacing.
- [x] Foreign, unknown, and mixed unsupported destinations show an India/coverage error before a model call. Both starting city and each destination are checked against the reviewed India catalogue; valid Indian places without reference coverage are not falsely labelled foreign.
- [x] Show me a quote is removed from the page, along with its unused endpoint and quote modules.

## 3. Not now
Live booking or price guarantees, expanding reference coverage, geocoding, international destinations, map integration, or changing the four-day limit.

## 4. Plan
- **UI:** Number steppers with large up/down buttons, group total, required mobility textarea, maximum budget wording, and single estimated costs on cards and summary.
- **Contracts:** travelers remains children/adults/elders integer counts (0-15 each; combined 1-15). mobility becomes nonempty free text (1-500). estCostINR becomes one nonnegative integer. totalCost becomes a number. Update model instructions and validate both client and server budget ceilings.
- **Geography:** Share catalogue resolution between form and server; reject unresolved places with clear India-only and current coverage wording. Every token must resolve, and generated cities still require server reference validation.
- **Backend:** Generate the updated Itinerary with Flash-Lite. Reject totalCost > budgetINR; tell the user to reduce scope or revise budget. Costs remain estimates rather than promises about supplier prices.
- **Files:** Shared request/itinerary/place modules, form/summary/cards/controller, prompts/backend, landing page, tests and current documentation. Remove only quote feature files; keep health endpoint.

## 5. Tasks
- [x] Update contracts, shared place resolution and backend/prompt rules.
- [x] Implement steppers, mobility text, budget presentation and quote removal.
- [x] Update meaningful boundary/API tests and documentation.

## 6. Check
- [x] Counts 1 and 15 accepted; zero, 16, negative, missing and fractional counts rejected.
- [x] Over-budget rejected and exact-budget accepted without changing amounts.
- [x] Foreign starting city, foreign destination and mixed India/foreign list rejected without invoking Gemini.
- [x] Desktop/mobile controls, keyboard arrows, errors, review and result rendering work.
- [x] npm run lint, npm test, and a build without a key pass; critic checklist reviewed.

Verification: ESLint and all 12 tests passed. The production build passed with an empty API key. Desktop and 390px Chrome checks covered visible/keyboard arrows, the 15-person limit, direct-entry invalid totals, text preservation, foreign and mixed destinations, the removed quote endpoint (404), request/review, single predicted estimates, client over-budget defense and prior-result preservation. A live Flash-Lite browser test returned and rendered a two-day, 15-person plan within its maximum budget. No dependency, secret change, commit or push. Existing build artifacts were preserved under .next/cache before rebuilding.
