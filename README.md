# India Trip Planner: AI Developers Workshop starter

The starter app for the [AI Developers Workshop](https://shashankbl.github.io/ai_developer_workshop/). Over two days you'll turn this "Coming soon" page into a multi-agent trip planner for India, one milestone at a time.

> **Think of it like a restaurant opening its doors with a "Coming soon" sign.** Nothing is on the menu yet, but the kitchen, the address and the front door all work. Every feature you build later is just a change to a place that already exists: push, and it's live.

**Milestone M0 (this repo):** get the app running on your laptop and live on a public `.vercel.app` link. No AI features yet.

---

## Before you start

You need the tools from the workshop **Setup Guide**:

| Tool | Check it works |
| --- | --- |
| Node.js 20.9 or newer (current LTS recommended) | `node -v` in a terminal |
| GitHub Desktop, signed in to your GitHub account | Open it |
| VS Code | Open it |
| A Vercel account (Hobby, free), signed in with GitHub | [vercel.com](https://vercel.com) |
| A Gemini API key from Google AI Studio | Keep it somewhere private; **never** paste it in the chat |

## Get started: nine steps, about 16 minutes

```mermaid
flowchart LR
  A["📥 Clone"] --> B["🔑 .env.local"]
  B --> C["💻 npm install<br/>npm run dev"]
  C --> D["👀 localhost:3000"]
  D --> E["☁️ Publish to<br/>your GitHub"]
  E --> F["▲ Import into Vercel<br/>+ add key"]
  F --> G["🚀 your-name.vercel.app"]
```

### On your laptop

1. **Clone the repo.** In GitHub Desktop: **File → Clone repository → URL**. Paste the link from the workshop chat and click **Clone**.
2. **Open the folder in VS Code.** In GitHub Desktop: **Repository → Open in Visual Studio Code**.
3. **Add your API key.** In VS Code, copy `.env.example` and name the copy `.env.local`. Open `.env.local` and paste your Gemini key right after the `=`, with no spaces or quotes:
   ```
   GOOGLE_GENERATIVE_AI_API_KEY=your-key-here
   ```
   > On Windows, make sure the file is really called `.env.local` and not `.env.local.txt`.
4. **Install and start.** Open VS Code's terminal (**Terminal → New Terminal**) and run:
   ```bash
   npm install
   ```
   ```bash
   npm run dev
   ```
5. **See it.** Open [http://localhost:3000](http://localhost:3000). You should see **India Trip Planner** with a blank trip form.
   Complete the form and choose **Generate trip**. The app opens /itinerary with a compact summary above the day-by-day plan and a route timeline on the right. Costs are predicted estimates; actual prices may vary.

### Put it online

6. **Publish to your GitHub.** In GitHub Desktop, click **Publish repository**. Keep **Keep this code private** checked if you like; either works.
   Check the **Changes** tab first: `.env.local` must **not** be listed.
7. **Import into Vercel.** On [vercel.com](https://vercel.com): **Add New → Project**, find your repo, and click **Import**. Leave the framework preset as **Next.js** and the root directory as is.
8. **Add your key to Vercel.** Before deploying, open **Environment Variables** and add:
   - Name: `GOOGLE_GENERATIVE_AI_API_KEY`
   - Value: your Gemini key
9. **Deploy.** Click **Deploy**, wait about a minute, then open your `<name>.vercel.app` link. Try it on your phone too, and post the link in the cohort chat 🎉

From now on, every push to `main` redeploys automatically.

### You're done with M0 when

- [ ] `npm run dev` serves the starter page with no errors in the terminal
- [ ] The project is in **your own** GitHub repo, and `.env.local` is **not** in it
- [ ] Your `.vercel.app` link loads the same page from a phone or another browser
- [ ] `GOOGLE_GENERATIVE_AI_API_KEY` is set in Vercel → Settings → Environment Variables
- [ ] Trip planning works on your live link
- [ ] You posted your live link in the cohort chat

---

## Keeping your key safe 🔐

> **Analogy:** the API key is the key to the restaurant's pantry. The kitchen (the server) holds it. Diners (the browser) never see it; they only get the dishes.

```mermaid
flowchart LR
  subgraph Browser["🌐 Visitor's browser (public)"]
    P["Page"]
  end
  subgraph Server["🔒 Server: your laptop or Vercel"]
    R["app/api/**<br/>route handlers"]
    K[("GOOGLE_GENERATIVE_AI_API_KEY")]
  end
  G["✨ Gemini"]
  P -- "fetch /api/..." --> R
  K -. read only here .-> R
  R -- "key sent here" --> G
```

- The key lives in exactly **two** places: `.env.local` on your laptop and Vercel's environment variables.
- Only server code (`app/api/**`) reads it. Never use it in a `"use client"` component.
- **Never** prefix a secret with `NEXT_PUBLIC_`: anything with that prefix is sent to every visitor's browser.
- Never paste the key into the chat or show it while screen-sharing. If it leaks, delete it in Google AI Studio and create a new one.

---

## Folder tour

```
ai-app-starter/
├── app/
│   ├── page.tsx              # The home page: trip form, day cards, changelog
│   ├── layout.tsx            # Shared HTML shell, fonts and page title
│   ├── globals.css           # Tailwind CSS setup and colours
│   └── api/
│       ├── health/route.ts   # GET /api/health: checks your Gemini key (server only)
│       └── itinerary/route.ts # POST /api/itinerary: validates and plans a trip
├── components/
│   ├── trip-planner.tsx      # Form, compact summary and generation flow
│   └── rangoli.tsx           # Decorative rangoli art for the landing page
├── lib/
│   ├── model.ts              # GEMINI_MODEL: the one place the model ID lives
│   └── gemini-errors.ts      # Friendly messages for key and model problems
├── data/                     # Reference data: travel times and seasons (from M1)
├── docs/
│   ├── spec-template.md      # One-page spec: copy it for every new feature
│   ├── specs/                # Your specs live here (README.md explains how)
│   └── critic-checklist.md   # Review every change against this
├── public/                   # Static files served as-is
├── CLAUDE.md                 # Project rules for AI coding assistants…
├── AGENTS.md                 # …the same rules for Codex, Cursor and others…
├── GEMINI.md                 # …and for Gemini CLI
├── .env.example              # Template for .env.local (no real key in it)
└── package.json              # Scripts and dependencies
```

**Already installed for later milestones:** the [Vercel AI SDK](https://ai-sdk.dev) (`ai`, `@ai-sdk/google`) for model calls, and [Zod](https://zod.dev) for checking that data has the shape we expect.

## MVP planning flow

Enter a region or cities, Indian starting city, start and end dates (1–4 days inclusive), 1–15 travellers
with age-band counts and group mobility needs, an INR group budget, and interests. Choose **Generate trip** to open the separate /itinerary page immediately. A compact summary appears at the top, followed by the day cards and a static trip-flow sidebar on the right. Day cards show activities, travel and daily
predicted group cost estimates within your maximum budget. Actual prices may vary. Edit details to make a new draft; cancel/retry preserves answers.

The existing Flash-Lite model is configured only in lib/model.ts; its key stays
on the server. The request is validated before any model call. Output is checked
against the Itinerary schema and reviewed routes. Costs are estimates, not live prices.

Reference coverage is still growing. Open **Current destination & route coverage**
below the form for supported cities and one-way connections. See
[data notes](data/README.md) and [source assumptions](public/planning-notes.txt).
The landing page contains no demo itinerary or prefilled example.

Checks:
- npm test: contract, reference, grounding, budget and API error cases.
- npm run lint: lint all application code and test tooling.
- node scripts/build-without-key.cjs: run npm run build with an explicitly empty
  key in the child process, leaving the parent environment unchanged.

On Windows in a synced folder, Next.js build cleanup can encounter EPERM on
reparse-point directories. Stop the local server before rebuilding. Preserve
existing generated build items in a dedicated backup under .next/cache before
retrying; Next.js leaves that cache directory intact. Avoid bulk cache deletion
in a OneDrive folder, since it can queue synced deletions. Source and environment
files do not need to change.

## Map prototype: deferred until after the MVP

The interactive map is currently removed from the landing page. Its component,
geometry, styles, and source notices are retained for later use. The MVP specs
start with direct destination entry in the trip form and have no map dependency.

See [map attribution](public/map-attribution.txt) for the retained prototype's
sources, MIT notices, and regeneration instructions.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server at `localhost:3000` and reloads as you edit |
| `npm run build` | Builds the production version (what Vercel runs). Works without a key |
| `npm run start` | Serves the production build locally (after `npm run build`) |
| `npm run lint` | Checks the code for common mistakes |
| `npm test` | Runs planner contract, reference and API checks |

## Checking the Gemini connection

Open **/api/health** in the browser to see a JSON connection report. It uses the shared model in lib/model.ts. The quote feature has been removed.

| What you see | Meaning |
| --- | --- |
| `"ok": true` | Key works 🎉 |
| "... is not set" | No key found. Check `.env.local` (then restart `npm run dev`) or Vercel's env variables (then redeploy) |
| "Gemini rejected the API key" | Key is wrong or was deleted. Paste it again from Google AI Studio |
| "Gemini doesn't recognise the model" | The model ID in `lib/model.ts` is wrong or retired |
| "rate limit or quota reached" | Too many calls. Wait a minute |

> Each visit to `/api/health` is a real (small) Gemini call that counts against your quota, so don't share your link with a crowd until you add limits.

## Working with AI coding assistants

`CLAUDE.md`, `AGENTS.md` and `GEMINI.md` hold the **same** project rules (stack, security, conventions). Your assistant reads them automatically, so it knows to keep the key server-side, use `lib/model.ts`, and so on. If you change a rule, change it in all three files.

> `next dev` adds a managed Next.js block to the end of `AGENTS.md`. That's expected; commit it with your work.

### Spec first, then code

Every feature starts as a one-page spec. You write what you want and how you'll know it's done; your assistant drafts the plan and waits for your approval before coding.

```mermaid
flowchart LR
  A["✍️ You write<br/>Why · Done when · Not now"] --> B["🤖 AI drafts<br/>Plan · Tasks"]
  B --> C{"👀 You approve?"}
  C -- "change it" --> B
  C -- "yes" --> D["🛠️ AI builds"]
  D --> E["✅ Check"]
  E --> F["🚀 Push"]
```

1. Copy `docs/spec-template.md` to `docs/specs/<milestone>-<feature>.md` and fill in the top half.
2. Ask your assistant: *"Read docs/specs/&lt;name&gt;.md. Fill in Plan and Tasks only, then stop and wait for my approval."*
3. Review, approve, and let it build one task at a time.
4. Check it against the spec and `docs/critic-checklist.md`.
5. Add an entry to the `changelog` list at the top of `app/page.tsx`, then push. It's live.

Step-by-step guide with an example: [`docs/specs/README.md`](docs/specs/README.md).

---

## Common problems and fixes

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `npm: command not found` | Node.js not installed, or the terminal was open during install | Reopen the terminal; otherwise redo Setup Guide Step 3 |
| `npm install` fails with network or permission errors | Corporate proxy or VPN | Turn off the VPN, or ask for a volunteer breakout room |
| Port 3000 already in use | Another dev server is running | Stop it with Ctrl+C, or open the port Next.js suggests |
| `.env.local` shows up in GitHub Desktop's changes | `.gitignore` missing, or file misnamed (e.g. `.env.local.txt` on Windows) | Rename the file; confirm `.gitignore` lists `.env*.local` |
| `/api/health` says the key is not set, but it's in `.env.local` | Dev server started before the file was saved | Stop with Ctrl+C and run `npm run dev` again |
| `/api/health` works locally but not on Vercel | Key not added in Vercel, or added after the deploy | Add it in Vercel → Settings → Environment Variables, then **Redeploy** |
| Vercel build fails | Wrong root directory or framework preset | Root is the repo root; preset is **Next.js** |
| Vercel can't see the repo | GitHub access not granted to Vercel | Vercel → Add GitHub account → allow the repo |
| More than 10 minutes behind | Any of the above | Check out the `cp-0-deployed` branch, then publish and deploy from there |

## License

[MIT](LICENSE)

Traveller counts use visible up/down arrows or direct numeric entry, with a combined maximum of 15. Mobility needs are free text; enter specific needs or None. Foreign and unresolved destinations are rejected against the current India catalogue before any generation call.

## Scenic background
The page uses a locally stored, compressed Taj Mahal photo by Nelson C Simon (CC BY-SA 4.0). A viewport-sized image and dark overlay preserve the landscape and readability on long pages. Source, licence and resizing/cropping notes are in public/background-attribution.txt; a linked credit appears at the bottom of the page.

## Form and results pages
The initial form uses three compact columns and fits a typical laptop viewport (verified at 1366x768 and 1440x900). Narrow screens, zoom, validation messages and expanded help can scroll naturally.

Generate trip opens /itinerary while planning. The summary stays at the top; generated day cards appear below, beside a start-to-finish route timeline. Each day in the timeline links to its card. The sidebar has no internal scrollbar and moves in normal page flow; it appears on the left on desktop and above the itinerary on phones. Back to form returns to the populated form. Browser back/forward preserves the current draft and result without another model call.

Trip state is held only in memory in a provider shared by both routes; trip details are not stored in the URL or browser storage. A full refresh or a direct visit to /itinerary shows a start-trip message. Cancellation, correction links, retries and prior-result preservation remain available. The Taj Mahal background and its credit are shared by both pages.

The compact summary labels the requested Destination separately from the Starting city. A region such as Assam is a planning area, not a separate transfer from a city already within it. The reviewed Assam catalogue currently contains Guwahati; actual planned cities and transfers are shown in the day cards and trip flow.


## Follow-up trip chat
The results page has a static route flow on the left, day cards in the center, and Ask about your trip on the right. On phones, these stack in that order. Only the bounded chat transcript scrolls internally.

Chat uses useChat from @ai-sdk/react 4.0.201 and POST /api/chat with the shared Gemini Flash-Lite model. Questions and replies stream as plain text. Stop keeps an incomplete reply; Retry replaces that reply without duplicating the question. Answers explain the displayed trip and suggest changes in words; use Edit trip above the itinerary to review and apply a requested change. Back to form changes the original trip details. All costs are predicted estimates.

The server accepts text-only history (20 messages, 2,000 characters each, 64 KiB total UTF-8 body), validates the original request and itinerary against local India/season/route data, and uses a 30-second timeout with one provider attempt. Safe errors are returned before or during streaming. These bounds do not replace public-endpoint rate limiting.

Conversation and the draft remain in memory across client navigation. Leaving results stops the stream. Failed generation retains the previous conversation; successful generation starts a new one. Refresh clears them. No chat persistence, tools, bookings, attachments or web search are included.

Run npm test for planner and chat contract/API tests. Production builds must also pass with the Gemini key unset.


## Editing an itinerary
Choose Edit trip above the itinerary. The latest chat question is filled in for review, or enter another change, then choose Apply changes. The editor uses the conversation as context, checks the revised itinerary against the original trip details, supported routes, mobility limit and maximum group budget, and updates the day cards and trip flow together. If a change cannot be checked or needs clarification, the previous itinerary remains. A successful edit starts a fresh chat for the revised trip. The model interprets natural language and may need a clearer request; review its changes. Change the original dates, duration, destinations, group or budget with Back to form. Costs remain predicted estimates.

Trip dates are inclusive: the same start and end date produces a one-day trip. The current maximum remains four days. Seasonal notes use each trip day's calendar month, including across month and year boundaries.


## Forecasts and currency
Each itinerary day can show a forecast for its destination city: the predicted high and maximum precipitation probability, provided by Open-Meteo. Forecasts use India local dates and cover up to 16 days including today. Future and past dates beyond that range, ambiguous locations and service failures show an unavailable message. Forecasts can change; seasonal notes are separate. Open-Meteo free service is subject to its non-commercial terms and rate limits.

Budget currency supports INR, USD, EUR and GBP. Foreign amounts are converted using Frankfurter reference rates, with the quote date displayed. The server rechecks the quote before planning and verifies its dated rate for later edit, chat and weather requests. If rates cannot be checked or have changed, the traveler must retry or review a fresh rate; estimates exclude fees and actual exchange rates may differ. Foreign-currency conversions use integer minor units and round the INR maximum down so the predicted trip total stays within the entered ceiling. The quote is not signed or stored in a database: server revalidation checks that its dated rate matches the provider, but cannot prove which quote a browser originally received.


### Travel-time service

The server-side travel-time tool can query an OSRM deployment using `OSRM_BASE_URL` (an HTTPS base URL configured by the deployer). Choose a deployment whose usage policy permits the application's traffic. If no endpoint is configured or a road lookup fails, the tool uses a matching reviewed directed route when available. Rail and flight use only matching reviewed reference data. Reference entries do not include distance. OSRM results are supplemental driving estimates without live traffic or the reference data's planning buffers; the itinerary's existing reviewed-route checks remain unchanged.


### Google Maps route display

Create a separate Google Maps Embed API key and restrict it in Google Cloud to the Maps Embed API and your approved website referrers, including a localhost referrer for local testing if needed. Enable the API and any required billing configuration. Add the dedicated key as `GOOGLE_MAPS_DEMO_API_KEY` in `.env.local` and in the deployment environment, then restart the server. Do not use the Gemini key. The map key appears in browser network requests by design; restrictions limit where it can be used, but do not make it secret. Rotate it in Google Cloud if restrictions or usage are compromised. Never commit `.env.local`.

Map requests send the displayed locations to Google. Road views are Google's own directions and may differ from the itinerary's reviewed route estimates. Other modes show the destination, not an asserted rail or flight path. A missing key leaves the itinerary usable. Google can report key or billing errors within the embedded frame; the app cannot reliably detect every cross-origin error.
