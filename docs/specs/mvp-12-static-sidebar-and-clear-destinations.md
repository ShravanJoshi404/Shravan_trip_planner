# Spec: Static trip flow and clear destination labels

**Milestone:** MVP refinement 12 - **Status:** Done (approved by the user's correction request)

## 1. Why
The right-hand sidebar should be static rather than independently scrollable. The summary must distinguish the starting city from the requested region, rather than imply that a city-to-state label is a travel leg.

## 2. Done when
- [x] The trip-flow sidebar has normal static positioning, natural height and no internal scrollbar on desktop or mobile. The page scrolls normally.
- [x] The compact summary labels Destination and Starting city separately; it does not use a route arrow between those form values.
- [x] A Guwahati starting city / Assam destination is presented as a city and its requested region. Actual city-to-city travel still comes only from the generated itinerary.
- [x] The pending streaming-chat plan remains unimplemented and records the static-sidebar requirement.

## 3. Not now
Chat implementation, reference coverage expansion, new itinerary generation logic, dependencies, commits or deployment.

## 4. Plan
Change route-sidebar CSS to static position, unrestricted height and visible overflow. Replace the summary's route-like heading with compact semantic destination/start labels. Update current UI notes and the unapproved chat plan. Keep day-anchor navigation and existing route checks.

## 5. Tasks
- [x] Update sidebar styles and summary labels.
- [x] Verify two/four-day Guwahati stays, desktop/mobile overflow, normal page scrolling and day links.

## 6. Check
- [x] Applicable critic checklist and acceptance criteria pass.
- [x] npm run lint and a key-free npm run build pass.

Verification: ESLint and a production build with an explicitly empty API key passed. Chrome checks of two/four-day synthetic Guwahati stays confirmed labelled Assam destination and Guwahati starting city, natural sidebar height, static positioning, visible overflow with no internal scrollbar, normal page scrolling, accessible day links, no mobile overflow and no page errors. No chat component, endpoint or dependency was added; the chat specification remains Draft.
