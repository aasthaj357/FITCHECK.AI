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
 
