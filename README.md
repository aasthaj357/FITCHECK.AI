# Fitcheck AI
 
**Your wardrobe, reimagined.**
An AI wardrobe-intelligence app that builds outfits from the clothes you already own.
 
---
 
## Overview
 
Fitcheck AI is a digital wardrobe and personal-stylist app. You catalogue your clothes, pick an occasion, and the app asks an AI workflow (built in [n8n](https://n8n.io)) to assemble complete looks **using only items you actually own**. Anything you don't own is surfaced as a suggestion ("Could complete this look"), never presented as part of your closet.
 
The UI follows a calm, editorial design language: ivory and oat tones, cocoa and charcoal structure, a muted rose accent, Cormorant Garamond for display type and DM Sans for the interface.
 
## Features
 
- **Digital wardrobe**: add, edit and delete items with photo upload; search and filter across eight shared categories.
- **Outfit Studio**: generate looks for 14 occasions with style, weather, notes, preferred colours and modesty preferences.
- **Strict, trustworthy results**: every AI response is validated on the server. Item IDs must belong to the signed-in user, repeated or incomplete looks are rejected, and item photos are always re-loaded from your own database rather than trusted from the AI.
- **Colour rules**: explicit colour instructions (e.g. "no black") become hard `requiredColors` / `excludedColors` constraints that the server verifies independently.
- **Funeral-aware flow**: for funerals the AI can ask about customs; you can answer or tap **No specific customs**.
- **Saved looks**: keep generated favourites; seeded examples are clearly labelled as demo looks.
- **Style insights**: most-used items, underused pieces and outfit possibilities.
- **Auth and profile**: email/password accounts with scrypt hashing and persistent sessions.
- **Demo account**: idempotently seeded 30-piece closet.
- **Responsive and accessible**: Framer Motion transitions with reduced-motion support.
### Wardrobe categories
 
| ID | Label | Examples |
| --- | --- | --- |
| `tops` | Tops | T-shirts, shirts, blouses, kurtas, sweaters |
| `bottoms` | Bottoms | Jeans, trousers, skirts, shorts, leggings |
| `dresses-one-pieces` | Dresses & one-pieces | Dresses, gowns, jumpsuits |
| `ethnic-wear` | Ethnic wear | Sarees, lehengas, salwar suits, anarkalis, dupattas |
| `layers` | Layers | Jackets, blazers, coats, cardigans |
| `footwear` | Footwear | Sneakers, heels, flats, boots, sandals |
| `accessories` | Accessories | Jewellery, watches, belts, scarves, sunglasses |
| `bags` | Bags | Handbags, totes, backpacks, clutches |
 
### Supported occasions
 
`college` · `office` · `interview` · `casual` · `wedding` · `ceremony` · `party` · `birthday` · `date` · `festival` · `vacation` · `formal` · `funeral` · `other`
 
### Styles in Outfit Studio
 
Quiet luxury · Minimal · Classic · Romantic · Streetwear · Bohemian · Preppy · Festive · Modest · Eclectic
 
## Tech stack
 
| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 7, Tailwind CSS 4, Radix UI / shadcn-ui, Framer Motion, wouter, Recharts |
| API | Express 4 + tRPC 11 (end-to-end typed), Zod 4, superjson |
| Database | MySQL via Drizzle ORM + drizzle-kit migrations |
| Auth | scrypt password hashes, opaque persisted sessions, HttpOnly cookies |
| Storage | S3-compatible object storage with account-checked image proxy and short-lived signed URLs |
| AI | n8n webhook workflow (called server-side only) |
| Tooling | pnpm 10, TypeScript 5.9, Vitest, Prettier, Docker |
 
## Architecture
 
```
Browser (React)
   │  tRPC (cookie session)
   ▼
Express + tRPC server ──► MySQL (users, sessions, wardrobe_items, saved_looks)
   │
   │  POST + `Aastha` header secret (server-only)
   ▼
n8n webhook  ──►  AI model  ──►  validated outfit JSON
```
 
Key rules:
 
1. The browser **never** supplies the wardrobe. The server loads the signed-in user's items (1–80, unique IDs) itself.
2. The webhook URL secret and signed image URLs **never** reach the browser.
3. AI output is untrusted: IDs, categories, images and colours are re-checked against the database before display.
## Project structure
 
```
.
├── client/                 # React app
│   ├── public/             # favicon, images, manus-routes.json (page manifest)
│   └── src/
│       ├── App.tsx         # landing, auth, dashboard, wardrobe, Outfit Studio, saved, insights, profile
│       ├── index.css       # editorial styling
│       ├── main.tsx        # tRPC + React Query providers
│       └── components/ui/  # shadcn/ui primitives
├── server/
│   ├── routers.ts          # tRPC routers: auth, wardrobe, looks, profile
│   ├── wardrobe.ts         # persistence, n8n request/response validation, error mapping
│   ├── auth.ts             # password hashing and sessions
│   ├── storage.ts          # object storage helpers
│   ├── seed.ts             # idempotent demo data
│   └── _core/              # server bootstrap, env, context, OAuth, LLM and storage helpers
├── shared/                 # types shared by client and server
│   ├── wardrobe.ts         # canonical category taxonomy
│   ├── styling.ts          # occasions and style guidance
│   └── types.ts
├── drizzle/                # schema and SQL migrations
├── n8n/                    # importable workflow, sample requests, validator, diagrams
├── plan.md                 # implementation plan
└── TODO.md                 # delivery tracker
```
 
## Getting started
 
### Prerequisites
 
- Node.js 22+
- [pnpm](https://pnpm.io) 10.18 (`corepack enable && corepack prepare pnpm@10.18.0 --activate`)
- A MySQL database
- An n8n instance (n8n Cloud or self-hosted) for outfit generation
### Install
 
```bash
pnpm install
```
 
### Configure environment
 
Create a `.env` file in the project root:
 
```bash
# Database
DATABASE_URL=mysql://user:password@localhost:3306/fitcheck
 
# Outfit generation (server-only)
FITCHECK_WEBHOOK_SECRET=your-shared-secret      # sent in the `Aastha` header
FITCHECK_N8N_WEBHOOK_URL=                       # optional override of the default webhook URL
FITCHECK_PUBLIC_BASE_URL=http://localhost:3000  # used to build absolute image URLs
 
# Platform / session (provided by the Manus Webdev environment)
MANUS_JWT_SECRET=change-me
MANUS_PROJECT_ID=
MANUS_OAUTH_API_URL=
MANUS_API_URL=
MANUS_API_KEY=
OWNER_OPEN_ID=
 
# Optional
PORT=3000
```
 
> Image upload and storage rely on `MANUS_API_URL` / `MANUS_API_KEY`. Without them, uploads will fail, but the seeded demo closet and the rest of the app still run.
 
### Set up the database
 
```bash
pnpm db:migrate   # apply the checked-in migrations
```
 
### Run
 
```bash
pnpm dev          # development server on http://localhost:3000 (honors PORT)
```
 
### Demo account
 
The seed creates a ready-to-use account:
 
| Email | Password |
| --- | --- |
| `demo@fitcheck.ai` | `FitcheckDemo123!` |
 
Seeded looks are labelled as demo content and are not AI recommendations.
 
## Scripts
 
| Command | Description |
| --- | --- |
| `pnpm dev` | Start the dev server with hot reload |
| `pnpm build` | Build the client (Vite) and bundle the server (esbuild) into `dist/` |
| `pnpm start` | Run the production build (`dist/index.js`) |
| `pnpm check` | Type-check with `tsc --noEmit` |
| `pnpm test` | Run unit tests with Vitest |
| `pnpm format` | Format the codebase with Prettier |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:push` | Generate and apply new schema changes |
| `pnpm dev:static` / `pnpm build:static` | Frontend-only dev server / build |
 
## Docker
 
```bash
docker build -t fitcheck .
docker run -p 3000:3000 --env-file .env fitcheck
```
 
The image uses Node 22, installs with a frozen lockfile, runs `pnpm build`, and serves on port 3000.
 
## n8n workflow
 
Outfit generation is delegated to an n8n webhook. The `n8n/` folder contains everything needed to run your own:
 
| File | Purpose |
| --- | --- |
| `fitcheck-ai-wardrobe-intelligence.json` | Importable, inactive 15-node workflow (no credentials embedded) |
| `README.md` | Setup guide and the exact request/response contract |
| `sample-requests.json` | Scenario fixtures (funeral, unique IDs, invalid input, diversity) |
| `validate-workflow.mjs` | Offline validator for the workflow export |
| `workflow-overview.mmd` | Editable Mermaid graph of the workflow |
| `workflow-presentation-notes.md` | Node-by-node walkthrough |
 
### Setup
 
1. In n8n, **Import from File** and choose `n8n/fitcheck-ai-wardrobe-intelligence.json`.
2. On the **Fitcheck Outfit Request** node, create a **Header Auth** credential with header name `Aastha` and the same value as `FITCHECK_WEBHOOK_SECRET`.
3. On the AI model node, select a model credential from your workspace.
4. Save and **activate** the workflow, then copy its **Production URL** (path `fitcheck-ai-wardrobe`). Set it as `FITCHECK_N8N_WEBHOOK_URL` if it differs from the default.
Validate the export offline:
 
```bash
node n8n/validate-workflow.mjs
```
 
### Request contract (summary)
 
The server `POST`s JSON with a 60-second timeout:
 
```jsonc
{
  "requestId": "unique-id",
  "occasion": "office",                 // one of the 14 supported occasions
  "style": "minimal smart casual",
  "weather": "31°C humid",
  "notes": "optional context",
  "stylePreferences": {
    "preferredColors": ["navy"],
    "requiredColors": [],               // hard rules derived from explicit user instructions
    "excludedColors": [],
    "modesty": "optional"
  },
  "wardrobeItems": [
    { "id": "it_101", "name": "White linen shirt", "category": "tops",
      "color": "white", "description": "optional", "imageUrl": "https://…" }
  ]
}
```
 
A successful response is `{ success: true, requestId, outfits: [...] }`, where each outfit has `title`, `summary`, `stylingReason`, `occasionSuitability`, `colorStory`, `itemIds`, `items`, `alternatives` and `missingItems`. See [`n8n/README.md`](./n8n/README.md) for the full schema.
 
### Error handling
 
| Upstream status | App behaviour |
| --- | --- |
| `400` | Shows the provided `details` messages |
| `403` | Shows a secret-safe hint to check the Header Auth name (`Aastha`) and value |
| `502` | "Couldn't create outfits right now, please try again." |
| Timeout / network | Friendly retry message |
 
Retries are always manual; the app never retries automatically.
 
## Routes
 
`/` · `/login` · `/signup` · `/dashboard` · `/wardrobe` · `/generate` · `/saved` · `/insights` · `/profile`
 
Keep `client/public/manus-routes.json` in sync when adding pages.
 
## Security notes
 
- Passwords are hashed with scrypt; sessions are opaque and persisted server-side.
- Session cookies are `HttpOnly`, `SameSite=None; Secure`.
- Uploaded images are validated for type, size and bytes, and served through an ownership-checked proxy.
- The webhook secret and signed image URLs are server-only and are never logged or returned to the browser.
## Known status
 
This repository is a staging copy, and some items in [`TODO.md`](./TODO.md) are still open:
 
- Full occasion × style reliability (hard colour constraints) is partly implemented, and the workflow export still needs to be updated to match.
- Cross-category add/edit/delete tests and full/mixed/ethnic-only/separates-only closet testing.
- A live end-to-end outfit generation has not been verified. An earlier probe against the original n8n endpoint returned HTTP 502 (Cloudflare "Bad gateway"). Check that your workflow is active and its Header Auth credential matches before testing.
- 11 of the 30 demo items use a neutral no-photo placeholder because their generated product photos failed.
## Contributing
 
1. Fork the repo and create a feature branch.
2. Run `pnpm check && pnpm test` before opening a pull request.
3. Format with `pnpm format`.
## License
 
MIT, as declared in `package.json`. Add a `LICENSE` file to the repo root to make this explicit.
 
---
 
*A softer way to get dressed.*
 
