# @a11yw/tts-proxy

The widget's only backend, and an optional one. It does two jobs:

1. **Cloud voices.** It proxies Read Aloud to Google Cloud TTS or Azure AI Speech, so the browser never sees the provider key. This is for clients who need good Indian-language voices.
2. **Anonymous usage counts.** This is opt-in and off by default. It is a list of `feature=value` counters with no IDs. It seeds the paid admin dashboard.

A site that uses only the browser's built-in speech doesn't need this service.

API contract: [openapi.yaml](openapi.yaml).

## Run

```bash
pnpm --filter @a11yw/tts-proxy build
cp packages/tts-proxy/.env.example packages/tts-proxy/.env   # then edit
node --env-file=packages/tts-proxy/.env packages/tts-proxy/dist/server.mjs
```

There are three ways to deploy it:

- **Node / VPS / NIC data centre:** run `dist/server.mjs` behind your existing reverse proxy, under the same origin as the site, e.g. `location /a11yw-api/ { proxy_pass http://127.0.0.1:8787; }` with `BASE_PATH=/a11yw-api`.
- **Docker:** see [Dockerfile](Dockerfile). It runs as a non-root user with no runtime dependencies.
- **Cloudflare Workers:** set the [wrangler.toml](wrangler.toml) vars, then run `wrangler secret put GOOGLE_TTS_API_KEY` and `wrangler deploy`.

Then point the widget at it:

```html
<script src="/a11yw/a11yw.js" data-tts-endpoint="/a11yw-api/v1/tts" defer></script>
```

The site's CSP needs `connect-src 'self'` (or the proxy origin) and `media-src blob:`.

## Security controls

| Control                                                                                         | Where                     |
| ----------------------------------------------------------------------------------------------- | ------------------------- |
| Keys stay server-side and are sent upstream in headers, never in URLs                           | `providers.ts`            |
| Exact-origin allowlist; the service refuses to start with a real provider and no allowlist      | `config.ts`, `handler.ts` |
| Per-IP rate limit (in memory, 60 s window)                                                      | `lru.ts`                  |
| 8 KB body cap, JSON or text only, text ≤ 500 chars, NFC-normalised, control characters rejected | `handler.ts`              |
| Language validated against the provider's list (no free-form values reach the provider)         | `handler.ts`              |
| SSML escaping for Azure, and the region id is validated (prevents SSML injection and SSRF)      | `providers.ts`            |
| Upstream timeout; upstream errors never echoed to the client                                    | `handler.ts`              |
| Security headers: nosniff, CSP `default-src 'none'`, HSTS, no-referrer                          | `handler.ts`              |
| Constant-time admin token check; `/v1/stats` doesn't exist without a token                      | `handler.ts`              |
| Logs contain method, path, status and duration only: no text, no IP                             | `handler.ts`              |

The rate limiter is per process. With several instances, or on Workers, also set a rate-limiting rule at the load balancer or in Cloudflare.

## Data protection (DPDP Act 2023)

The text sent for synthesis is page content the visitor chose to hear, not personal data. It can still contain personal data, though, for example if a visitor reads a form they've filled in. So:

- Disclose cloud voices in the site's privacy notice. The provider processes the text.
- Choose a provider region in India if the department requires data localisation (Azure `centralindia`; for Google, check the regional endpoint options available to your account).
- The proxy keeps audio in an in-memory cache only, and it is gone on restart.
