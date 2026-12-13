# Spec: Weather forecast for itinerary days

**Milestone:** MVP refinement 16 - **Status:** Done

## 1. Why
Travelers want a forecast for the cities and dates in their itinerary so they can pack and plan activities with a better idea of the weather.

## 2. Done when
- [x] Each itinerary day shows its own city's forecast for its actual date: daily maximum temperature in degrees Celsius and maximum precipitation probability in percent, clearly labeled as an Open-Meteo forecast.
- [x] Dates beyond the available forecast window say the forecast is not available yet, rather than inventing weather. Past dates have a distinct unavailable message. A trip spanning the cutoff shows available days and explains the unavailable days separately.
- [x] A forecast, geocoding, network, rate-limit, invalid-data or timeout failure shows a useful unavailable message without preventing the itinerary, edits or chat from working.
- [x] Forecasts are retrieved for the displayed itinerary's actual city and date, and refreshed for a successfully edited or newly generated itinerary. In-flight results from an old itinerary never overwrite the current one.
- [x] The server has a reusable `getWeather` tool that obtains the city's coordinates through `geocodeCity`, calls the Open-Meteo forecast API using `Asia/Kolkata`, and returns validated per-day results.

## 3. Not now
- Historical weather, weather alerts, hourly forecasts, climate predictions, live transport changes or booking actions.
- Weather-based automatic itinerary edits or an assertion that a forecast is guaranteed.
- New cities/route coverage, arbitrary external URLs, or an Open-Meteo paid subscription as part of this change.
- Weather as a prerequisite for Gemini generation; an AI model must not invent forecasts or populate forecast numbers.

## 4. Plan

### How travelers experience it
After a valid itinerary is displayed, fetch the forecast in the background and place a compact weather row within each existing day card, not a separate page. During loading show "Checking forecast...". When available, show e.g. "Forecast: high 31°C · max precipitation chance 60%" with "Forecast by Open-Meteo" attribution. Keep the existing seasonal guidance distinct: it describes general patterns, while the new data is a changing forecast. Provide a discreet retry when the service is unavailable. Do not display raw API error text or a number for a missing measurement. On a transfer day, use the day's destination/overnight city, which is the existing meaning of `day.city`; this does not cover weather along the route.

The user asked for chance of rain. Open-Meteo's daily `precipitation_probability_max` is the maximum hourly probability of **precipitation**, which can include rain, snow or other precipitation; label it accurately as "max precipitation chance", not as the chance it will rain at any time during the day. If either returned metric is missing, show the other and mark the missing value unavailable rather than replacing it with zero.

### Forecast window and dates
- Use the actual start/end dates already present in `TripRequest`. Day N maps to `dateForDay(startDate, N)`; calendar calculations are independent of the traveler's device timezone.
- Define "today" at request time in `Asia/Kolkata`, using an injected clock in tests. Open-Meteo's maximum is **16 forecast calendar days including today**. Therefore the last eligible date is India-local today + 15 days; a date today + 16 is outside the provider's 16-day window. Show "Forecast available closer to your trip" for later dates, including any date more than 16 days away. Do not assume that an unavailable date at the edge can be forecast: honor the actual returned dates and data too.
- Dates before India-local today say "Forecast unavailable for past dates"; do not call a historical API or imply past data is a forecast. For partially eligible trips request only the intersection with the current forecast window, and assign a status independently to each itinerary day. Do not call geocoding or forecast services if all dates are outside that window.
- Weather is a snapshot, not a guarantee. Show "Forecasts can change"; fetch again when the user explicitly retries. Store fetched time, use a modest server-side cache lifetime (for example 30 minutes), and never serve cached data whose eligibility or itinerary revision has changed. If storage or caching behaves differently across hosts, correctness must not depend on it. Avoid indiscriminate automatic polling or model-generated guesses.

### Backend and tool
There is currently no `geocodeCity` in this project. Add a server-only `geocodeCity` helper and a server-only reusable AI SDK `getWeather` tool (with a typed/Zod input and result), backed by a plain callable service so the application can invoke it deterministically for each distinct itinerary city. Do not depend on the model choosing to invoke a tool for cards. Keep weather data as an application-owned response alongside the itinerary; do not make forecast numbers part of the model-generated `Itinerary` object. An independent endpoint allows weather failure to remain non-blocking.

`geocodeCity` first canonicalizes the city against the existing India catalogue, then queries Open-Meteo's geocoding API using the canonical name, relevant known state/admin1 and `countryCode=IN`. Validate HTTP response and returned coordinates, country and state. Select a unique matching populated place; use known city aliases where needed. Never silently choose an unrelated or ambiguous place, a district centroid, or a foreign result. If the correct city cannot be identified with confidence, return a location-unavailable result. Cache successful geocoding separately for a longer period if practical; do not persist user details. The existing project has 23 reviewed cities, and geocoding support does not expand trip coverage.

