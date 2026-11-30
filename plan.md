# Fitcheck AI — implementation plan

## Product and implementation

Continue the initialized React/Express/tRPC/Drizzle project and preserve its editorial design, email/password login, saved looks, Insights and responsive wardrobe. Keep scrypt password hashes, opaque persisted sessions and HttpOnly `SameSite=None; Secure` Preview cookies. Retain idempotent demo data, with seeded example looks visibly distinguished from real generated looks.

## Staging scope and publication boundary

This is the user's explicitly authorized **separate staging copy** of the uploaded archive in Webdev project `wdp_9c4ce816d6a0e7b581824f5f`; it does not modify the original Fitcheck site. Keep auto-publication disabled, do not invoke public Publish, and provide the staging Preview link for the user's testing. The original project and the new staging project have separate secrets and databases. No live webhook request has been sent from this staging copy. Historical request outcomes below refer to the original site and do not prove staging behavior.

Use one shared eight-category taxonomy in `shared/wardrobe.ts`: `tops`, `bottoms`, `dresses-one-pieces`, `ethnic-wear`, `layers`, `footwear`, `accessories`, `bags`. Correct legacy category records. Each item has its own product-specific title, category, description, colour, style, season and image. Preserve the 19 visually verified generated product photos; use the explicit neutral no-photo asset for the 11 generator failure placeholders rather than misrepresenting them as photos. Keep the category/form/filter/result/insight values consistent. The database, not n8n, owns each signed-in user's item IDs and displayed image URLs.

The user's latest authoritative n8n contract supersedes prior draft schema names. The authenticated React app calls a typed server-side tRPC function only; the server POSTs to `https://aastha212.app.n8n.cloud/webhook/fitcheck-ai-wardrobe` (optional server-only `FITCHECK_N8N_WEBHOOK_URL` override) with `Content-Type: application/json`, header `Aastha: process.env.FITCHECK_WEBHOOK_SECRET`, and a 60-second timeout. Request body: unique `requestId`; exactly 14 supported `occasion` values (`college`, `office`, `interview`, `casual`, `wedding`, `ceremony`, `party`, `birthday`, `date`, `festival`, `vacation`, `formal`, `funeral`, `other`); optional `style`, `weather`, `notes`; `stylePreferences` (`style`, `weather`, `notes`, `location`, `dressCode`, `preferredColors`, `modesty`, and for funeral requests `funeralCustoms` / `confirmedNoCustoms`); and exactly 1–80 unique database wardrobe IDs containing `id`, `name`, canonical category, optional `color`/`description`, and `imageUrl`. Never accept a client-supplied wardrobe as authoritative: load the current signed-in user's full wardrobe server-side. For uploaded items, use a temporary provider-signed HTTPS photo URL in the server-to-server request; convert project image paths to absolute HTTPS URLs using the configured public Preview origin. Neither the secret nor signed image URL is included in frontend requests/source or returned to browser code.

Validate the exact HTTP response envelope (`success`, `requestId`, `outfits`). For recommendations require `title`, `summary`, `stylingReason`, `occasionSuitability`, `colorStory`, owned `itemIds`, `items` with the matching exact owned IDs/name/category/image URL or null, `alternatives`, and `missingItems`. Ignore untrusted remote photo URLs when building the browser response: rehydrate every outfit item from the signed-in user's database; use the neutral placeholder if an image URL is null. Reject mismatched request IDs, malformed items, unknown/duplicate IDs, incorrect occasions, accessory-only or incomplete looks, and repeated core looks. Handle `outfits: []` + `followUpQuestion` as a clarification, not as success. In the funeral follow-up offer both a customs text field and a `No specific customs` button; either resends the request with the relevant `stylePreferences` field. Generate a fresh unique request ID for each outbound call.

Map external HTTP 400 to an invalid-request response that renders the provided `details` messages; map 403 to an actionable but secret-safe Header Auth correction hint (`Aastha` and the protected secret must match), logging only status on the server; map 502 to “Couldn't create outfits right now, please try again.”; and render a friendly retry message for timeout/network failures. Show “Styling your outfits…” while awaiting the server. Status must never imply that a configured URL/secret proves live n8n availability. The user's n8n API key/public account API is not needed; do not ask for it or enable it. The secret was securely configured for all project environments. One real office request from the restarted app verified health/auth/config but received HTTP 403 from the production webhook. The n8n credential still needs a manual header-name/value check; no retry is authorized unless the user asks.

The editable inactive n8n export `n8n/fitcheck-ai-wardrobe-intelligence.json` uses the same endpoint path, header credential name and exact request/response schema. It validates the canonical categories, listed occasions, item IDs and image URL shape, routes funeral-customs questions, calls a real AI node only when credentials are selected in n8n, strictly validates the response IDs and populates response item fields from the submitted wardrobe rather than letting the model invent images. Workflow export remains truthful: no account credentials are embedded. The protected secret is configured for all project environments. One real office request reached production but returned HTTP 403; the active n8n Header Auth credential must be manually checked. Do not repeat the live request unless asked. Do not ask for n8n public API access, an upgrade, or another key.

