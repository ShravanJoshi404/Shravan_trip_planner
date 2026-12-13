# Spec: Interactive India map

**Milestone:** M0 extension · **Status:** Done

**Current placement:** Deferred until after the MVP at the user's request.
The prototype files are retained, but its landing-page integration has been removed.
The completed checks below describe the original prototype, not the current page.

## 1. Why
As a traveller, I want to select a state on a labeled map of India so I can
choose where to plan my trip.

## 2. Done when
- [x] The landing page prominently displays an India map with distinct state
  boundaries and readable names, including union territories and island insets.
  Small regions use callouts rather than overlapping labels.
- [x] Clicking or keyboard-activating a state highlights it, smoothly zooms to
  its boundaries, and displays the selected state name in an adjacent panel.
- [x] The panel says "Plan a trip to [state]" and explains that trip planning is
  coming soon. Selection is the starting point; no itinerary is generated yet.
- [x] A "Back to India" control restores the full map. Visitors can switch states
  through an accessible state selector, including on mobile.
- [x] Labels, controls, and selection remain usable on narrow screens and with
  keyboard input. Zoom respects reduced-motion preferences.

## 3. Not now
Itinerary generation, planning forms, saved trips, accounts, AI map calls,
live map tiles, deployment, or automatic commit/push.

## 4. Plan
- **Layout:** Widen the homepage for a prominent map and selection panel beneath
  the intro; stack the panel on mobile. Preserve the night-sky theme and quote feature.
- **Geometry:** Find a reusable, licensed India administrative boundary dataset,
  verify current region coverage and attribution, and bundle simplified SVG geometry
  locally. Use geographic shapes rather than an illustrative approximation.
- **Labels:** Keep text readable during zoom; use leader lines/callouts for small
  states and territories, plus labeled insets for island groups.
- **Interaction:** A small client component owns selected region and animated SVG
  camera transform. Regions support pointer and keyboard selection. A native selector gives
  every region an alternative accessible target. Focus remains predictable on reset.
- **Files:** Add components/india-map.tsx, local map data, source/license notes,
  and a Zod map-data schema. Update app/page.tsx, app/globals.css as needed, and
  the homepage changelog.
- **Data shapes:** Validate stable region IDs, names, SVG paths, zoom bounds,
  label positions, and any inset/callout coordinates with Zod.
- **Model call:** None. Map interaction works without an API key.
- **Dependencies:** Prefer native SVG and React; no map service or API key.

## 5. Tasks
- [x] Verify and prepare licensed geometry, labels, and source attribution.
- [x] Build labeled map, selection, zoom/reset, and planning placeholder panel.
- [x] Integrate with the landing page and update the changelog.
- [x] Verify desktop/mobile rendering, small regions, islands, keyboard controls,
  reduced motion, selection/reset, and preservation of the quote feature.
- [x] Run lint and production build without an API key; review critic checklist.

## 6. Check
- [x] All acceptance criteria above verified.
- [x] Map source/license and full region coverage documented.
- [x] No new secret, service, database, or AI request introduced.
- [x] Lint and build pass.
## Verification
- ESLint passed.
- Production build passed with GOOGLE_GENERATIVE_AI_API_KEY explicitly empty.
- Local Chrome browser checks passed at desktop (1440 px) and mobile (390 px):
  all 36 region selections, pointer selection, keyboard Enter/Escape, reset,
  reduced-motion preferences, no page overflow, and selected region fitting mobile.
- Desktop overview, Rajasthan close-up, mobile overview, and Chandigarh close-up
  screenshots were visually reviewed. No browser page errors were observed.
- The quote button remains present; its component and API were not changed.
- Source licenses, geometry transformations, and regeneration are documented in
  public/map-attribution.txt. No runtime map service or new dependency.
- Reviewed against docs/critic-checklist.md; travel-generation checks do not apply.
- Deployment and commit/push are outside this feature's approved scope.