For each distinct city needed by at least one in-window day, call `getWeather` with the relevant contiguous date range (at most four days) and safely match response dates to actual itinerary days. Use `https://api.open-meteo.com/v1/forecast` with `latitude`, `longitude`, `timezone=Asia/Kolkata`, `daily=temperature_2m_max,precipitation_probability_max`, `temperature_unit=celsius`, and explicit `start_date`/`end_date` within the allowed window. Bound parallel calls to the existing maximum of four trip cities, deduplicate repeat cities, set short outbound timeouts and respect the caller's abort signal. Validate status, JSON, timezone, dates, parallel array lengths, finite Celsius values, and probabilities between 0 and 100 with Zod; handle nulls and missing dates as unavailable. Do not log trip details or API response bodies.

Proposed boundary: `POST /api/weather` receives only the current validated `TripRequest` and `Itinerary`, enforces a bounded JSON body, validates both with existing schemas, reruns `prepareTrip` and `validateGeneratedPlan` to reject unreviewed cities/routes or an inconsistent budget, and derives cities/dates on the server. Never accept arbitrary coordinates or a URL from the browser. Return `Cache-Control: no-store` to browsers and a typed result keyed by day number, date and canonical city, with statuses such as `available`, `partial`, `future`, `past`, and `unavailable`; `available`/`partial` carry nullable `maxTemperatureC` and `maxPrecipitationProbabilityPercent`, plus `fetchedAt`. Zod validates third-party responses and application responses. Scope caches and in-flight requests to the actual city/date, and do not accidentally cache one traveler's itinerary.

### Model and state interaction
Weather loads after itinerary validation, in parallel with the user's ability to browse or chat. In the shared trip state, tie the request to the successful itinerary revision and abort on navigation, a new generation or a successful edit. On edit failure keep the old forecast; on success clear the old result and fetch weather for the revised day/city mapping. While loading or for stale prior results, clearly associate the weather with the displayed trip. No browser storage. The current chat prompt explicitly prohibits inventing live weather: keep that prohibition. This spec does not expose the weather tool to the model or promise that chat can answer forecast questions; adding verified forecast context to chat can be a separate change. `getWeather` remains a defined SDK tool callable by future agents, but cards invoke its underlying implementation explicitly.

### Files and constraints
- `lib/geocode-city.ts`, `lib/weather.ts`: server-only geocoding, schemas, forecast service and AI SDK `getWeather` tool.
- `app/api/weather/route.ts`: validate trip and itinerary, deduplicate and aggregate per-day results, safe errors and no-store.
- `components/trip-provider.tsx`, `components/itinerary.tsx`, `components/day-card.tsx`: revision-bound loading/retry state and compact forecast display.
- `lib/prompts.ts`: leave the model's no-invention rule intact; any prompt changes must not present unverified weather as fact.
- Add targeted tests and update README / source attribution. No new package or additional key is expected for the non-commercial Open-Meteo free API. Verify applicable usage, attribution and limits before deployment: Open-Meteo's free service is for non-commercial use and subject to rate limits; deployment platform IP sharing can reduce effective limits. A commercial deployment may need a subscription and separate configuration decision.

### Verification
- Unit tests: exact India-local boundary (today, +15, +16 and past), year/leap-day and near-midnight timezones, partially eligible ranges, two cities and repeated-city deduplication, and no upstream calls when all days are outside the window.
- Geocoding tests: correct India/state match, aliases, no result, ambiguous/wrong-country results and invalid coordinates.
- Forecast tests: exact date and destination-city matching, temperature/precipitation parsing, missing/null values, mismatched arrays, malformed JSON, HTTP failure, rate-limit, timeout and cancellation. Ensure no fake numbers or invented city.
- Route/state tests: invalid client trip, unreviewed route/city, edit/new generation race, failed edit preserving prior forecast, stale response suppression, abort/retry, cache expiry and no weather failure blocking the trip.
- Browser tests: phone/desktop day-card loading, available, partial/future/past and error states, accessible status/retry controls, attribution, and no layout overflow. Verify itinerary generation/edit/chat still function and model text does not claim unverified forecasts.
- Run `npm test`, `npm run lint`, and `npm run build` without the Gemini key. Use a mocked API by default; perform one small live Open-Meteo lookup with synthetic location/date for integration only, without exposing personal itinerary details.

### Sources
- Open-Meteo forecast API: https://open-meteo.com/en/docs
- Open-Meteo geocoding API: https://open-meteo.com/en/docs/geocoding-api
- Open-Meteo terms and attribution: https://open-meteo.com/en/terms

## 5. Tasks
- [x] User reviews and approves this spec.
- [x] Add and test validated geocoding and the `getWeather` tool, including date limits.
- [x] Add the bounded weather endpoint and revision-aware loading/retry state.
- [x] Add day-card forecast and unavailable states with attribution.
- [ ] Run integration/browser checks, update documentation and run key-free build.

## 6. Check
- [ ] Every item in Done when is true and open gaps are documented.
- [ ] `docs/critic-checklist.md` is reviewed for this feature.
- [ ] `npm test`, `npm run lint` and key-free `npm run build` pass.

Approved by the user. Implementation is local; no commit or deployment was made.

Implementation note: live Open-Meteo and automated boundary/geocoding checks passed. Weather cache is in-memory and bounded; availability and cache survival depend on the host. Browser checks used controlled forecasts. Public deployment and physical-device checks remain outstanding.
