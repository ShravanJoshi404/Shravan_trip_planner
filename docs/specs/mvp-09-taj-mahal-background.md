# Spec: Taj Mahal page background

**Milestone:** MVP refinement 9 - **Status:** Done (approved by the user's implementation request)

## 1. Why
As a traveller, I want the Taj Mahal to replace the Munnar background while keeping the page readable.

## 2. Done when
- [x] A real Taj Mahal photo is the decorative page background, with a locally compressed asset and dark overlay.
- [x] Desktop/mobile cropping keeps the central dome visible; the photo remains viewport-sized on long pages.
- [x] Current photo credit, source, licence and modification notes identify the new image correctly.
- [x] Trip form, compact summary and itinerary still render and work.

## 3. Not now
Changing trip generation, dependencies, previous asset deletion, commits or deployment.

## 4. Plan
- Replace the image source, current background naming, changelog text and photo credit.
- Use Reflection of the Taj Mahal by Nelson C Simon, CC BY-SA 4.0, from Wikimedia Commons. Store a resized WebP and distribute the adapted image under the same licence.
- Retain next/image, viewport cover, local fallback, dark overlay and current form surfaces. Position the image to preserve the dome on portrait screens.
- Files: app/page.tsx, app/globals.css, public/images/taj-mahal.webp, public/background-attribution.txt and current documentation.

## 5. Tasks
- [x] Prepare the local asset and update attribution.
- [x] Replace the background and verify desktop/mobile views.

## 6. Check
- [x] The image loads locally and is visible on desktop/mobile, with no overflow or page errors.
- [x] Form validation and generated-result rendering still work.
- [x] npm run lint and a production build without a key pass; applicable critic checklist reviewed.

Verification: ESLint and the production build with an explicitly empty API key passed. Desktop (1440px) and mobile (390px) screenshots were inspected; the central dome remains visible. Browser checks passed for local image loading, fixed viewport background during scrolling, no horizontal overflow, correct photo credit, dark fallback, form validation and generated-result rendering. No page errors or external runtime requests. The local WebP is 1920x1280 and 215,872 bytes. No dependency, secret change, commit or push.
