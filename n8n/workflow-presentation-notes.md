# Fitcheck n8n connection — presentation notes

## One-line explanation

> Fitcheck's server sends the signed-in user's actual wardrobe and item photos to a protected n8n webhook; the AI proposes complete looks, n8n attaches photos only from submitted items, and Fitcheck verifies everything against the user's database before showing it.

## 60–90 second walkthrough

1. **Start with trust and the source of truth.** Fitcheck reads one signed-in user's database wardrobe. Its server creates the `requestId` and sends the item metadata and available HTTPS photo URLs directly to n8n. The browser never sees the webhook credential or private temporary image URLs.
2. **Trace the contract.** The `POST /webhook/fitcheck-ai-wardrobe` uses Header Auth. Fitcheck sends header name `Aastha`; its value comes from the protected server environment variable `FITCHECK_WEBHOOK_SECRET`. It supports the 14 listed occasions and checks 1–80 unique item IDs.
3. **Show the agent.** The n8n model receives wardrobe descriptions and preferences. It returns candidate IDs and style explanations, not self-invented product photos. The response node joins selected IDs back to the photo URL in that request's exact wardrobe records.
4. **Highlight the guardrails.** The workflow validates input IDs/categories, complete looks and duplicates; Fitcheck then matches each returned ID, name, category and image URL against the same user's wardrobe and uses its own stored display image. A substituted or unknown item fails closed.
5. **Show the side paths.** Bad input returns HTTP 400 with details. A funeral request without customs returns HTTP 200 with `outfits: []` and a follow-up question. AI failure returns HTTP 502 and Fitcheck offers retry.

## Verified integration state — 2026-10-16

Fitcheck health, demo authentication and server-side secret-configured status succeeded. After the user's workflow update, exactly one interview request was sent through the backend to the supplied production webhook. It returned **HTTP 502** with a Cloudflare HTML “Bad gateway” page, not JSON (request ID `db3b194f-3495-40f9-ab38-5059321a5ed8`). No AI result, outfit items or photos were returned. Upstream status/body preservation was improved afterward in the UI, but no second request was sent to verify it. **Do not claim a successful live connection.**

No additional live n8n call was made after this 502; only try again if the user explicitly requests it. This Cloudflare response does not establish whether the workflow/model completed. No n8n public API key, upgrade or extra API key is needed.

## Files

- Importable companion export: [`fitcheck-ai-wardrobe-intelligence.json`](./fitcheck-ai-wardrobe-intelligence.json)
- Diagram source: [`workflow-overview.mmd`](./workflow-overview.mmd)
- Slide-ready diagram: [`workflow-overview.png`](./workflow-overview.png)
- Contract/setup guide: [`README.md`](./README.md)
- Offline checks: [`validate-workflow.mjs`](./validate-workflow.mjs)
