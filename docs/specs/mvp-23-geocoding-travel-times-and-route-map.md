# Spec: Geocoding, travel-time tool and itinerary route map

**Milestone:** Agent tools - **Status:** Geocoding and travel-time tools implemented; map removed at user request

> The Google map portion is historical and was removed at the user's request. Geocoding and travel-time tools remain.

## 1. Why
As a traveller, I want my itinerary to use grounded travel estimates and show my route on a map, so I can understand where I will go and how long journeys may take. These tools also provide structured inputs for the proposed logistics agent.

## 2. Done when
- [ ] A server-side `geocodeCity(name)` returns validated Indian coordinates and state, or null when no suitable match exists; the existing weather feature keeps working.
- [ ] `getTravelTime` returns a sourced road distance and time when available, or a clearly identified reviewed reference estimate when applicable. Train and flight use reviewed reference data only; an uncovered route is reported as unavailable.
- [ ] Once the map-key conflict below is resolved, a map under the itinerary day cards shows the actual itinerary stops in order and refreshes after a successful edit. A missing key or map failure never blocks the itinerary.
- [ ] A trip with a single city and a trip with mixed transport modes are represented honestly; no road path is implied for a flight or train.
- [ ] Missing coverage, failed geocoding, routing errors and cancellation are handled safely, with no invented travel times or distances.

## 3. Not now
- Booking, live train/flight schedules, traffic guarantees, unrestricted country-wide route coverage or replacing reviewed safety checks with unverified values.
- Implementing the four agents, changing their unapproved specs, route optimization, or returning the user to the deferred India state map.
- Choosing a map-key exposure approach without a separate user decision, or bypassing provider terms with an unverified proxy.

---

## 4. Plan

### Geocoding
`lib/geocode-city.ts` already contains a helper used by weather. Reuse and extend it rather than introducing a competing function. The current implementation resolves names against the reviewed India catalogue, checks state and populated-place identity and queries up to 100 candidates. The requested query uses Open-Meteo `countryCode=IN` and `count=1`; add `state` to the returned object (from the validated Open-Meteo administrative area) and preserve cancellation, bounded response parsing and caching. Reject missing state or invalid coordinates as no suitable match; provider failures remain distinguishable from a genuine no-match for diagnostics and fallbacks.

**Tradeoff requiring review:** with `count=1`, the top match may be the wrong Indian city or fail the existing state check even when the correct match is further down the results. Qualify each catalogue name with its known state where supported, validate country/state/name and populated-place type, and return null rather than guess. Measure the impact on the existing weather city coverage. If that regression is unacceptable, revise this spec and agree whether to retain multiple-candidate lookup for weather. This tool does not expand supported planning destinations by itself.

### Travel-time tool
Add server-only `lib/travel-time.ts` and an AI SDK `getTravelTime` tool backed by a directly callable service. Use strict Zod schemas and accept `{ from: string, to: string, mode: "road" | "rail" | "flight" }`; resolve cities against existing India references. For road, geocode both cities and call an approved OSRM deployment's route endpoint with `driving` and `longitude,latitude;longitude,latitude` order. Validate its response and convert metres to km and seconds to hours. Return an explicitly labelled driving estimate with source and retrieval time; it is not live traffic or a door-to-door travel guarantee. Do not silently call an unapproved public demo service for production: confirm endpoint, usage policy, coverage, attribution and availability before implementation/deployment.

For rail or flight, or when road geocoding or OSRM fails, look up the exact directed city pair and mode in the existing validated `data/india-travel-times.json`. Use the conservative upper bound for `hours`; the file currently contains hour ranges, not distances, so return `distanceKm: null` rather than inventing a distance. No reverse edge is implied. Return a typed result such as `{ status: "available", mode, source: "osrm" | "reference", distanceKm: number | null, hours, observedAt: string | null }` or `{ status: "unavailable", mode, reason }`. A caller cancellation stops work instead of launching a fallback. Bound upstream timeouts and response sizes; no user-provided URLs, raw provider errors or personal travel logs.

The existing planner preflight and `validateGeneratedPlan` require reviewed directed edges and exact conservative reference upper hours. Adding this tool alone must not broaden coverage or inject incompatible OSRM hours into `Itinerary.travel.hours`: expose OSRM values as supplemental estimates until a separately approved change updates preflight, pacing buffers and final validation together. Tool availability does not guarantee every transport mode or city pair is covered. Reference estimates may include planning buffers that OSRM driving durations do not.