## Project structure

- `client/src/main.tsx`: React, tRPC and query providers; cookie-bearing requests.
- `client/src/App.tsx`: editorial landing, auth, dashboard, eight-category wardrobe, exact 14-occasion/style/weather/notes form, funeral choices, strict response rendering, retry and configuration state.
- `client/src/index.css`: responsive editorial styling, product images/placeholder, errors, retry, funeral follow-up and reduced motion.
- `client/public/manus-routes.json`: nine current page routes.
- `client/public/images/product-placeholder.svg`: neutral no-photo state only.
- `shared/wardrobe.ts`: canonical wardrobe-category IDs, labels and icons.
- `server/_core/index.ts`, `server/_core/context.ts`, `server/auth.ts`: Express routes and secure authenticated session context.
- `server/routers.ts`: zod input/occasion validation, account, wardrobe, outfit, saved-look and profile APIs.
- `server/wardrobe.ts`: owner-scoped persistence, object-storage image URL signing, backend-only n8n request/response validation, correct HTTP error mapping and output rehydration.
- `server/storage.ts`, `server/_core/storageProxy.ts`: durable uploads, account-checked image proxy, short-lived signed image URLs and untouched platform `/manus-storage/` routing.
 - `server/db.ts`, `server/seed.ts`, `drizzle/`: managed database and canonical idempotent 30-piece demo closet plus clearly marked demo looks.
 - `n8n/`: importable exact-contract workflow JSON, sample requests, offline validator, setup guide and editable/presentation-ready flow diagram/notes.
 - `app.config.ts`: durable public Fitcheck platform mark.

## Styling reliability extension

Add explicit, occasion-specific guidance for all 14 supported occasions and distinct guidance for every style offered by Outfit Studio: Quiet luxury, Minimal, Classic, Romantic, Streetwear, Bohemian, Preppy, Festive, Modest and Eclectic. Make festival, wedding and ceremony guidance concrete while retaining user-provided cultural context. The server derives hard `requiredColors` and `excludedColors` only from explicit color instructions in user-entered style context and passes them inside `stylePreferences`; `preferredColors` remains a softer palette preference. Explicit user color instructions outrank occasion conventions: never assume a funeral outfit must be black. The n8n prompt must honor the occasion/style combination, and the server must independently verify every selected core garment against the user's owned-item color metadata before displaying it. If the authenticated user's wardrobe cannot satisfy a hard color rule, return a clear no-match error instead of showing a contradictory look or inventing garments. Keep the existing authenticated-session ownership check, exact item-ID validation, secret handling and no-retry behavior unchanged.

## Design

**Design Movement:** Contemporary Vogue editorial translated into a calm, practical wardrobe atelier.

**Core Principles:** Editorial restraint; warm, tactile materials; garment-first photography; clear, discreet AI assistance.

**Color Philosophy:** Ivory and oat tones make clothing feel curated rather than catalogued; cocoa and charcoal add structure; muted rose is reserved for a subtle brand accent.

**Layout Paradigm:** An asymmetrical, image-led landing story transitions into a quiet, persistent-sidebar workspace. Use editorial splits, staggered photo rails and roomy garment grids instead of a generic centered dashboard template.

**Signature Elements:** A slim FITCHECK wordmark with a small stitch/star mark; item cards with soft oat image mats and fine metadata; small rose details for occasion and styling notes.

**Interaction Philosophy:** Direct, calm and reversible. Search, filters, saves and edits respond immediately; dangerous removal is confirmed; AI results explain their reasoning and identify unavailable pieces as missing, never owned garments.

**Animation:** Framer Motion transitions and scroll-triggered card reveals use restrained 180–320 ms opacity/vertical motion, subtle image hover and reduced-motion support. Avoid heavy parallax and decorative gradients that compete with clothing imagery.

**Typography System:** Cormorant Garamond for editorial display and titles; DM Sans for UI, body, labels and data. Use expressive but legible hierarchy and generous line spacing.

**Brand Essence:** A personal stylist that makes a real wardrobe work harder; thoughtful, polished, grounded.

**Brand Voice:** Specific, warm and never judgmental. Examples: “A softer way to get dressed.” “Built from the pieces already in your wardrobe.”

**Wordmark & Logo:** A compact all-caps FITCHECK wordmark with a custom stitch/star brand mark and restrained serif editorial titles.

**Signature Brand Color:** Muted rose-clay, used as a restrained accent rather than a surface fill.

## n8n handoff

The export directory includes editable JSON, an accurate node walkthrough, an editable Mermaid graph and a high-resolution diagram. Scenario fixtures cover the exact request contract, unique IDs, photos, funeral clarification, invalid input and outfit diversity. After the user said the n8n workflow fix was live, exactly one live interview request was sent through the backend. It returned HTTP 502 with a Cloudflare HTML “Bad gateway” body, not a JSON response; request ID `db3b194f-3495-40f9-ab38-5059321a5ed8`. No outfits or item photos were rendered. The server log preserves upstream status/body and the client fallback now displays them, but this final UI change was not live-retested. Do not send another request without the user's explicit instruction.
