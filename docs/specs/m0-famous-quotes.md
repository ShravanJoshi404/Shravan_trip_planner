# Spec: Famous quotes
**Milestone:** M0 · **Status:** Done

## Why
Replace the joke demo with famous personalities' quotes.

## Done when
- A Show me a quote button displays a quote, author, and source.
- Loading and friendly errors remain. The API key stays server-side.

## Not now
Trip planning, saved quotes, dependencies, deployment.

## Plan
Gemini selects from an established quote collection using a Zod-validated ID.
This prevents invented quotations and attribution. Retain existing styling.

## Tasks
- [x] Replace joke UI/API and update documentation.
- [x] Run lint, production build without a key, and endpoint checks.

## Check
- [x] Lint and build pass.
- [x] Endpoint checks pass (local success and missing-key HTTP 503).
- [ ] Browser interaction and deployment (manual).