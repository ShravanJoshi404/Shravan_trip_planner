# Spec: Trip start and end dates

**Milestone:** MVP refinement 15 - **Status:** Done

## 1. Why
Travelers choose actual start and end dates instead of just a month.

## 2. Done when
- [x] The form collects start and end dates; the inclusive trip length is calculated automatically (1-4 days).
- [x] Missing, invalid, reversed or too-long dates are rejected with a clear message.
- [x] The summary and day cards display dates; itinerary, chat and editing receive the same validated dates.
- [x] Seasonal context follows each date, including month and year boundaries.

## 3. Not now
Longer trips, live forecasts, time-of-day scheduling or changing dates through chat.

## 4. Plan
Keep the existing day-count contract but derive it from two ISO calendar dates, checking consistency at the server boundary. Use UTC calendar arithmetic to avoid timezone shifts; both dates count as trip days. Attach date-specific seasonal reference context and show date labels in summary and cards. Keep other form and itinerary behavior intact.

## 5. Tasks
- [x] Update the trip schema, calendar arithmetic, seasonal grounding and date fields.
- [x] Update the summary, day cards, chat/edit context and tests.
- [x] Check dates across months, leap years and mobile layouts; run lint, tests and key-free build.

## 6. Check
- [x] Review criteria and critic checklist; record limitations.

Verified locally: 23 tests, lint, key-free build, and a browser check covering a leap-day trip, invalid range, date labels, populated Back to form, desktop fit and mobile width. Dates are calendar dates, not forecasts; trips remain limited to four inclusive days.
