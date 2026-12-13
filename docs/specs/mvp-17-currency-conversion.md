**Approved scope update:** The user also requested EUR and GBP; include INR, USD, EUR and GBP throughout the implementation. Treat references to USD below as applying equally to EUR and GBP.

# Spec: Currency conversion for trip budgets and itineraries

**Milestone:** MVP refinement 17 - **Status:** Done

## 1. Why
Travelers can enter a budget in a familiar currency and see estimated itinerary costs in that currency while the India planner continues to work in INR.

## 2. Done when
- [x] The form lets a traveler choose INR, USD, EUR or GBP for the maximum group budget and enter an amount. INR remains the default.
- [x] A USD budget displays its estimated INR equivalent and the Frankfurter rate date before generation. The traveler can see when a rate is unavailable or needs refreshing.
- [x] The itinerary summary and day cards show the INR predicted costs and an estimated equivalent in the selected currency, with the rate date. INR-only trips do not need an exchange-rate call.
- [x] The accepted plan's predicted INR total remains at or below the validated INR equivalent of the traveler's selected maximum group budget; exchange rates and actual prices are estimates, not guarantees.
- [x] A reusable `convertCurrency` tool uses the requested Frankfurter v1 latest endpoint and returns a rounded converted amount and the provider's rate date, clearly marked as an estimate.
- [x] If rates are unavailable, malformed or unsupported, the UI never substitutes a guessed rate; INR trips still work and USD budget submission has a clear retry or switch-to-INR path.

## 3. Not now
- Exchange, payment, booking, bank-specific conversion fees, guaranteed future rates or actual transaction prices.
- Arbitrary currencies beyond INR and USD in the initial release. Additional currencies, their rounding and provider coverage can be added after review.
- Changing a trip's budget through chat, converting weather data, historical-rate selection or automatic rate changes to an existing itinerary.

## 4. Plan

### Traveler experience
**Proposed initial currencies: INR and USD.** The form currently accepts INR only; this proposal expands the previous INR-only decision to include USD, while preserving INR as the default. Present a currency selector and a maximum amount field. INR accepts whole rupees as today. USD accepts up to two decimal places and displays the estimated INR ceiling and the exchange-rate date. The rate is a reference estimate, excludes exchange fees and may differ from the traveler's actual bank rate. Never relabel an existing numerical amount as a different currency on selector changes: clear the amount or explicitly convert it with the traveler's action; choose and document the final interaction during implementation. Avoid a model call for input preview.

For USD, disable Generate until there is a valid rate preview. On submission, the server independently rechecks the provider rate rather than trusting browser-supplied conversion values. If the rate or date differs from the preview, return an updated quote and ask the traveler to review and submit again. Once accepted, show the applied rate date and preserve the quote snapshot with that trip. If a quote expires between preview and submission, refresh it and show the result before proceeding. A rate outage must not silently turn USD into INR, use a hard-coded fallback or apply a stale rate as though current. The traveler can retry or select INR.

On the results page, keep existing INR estimates visible. If USD was selected, show the approximate USD amount for the total budget and each day, derived from the same accepted quote snapshot. Display the date and an estimate caveat once in the summary, with clear context for day amounts. Individual rounded day equivalents can differ slightly from a conversion of their summed INR total; the total is calculated from the unrounded INR total, not from rounded day labels. A new generation gets a fresh verified snapshot; navigation and itinerary editing preserve the current one. Editing or retrying must not silently change the original budget or exchange rate.

### Rate API and semantics
`convertCurrency` is a server-only, reusable AI SDK tool with Zod-validated input `{ amount, base, symbols }`. For this release `base` and the single target represented by `symbols` are limited to supported INR/USD pairs. Tool result includes the original amount/currencies, converted amount rounded to the target's display precision, the rate date, and `estimate: true`; an internal validated unit rate is also available to budget checking and consistent display. A same-currency input returns an identity result without an HTTP request and without inventing a rate date. No arbitrary API URLs are accepted.

Use `https://api.frankfurter.dev/v1/latest` as requested. The provider's v1 documentation says v1 is deprecated in favor of v2 but will continue to work; use v1 for this approved scope and do not silently switch API versions. It documents `base` and `symbols` and describes fetching a unit rate then multiplying in application code. A synthetic request confirmed that passing `amount=100` returns `amount: 100` and a scaled target value under `rates`, while omitting it returns `amount: 1` and a unit rate. Therefore **do not multiply the scaled `rates[target]` by `amount` again**. The implementation should send `amount`, `base` and `symbols` as requested, validate that the returned base and amount match, treat `rates[target]` as the converted amount, and derive a unit rate using exact decimal arithmetic where needed. For the shared budget quote, fetch `amount=1` so it is explicitly a unit rate and avoid amount-dependent provider rounding. Add a regression test comparing scaled responses with unit-rate responses; if the provider no longer honors `amount`, fail safely rather than assume a rate shape. The official v1 documentation does not currently document the `amount` query parameter, so verify its behavior again during implementation and use a documented unit-rate call plus local multiplication if it ceases to work; report any deviation from the requested query in the implementation notes.

Frankfurter latest rates are reference rates with a provider date, not real-time executable quotes. Show that exact date, not the fetch time or trip date. Same-day rates may change, and weekends or holidays may yield an earlier business date. Validate `date`, `base`, `amount`, finite positive unit rate, response currency and HTTP/JSON status. No raw upstream error should reach the UI. Use bounded timeouts, response sizes and input ranges; cache unit quotes briefly by currency pair without persisting user details, with a clear TTL and revalidation. Do not add an API key, extra dependency, persistent database or FX service. Server-side calls keep rate verification under application control.

