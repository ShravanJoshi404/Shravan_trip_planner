# Planning reference data

The planner reads these files before asking Gemini to draft a trip. The model is
not allowed to fill missing journey times or seasonal reference entries itself.

| File | Purpose |
| --- | --- |
| india-destinations.json | Canonical city names, aliases, regions and seasonal-profile IDs |
| india-seasons.json | Four seasonal periods covering all 12 months, with regional caution flags |
| india-travel-times.json | Explicit directed journey ranges and their source/buffer assumptions |
| india-map.json | Retained geometry for the deferred post-MVP map; not loaded by the planner |

## Current coverage

- 22 cities across 15 regions.
- 6 explicitly directed road connections; reverse routes are not assumed.
- Every city supports a stay beginning in that city. Multiple destinations need
  covered connections and must fit within 1–4 days.
- Entered city names are resolved exactly through aliases. Unknown or ambiguous
  destinations are returned to the form for correction.
- There is no Rajasthan-only pilot restriction and no example on the page.

## Sources and interpretation

See [planning source notes](../public/planning-notes.txt) for source URLs,
publisher details, review date, estimate derivations, and reuse notes.
Seasonal guidance is broad climatology, not weather forecasting.
Journey ranges include documented editorial buffers. The upper range is used
for planning; actual conditions still need confirmation. Some road baselines
are historical, explicitly identified in the notes, and should be refreshed.

The JSON is Zod-validated in lib/travel-reference.ts. Duplicate IDs/edges,
missing seasonal months, invalid bounds and unknown city references fail loading.

## Work in progress

- Expand reviewed city-pair coverage, including reverse directions separately.
- Refresh historical road baselines and validate additional transport modes.
- Improve city-specific seasonal granularity beyond the initial broad profiles.
- Keep source dates, assumptions and the public coverage display up to date.
- Add a destination only with a corresponding valid full-year seasonal profile.

The current implementation is complete for this catalogue; nationwide reference
coverage remains ongoing. It never silently falls back to guessed route times.

## Deferred map

The prototype files are retained for after the MVP. See
[map attribution](../public/map-attribution.txt) and scripts/prepare-india-map.py.
The current landing page and trip form do not use the map.
