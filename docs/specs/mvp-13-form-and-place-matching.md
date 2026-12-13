# Spec: Start with the form and recognize place names

**Milestone:** MVP refinement 13 - **Status:** Done

## 1. Why
Travelers should land on the trip form and enter Indian destinations without a minor typo preventing planning.

## 2. Done when
- [x] The form opens first, including when an empty results URL is visited.
- [x] Common aliases and unambiguous small spelling mistakes work for destinations and starting city, with inferred names visible.
- [x] Bangalore, Mysore and Udupi are recognized; a feasible reviewed route can be planned within the existing limits.
- [x] Unknown or ambiguous names and unsupported routes have specific, honest messages.

## 3. Not now
- Worldwide geocoding, live schedules, unlimited Indian coverage, or invented travel times.

## 4. Plan
Use the existing form, redirect an empty results page to it, and retain in-memory results when available. Match exact city/region aliases first; match one insertion, deletion, substitution or adjacent transposition only when the result is unambiguous. Show the inferred names by the inputs. Add Udupi and a source-backed one-way Mysuru-to-Udupi travel estimate. Respect existing group mobility and day limits. Keep reference data and client/server validation consistent.

## 5. Tasks
- [x] Update place matching, messages and supported reference data.
- [x] Show recognized places and bring empty results visitors to the form.
- [x] Check aliases, spelling, ambiguity, foreign names, route feasibility, browser flow, lint and key-free build.

## 6. Check
- [x] Done when criteria verified; report coverage and route limitations.
- [x] Critic checklist reviewed; lint and build pass.

Verified locally with 19 tests, lint, key-free build and a browser check. A synthetic live request successfully included Bengaluru, Mysuru and Udupi. Coverage remains limited to the listed places and reviewed routes; the 6-hour mobility ceiling and trip-length constraints still apply.