### Route map and the key conflict
The desired integration is `app/api/map`, reading `GOOGLE_MAPS_DEMO_API_KEY` server-side, with a map beneath the day cards. However, Google's documented Maps Embed API uses an iframe URL containing the API key. A route handler that returns or redirects to that URL, or serves an HTML iframe containing it, still reveals the key to the browser and network inspector. Therefore **a conventional Google Maps Embed cannot both render in the browser and keep that key secret from the client**. Do not implement a key-exposing route or assume that proxying Google content is supported. The project AGENTS.md also says its current sole secret is the Gemini key and must never be returned: any decision must reconcile the repository rules and distinguish a restricted browser-visible key from a server secret.

Decision options for review:
1. Use a dedicated Google Maps Embed key that is intentionally browser-visible, restricted in Google Cloud to the Maps Embed API and approved website referrers. A server handler can read configuration, but cannot keep that key hidden. Update the project rules if necessary and document restrictions, key rotation and local/deployment setup.
2. Keep the key strictly server-only and select a different mapping approach whose documented terms and architecture support that requirement. This needs a separate design and provider/terms review before committing to a specific implementation.

Until a choice is explicitly approved, the map implementation and its acceptance criterion remain blocked. Google Maps Platform account setup and applicable billing settings must be checked; do not promise availability or cost without current provider verification.

After the decision, create a responsive accessible map section immediately below day cards. Derive stops only from the validated displayed itinerary, preserve order and repeated-city visits where meaningful, and refresh on a successful edit/new generation. One-city itineraries show a place, not fabricated directions. Standard Google Embed directions have one travel mode per embed; mixed-mode trips must not be represented as one continuous driving route. Present appropriately labelled individual legs/maps or an honest place-only overview after confirming feasible provider capabilities. Do not invent routes for rail, flights, ferries or unavailable legs. Include an accessible text list and no-key/error fallback; an iframe cannot reliably report all cross-origin rendering errors, so don't promise automatic detection of every provider-side failure. The browser sends displayed locations to the map provider when it loads; disclose this near the map. Check source, attribution and any third-party terms.

### Tests and sequence
First test the helper independently, including invalid/ambiguous candidates and regression tests for weather. Then implement and test travel-time success, units, coordinate order, directed/mode-specific fallback, missing distance, absent edge, malformed responses, timeout and cancellation. Next implement the approved map approach and test one-city, repeated stops, mixed modes, edits, key unavailable and responsive/accessibility states. Verify that browser responses and logs meet the chosen key policy. Run `npm run build` without keys after each small implementation task, plus `npm test`, `npm run lint`, and the critic checklist before completion. Use mocked providers by default and a synthetic live check only when configuration permits.

References: [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api), [Google Maps Embed documentation](https://developers.google.com/maps/documentation/embed/embedding-map), [Google Maps API security guidance](https://developers.google.com/maps/api-security-best-practices), [Google Maps Embed usage and billing](https://developers.google.com/maps/documentation/embed/usage-and-billing).

## 5. Tasks
- [x] Approve the geocoding and travel-time tools; the map-key approach remains a separate decision.
- [x] Extend geocoding and test mocked weather compatibility; run a key-free build. Live city coverage remains to be verified.
- [x] Implement and test travel-time tool and safe reference fallback; run a key-free build. OSRM requires a configured deployment.
- [x] Implement the approved route map and fallbacks; run a key-free build.
- [x] Verify mock integration, docs, critic checklist, tests, lint and key-free production build; a live map requires the separately configured restricted key.

## 6. Check
- [ ] All acceptance criteria are verified and provider limitations are communicated honestly.
- [ ] No unapproved exposure of keys, unsupported routing, invented distances or accidental change to route validation.
- [ ] `npm test`, `npm run lint` and `npm run build` pass without API keys.

## Approved map decision
The user approved a dedicated, browser-visible Google Maps Embed key, restricted to the Maps Embed API and allowed website referrers. The Gemini key stays private. Map implementation uses this decision instead of the earlier pending options.

Map UI and route validation were verified with simulated Google Maps responses; live provider display and key restrictions require owner configuration.
