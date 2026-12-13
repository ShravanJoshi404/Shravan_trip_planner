# Spec: Munnar scenic page background

**Milestone:** MVP refinement 8 - **Status:** Done (user approved option 1)

> Historical background, replaced by [the Taj Mahal in refinement 9](mvp-09-taj-mahal-background.md).

## 1. Why
As a traveller, I want the page to evoke the green tea hills of Munnar while keeping the form and itinerary easy to read.

## 2. Done when
- [x] A real Munnar tea-plantation photo replaces the gradient/rangoli page background.
- [x] The image covers the viewport on desktop/mobile and remains scenic when scrolling a long itinerary; a dark overlay keeps text and controls readable.
- [x] The photo is stored locally as a compressed asset; the page does not depend on a third-party photo host at runtime. A plain dark fallback remains.
- [x] Photographer, original source, licence and display modifications are credited; the page includes a small linked photo credit.
- [x] Existing trip generation and responsive layout are preserved.

## 3. Not now
A carousel, background animation, changing the trip form, generated imagery, new dependencies, commits or deployment.

## 4. Plan
- **Asset:** Tea plantation in Munnar by Jakub Michankow, CC BY 2.0, from Wikimedia Commons. Use a landscape crop/cover treatment and dark overlay; locally resize/re-encode for fast loading.
- **UI:** Decorative, viewport-filling image layer in the server page using next/image; retain solid, translucent form panels. Remove competing rangoli decoration from this page.
- **Files:** app/page.tsx, app/globals.css, public/images/munnar-tea-hills.webp, public/background-attribution.txt and documentation.
- **Model/data contracts:** Unchanged.

## 5. Tasks
- [x] Add the compressed scenic asset and attribution.
- [x] Apply responsive image/overlay and remove old page decoration.
- [x] Check initial page, scroll, form focus and generated results on desktop/mobile.

## 6. Check
- [x] Acceptance criteria and applicable critic checklist pass.
- [x] npm run lint and a build with no key pass.

Verification: ESLint and the production build with an explicitly empty API key passed. Desktop (1440px) and mobile (390px) screenshots were inspected, including generated results. Browser checks confirmed the image loads locally, viewport cover remains fixed during long-page scrolling, no horizontal overflow or page errors occur, the dark fallback works when the image is blocked, credit links are present, and form validation/generation rendering still work with synthetic intercepted results. The image is 1920x1103 WebP (365,644 bytes); no new dependency, key change, commit or push.