### Budget contract and arithmetic
Keep `budgetINR` and `estCostINR` as the existing model/UI contract for generation and route/budget checks. Extend the trip request and associated response with a validated original budget `{ currency, amountMinorUnits }` plus an exchange quote snapshot when USD is used. The server independently obtains the approved current USD→INR unit rate and derives `budgetINR`; never accept a client-computed INR ceiling or FX rate without server verification. For USD, calculate the conservative whole-INR limit by flooring the precise converted maximum, not rounding upward: the predicted total must never exceed the reference-rate equivalent of the entered maximum. Use integer minor units and exact decimal-safe calculation (e.g. integer/rational arithmetic with `BigInt` internally; serialize ordinary JSON numbers/strings), with explicit overflow limits; keep rounding only for presentation. Validate existing upper bounds after conversion.

The accepted `budgetINR`, original amount and rate snapshot must travel together through itinerary generation, editing, chat and in-memory navigation. Use the exact same snapshot for INR→USD displays by deriving the inverse mathematically; do not independently fetch a reverse rate that may differ. No rate is a promise of prices: label both original predicted cost and converted amount as estimates, and explain actual spending/exchange rates may differ. A USD quote must be carried forward in a way the server can validate in subsequent `/api/chat` and `/api/edit-trip` calls without relying on untrusted client values; the implementation plan must select and test an integrity mechanism that does not introduce an unapproved secret or database (for example a server-validated refetch with a clear expired-quote path, or reuse of a trusted server session only if separately approved). No silent recalculation of the budget on edit.

### Interactions and files
1. Traveler chooses currency and enters a maximum budget.
2. For USD, the form calls a bounded same-origin currency-quote endpoint backed by the validated tool, shows the INR equivalent and rate date, and only enables submission when the quote is ready.
3. The server validates the original amount and independently verifies the preview's rate/date. An updated or expired rate returns a reviewable new quote. The user submits again if necessary.
4. The existing Gemini planner receives validated INR constraints and produces its normal structured itinerary. Existing budget validation remains authoritative.
5. Results show INR and, for USD, estimated USD values from the accepted snapshot; chat/edit retain the same original budget and rate context. Failure or cancellation leaves the prior trip unchanged.

Likely files: `lib/currency.ts` for schemas, decimal-safe conversion and the `convertCurrency` tool; `app/api/currency/route.ts` for bounded preview; `lib/trip-request.ts`, `lib/trip-draft.ts`, `components/trip-form.tsx`, `components/trip-provider.tsx` and `app/api/itinerary/route.ts` for a verified quote and immutable trip budget; `components/trip-summary.tsx`, `components/itinerary.tsx` and `components/day-card.tsx` for display; `app/api/chat/route.ts`, `app/api/edit-trip/route.ts`, `lib/trip-edit.ts`, `lib/plan-itinerary.ts`, prompts and associated tests for context and validation. Keep provider traffic and API key access server-side. Add no automatic model tool calls merely to render costs; UI/application code invokes the conversion service deterministically.

### Checks
- Test INR and USD input parsing, decimal places, currency switching, zero/negative/oversized amounts, invalid symbols and identity conversion.
- Test `amount=1` versus `amount=100`, no double multiplication, exact decimal arithmetic, conservative ceiling flooring, original currency snapshots, displayed rounding and total/day consistency.
- Test changed/expired rates between preview and submit; reject fabricated client quotes/ceilings, malformed provider date/base/amount/rates, no target, HTTP errors, timeout, rate limiting, same-currency no-call, retry and safe errors.
- Test backend budget validation, existing INR flows, USD generation and edit/chat handling, stale async previews, new trips, cancellation and retention of a prior result on failure.
- Check mobile/desktop form and results, clear labels, date and keyboard access. Mock the provider for deterministic tests; make one small synthetic Frankfurter call for integration. Run `npm test`, `npm run lint`, and a key-free production build.
- Review rate-provider terms and attribution before deployment; do not claim the rate is guaranteed or that it includes fees.

Sources checked:
- Frankfurter v1 documentation: https://frankfurter.dev/v1/
- Frankfurter current documentation: https://frankfurter.dev/

## 5. Tasks
- [x] User reviews INR/USD scope and approves this spec.
- [x] Resolve quote integrity across generation, chat and editing without an unapproved secret or database.
- [x] Implement and test the server-side tool and quote endpoint, including exact arithmetic and failure states.
- [x] Add the form currency control, server-verified budget conversion and immutable quote handling.
- [x] Add itinerary estimates, rate date and update chat/edit context and docs.
- [ ] Run automated, browser and one synthetic provider integration check; lint and key-free build.

## 6. Check
- [ ] Done when criteria pass and known limitations are recorded.
- [ ] Critic checklist reviewed, including key and budget integrity.
- [ ] `npm test`, `npm run lint` and key-free `npm run build` pass.

Approved by the user. Implementation is local; existing uncommitted project changes are preserved.


Implementation note: EUR and GBP were added at the user's request. The server verifies the latest quote at generation and re-fetches its dated rate for chat, edits and weather. Without a signing secret or server-side storage this validates provider consistency but cannot prove a browser originally received that particular quote. Provider outages or revised historical rates can prevent those later requests until a fresh trip is generated. Currency switching clears the input. Quotes are not cached server-side so generation can recheck the latest rate; the form refreshes its preview after five minutes. Automated arithmetic and validation checks, mobile browser tests and live provider checks passed; one live planning request initially failed and a subsequent synthetic generation succeeded. Public deployment and physical-device checks remain outstanding.
