# Goal

Return Builder content JSON for any public URL, then automatically run an async LLM pass to improve visual parity (style/grouping normalization), exposing results via a polling endpoint. No human preview in this version.

---

# Primary User Flow

- Client sends: `POST /api/convert` with JSON body `{ "url": "https://example.com" }`.
- API responds quickly with 202 Accepted and job info: `{ jobId, statusUrl }`.
- Client polls: `GET /api/jobs/{jobId}` until it returns:
  - `{ status: "done", artifacts: { builderJson, (optional) screenshot } }`.

Example:

```http
POST /api/convert
Content-Type: application/json
Idempotency-Key: <opaque-key>

{ "url": "https://example.com" }
```

```http
HTTP/1.1 202 Accepted
{ "jobId": "abc123", "statusUrl": "/api/jobs/abc123" }
```

```http
GET /api/jobs/abc123

{ "status": "done", "artifacts": { "builderJson": { /* ... */ }, "screenshot": "data:image/png;base64,..." }}
```

---

# Non-goals (Now)

- No human-facing preview route (rendering is internal/dev only).
- No persistent storage; jobs live in memory.
- No site-wide crawling; single URL only.
- No Firecrawl or third‑party scraping/search APIs; headless browser is the sole fetch/render mechanism.

---

# Functional Requirements

- Headless browser capture: launch a headless browser, wait for network idle. Do not use external prefetchers or fallbacks.
- DOM → Figma capture: inject `@builder.io/html-to-figma` browser bundle and call `htmlToFigma('body', …)` in page context.
- Figma → Builder mapping: map layers into Builder JSON.
- Timeouts and limits: enforce navigation timeout, cap max DOM nodes/layers, and cap max output bytes.
- Asynchronous refinement: automatically run an LLM refinement pass after initial JSON is produced (non-blocking of the 202 response; result available via polling).
- Idempotency: on `POST /api/convert`, honor `Idempotency-Key` header to dedupe jobs.
- Logging: log start/end/error per job.

Implementation notes:

- Pin `@builder.io/html-to-figma` and load the browser bundle via `require.resolve('…/dist/browser.js')`. If needed, add a fallback vendor step.
- Consider optional screenshot capture for debugging and parity checks.

---

# Acceptance Criteria

- `POST /api/convert` returns 202 within ~1–2s for valid URLs.
- Polling returns `status: done` and `builderJson` for at least two public URLs (see smoke list).
- `builderJson.data.blocks.length > 0` and includes known page text (e.g., “Example Domain”).
- LLM step preserves schema and never removes/creates content—only style/block tweaks.
- All code compiles and one integration test plus one smoke E2E pass.
- No network calls to Firecrawl or similar services; only requests made by Puppeteer to the target origin and its assets.

---

# Risks & Mitigations (Short)

- Puppeteer/Chromium weight and CI flakiness: run with `--no-sandbox`, cap timeouts, and make screenshot optional.
- html-to-figma bundle availability: pin `@builder.io/html-to-figma`, use `require.resolve('…/dist/browser.js')`, and provide a vendored fallback if needed.
- Large/JS-heavy pages: use ~10s navigation timeout, abort heavy requests, and cap max nodes/layers.
- Robots/TOS: fetch only the single user-provided URL; expose `USER_AGENT` env and deny auth-gated pages. (See limits section.)

---

# Phase 2 Enhancements (Post-MVP)

- Minimal UI: a `/convert` page to trigger conversions, show progress, preview basic Builder output, and allow JSON download.
- Concurrency and pooling: share a single browser instance with a page pool; configurable `CONVERT_MAX_CONCURRENCY`; queue excess jobs.
- Persistence: replace in-memory store with Redis or SQLite; durable idempotency; 24h TTL with periodic cleanup; job listing endpoint (optional).
- Mapping fidelity: support images/links, better bounding boxes, text styles (font family, weight, spacing), simple grouping heuristics.
- LLM refinement: plug a provider (OpenAI/Anthropic) with JSON schema constraints; use downscaled screenshot for context; guaranteed fallback.
- CI pipeline: GitHub Actions running lint, typecheck, build, and a smoke test against `https://example.com` with headless Chromium.

---

# Performance & Reliability

- Target median end-to-end job time ≤ 30s for typical marketing pages; hard cap 90s.
- Navigation timeout default 10s (`CONVERT_NAV_TIMEOUT_MS`), adjustable via env.
- Concurrency default 2; queue additional jobs; avoid OOM by limiting pages and memory.

---

# Security & Compliance

- Accept only `http/https` URLs. No auth headers, cookies, or logged-in sessions.
- Respect site robots and TOS; do not crawl beyond the single URL.
- Do not log secrets; redact query strings if sensitive; expose `USER_AGENT` via env.
