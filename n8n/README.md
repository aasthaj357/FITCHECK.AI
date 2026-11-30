# Fitcheck AI — n8n workflow connection

## Current connection

Fitcheck sends outfit requests from its **server only** to the production endpoint:

`POST https://aastha212.app.n8n.cloud/webhook/fitcheck-ai-wardrobe`

The server sends `Content-Type: application/json` and the private header `Aastha`, whose value is loaded from the protected project secret `FITCHECK_WEBHOOK_SECRET`. The secret is stored in the Webdev project's protected environment and is not present in this repository, page source, browser bundle or API response. The webhook URL is built in as requested; an optional server-only `FITCHECK_N8N_WEBHOOK_URL` may override it for a different production endpoint.

The project secret has been configured through the protected secret flow. A live request still requires the n8n Production webhook to be active and its Header Auth credential to use the same header name/value. A configured URL and secret do not by themselves prove that n8n or the model is reachable.

**Latest live probe (2026-10-16):** after the workflow update, exactly one interview request was sent from the Fitcheck server with the demo wardrobe. The endpoint returned **HTTP 502**, request ID `db3b194f-3495-40f9-ab38-5059321a5ed8`. The body was a Cloudflare HTML “502: Bad gateway” page, not JSON; there were no `success`, `outfits`, `error`, `message` or `details` JSON fields. No outfit or item photos appeared. The app now preserves the upstream status/body for its visible error and server log; this UI correction was not retested because no second webhook request is authorized. Do not infer Header Auth validity or AI results from this Cloudflare response. No retry was sent.

## Use the workflow you attached

Your attached `FitcheckAI-WardrobeIntelligence.json` uses the same webhook path and has a Webhook Header Auth credential reference plus an AI model node. In that n8n workflow, verify that:

1. The workflow is **Active** and the node's **Production URL** is exactly the endpoint above (or set the server-only `FITCHECK_N8N_WEBHOOK_URL` override to the actual production URL shown by n8n).
2. The Header Auth credential is configured with header name **`Aastha`** and its value matches the `FITCHECK_WEBHOOK_SECRET` stored in the project. Do not place it in node code, a Set node, a workflow export, a URL query, a screenshot or any frontend file.
3. The AI model node is connected to a working model credential in your n8n instance. Your n8n public API-key/account-management feature is not required to import or execute a workflow. Do not upgrade or provide a public API key for this integration.

The attached export references n8n credential records by ID/name. n8n may ask you to reselect the Header Auth or model credential after import/duplication; choose the credentials in your own n8n workspace. This project does not access your n8n editor or credential store.

## Optional companion export

[`fitcheck-ai-wardrobe-intelligence.json`](./fitcheck-ai-wardrobe-intelligence.json) is a portable, **inactive** companion export with 15 connected nodes and no credential IDs or secrets. You do not need to import it if your attached workflow is already active and follows this contract. If using it instead:

1. In n8n Cloud, choose **Import from File** and select that JSON.
2. Open **Fitcheck Outfit Request**, select **Header Auth**, and configure header name `Aastha` with the same private value held in `FITCHECK_WEBHOOK_SECRET`. Do not activate before setting auth.
3. Open the AI model node and select a working credential already available in your workspace. No n8n public API key is needed.
4. Save and activate the workflow; use its **Production URL**, not the test URL. It should have the path `fitcheck-ai-wardrobe`.
5. Keep the workflow active while testing Fitcheck. A disabled production webhook will not receive website requests.

## Exact request sent by the Fitcheck backend

Only the server reads a user's wardrobe from the database. It creates a fresh `requestId`, validates 1–80 unique item IDs, generates HTTPS item image URLs (including short-lived signed links for private uploads), and sends the following shape. No wardrobe array or webhook credential is sent from browser code.

```json
{
  "requestId": "unique-id",
  "occasion": "office",
  "style": "minimal smart casual",
  "weather": "31°C humid",
  "notes": "optional event and user context",
  "stylePreferences": {
    "preferredColors": ["navy"],
    "modesty": "optional"
  },
  "wardrobeItems": [
    {
      "id": "it_101",
      "name": "White linen shirt",
      "category": "tops",
      "color": "white",
      "description": "optional",
      "imageUrl": "https://…"
    }
  ]
}
```

The exact supported occasions are: `college`, `office`, `interview`, `casual`, `wedding`, `ceremony`, `party`, `birthday`, `date`, `festival`, `vacation`, `formal`, `funeral`, and `other`. Funeral follow-up requests resend the request with `stylePreferences.funeralCustoms` filled in or `stylePreferences.confirmedNoCustoms: true`.

## Exact successful response and photos

The workflow must return HTTP 200 with the same request ID and items whose photos came from the submitted wardrobe—not images invented by the model:

```json
{
  "success": true,
  "requestId": "unique-id",
  "outfits": [
    {
      "title": "Considered office edit",
      "summary": "A concise outfit overview.",
      "stylingReason": "Why these owned pieces work together.",
      "occasionSuitability": "Why it suits the selected event.",
      "colorStory": "How the owned colours relate.",
      "itemIds": ["it_101"],
      "items": [
        {"id": "it_101", "name": "White linen shirt", "category": "tops", "imageUrl": "https://…"}
      ],
      "alternatives": [],
      "missingItems": []
    }
  ]
}
```

Fitcheck independently verifies every returned ID, `name`, category and photo URL against that user's submitted wardrobe, then hydrates the displayed items with their owned database image records. Unknown IDs, substituted images, duplicate items, accessory-only combinations and incomplete looks are rejected. Temporary private-photo links stay in the server-to-n8n exchange and are never returned to browser code.

For a funeral, a valid HTTP 200 may return `outfits: []` and `followUpQuestion`. Fitcheck displays the question and lets the user resubmit with customs or explicit no-customs confirmation.

## Error handling

- **400**: invalid request; `details` lists validation issues. Fitcheck displays those details.
- **403**: Header Auth value/name mismatch. The server shows a neutral service-not-available message and does not disclose the credential.
- **502**: model/upstream step failed. Fitcheck shows “Couldn't create outfits right now, please try again.” and an explicit retry action.
- **Timeout/network/unexpected response**: shows a retryable failure rather than canned or mock recommendations. The backend timeout is 60 seconds.

The app label only reports whether a server credential is configured; it does not claim live availability until an actual request succeeds.

## Importable graph and presentation files

- [`workflow-overview.png`](./workflow-overview.png) — slide-ready graph.
- [`workflow-overview.mmd`](./workflow-overview.mmd) — editable Mermaid source.
- [`workflow-presentation-notes.md`](./workflow-presentation-notes.md) — walkthrough and demo notes.
- [`sample-requests.json`](./sample-requests.json) — 11 offline/live test payload fixtures.
- [`validate-workflow.mjs`](./validate-workflow.mjs) — offline graph, schema, branch, photo and ID validation. Run with `node n8n/validate-workflow.mjs`; this does not invoke your n8n or AI credential.

## Manual steps still owned by the n8n workspace

The website secret and backend request are configured here. The remaining external checks require your n8n workspace: confirm the workflow is active, confirm the `Aastha` Header Auth credential is selected, confirm the model credential works, and perform an office request from Fitcheck. If a response fails, the UI exposes the safe status-specific message and retry; the secret remains server-side.
