# Plan: URL → Builder JSON + Async LLM Refinement (Open‑Lovable)

Owner: assistant (ChatGPT)  
Branch: `feat/url-to-builder-json`  
Date: 2025-09-12  
Scope: Implement `POST /api/convert` + `GET /api/jobs/[id]` to return Builder content JSON for a public URL via headless render → DOM capture → mapping → async LLM refinement, with polling and idempotency.

Hard Constraints
- No Firecrawl (or any external scraping/search API) in this feature.
- Only convert a single, explicit URL per request (no discovery/crawling).

Definition of Done
- [ ] `POST /api/convert` returns `202` with `{ jobId, statusUrl }` in ≤2s for a valid URL.
- [ ] Polling `GET /api/jobs/{jobId}` transitions `pending → done` with `artifacts.builderJson` containing at least one block and known page text (e.g., “Example Domain” for `https://example.com`).
- [ ] Size/timeout limits enforced; errors surfaced with appropriate status codes.
- [ ] One integration test and one smoke E2E pass locally.
- [ ] No network calls to third‑party scraping/search services (Puppeteer page requests only).

Assumptions / Pre‑reqs (noted as done per user message)
- [x] Repo cloned, branch created, deps installed: `puppeteer @builder.io/react @builder.io/sdk @builder.io/html-to-figma`.
- [x] `.env.local` exists with:
  - `CONVERT_NAV_TIMEOUT_MS=10000`
  - `CONVERT_MAX_LAYERS=4000`
  - `CONVERT_MAX_JSON_KB=1500`
  - `USER_AGENT="OpenLovableBot/1.0 (+https://github.com/<you>/open-lovable)"`
  - LLM provider key(s) (e.g., `OPENAI_API_KEY`) present.
- [x] Next App Router in use; path alias `@/` available.

Deliverables (files to add)
- [ ] `app/api/convert/route.ts`
- [ ] `app/api/jobs/[id]/route.ts`
- [ ] `lib/convert/utils.ts`
- [ ] `lib/convert/jobStore.ts`
- [ ] `lib/convert/browser.ts`
- [ ] `lib/convert/mapToBuilder.ts`
- [ ] `lib/convert/converter.ts`
- [ ] `lib/convert/llm.ts`
- [ ] `test/integration/convert.api.test.ts`
- [ ] `test/e2e/convert.smoke.test.ts`

Ordered TODOs (checkboxes to tick as completed)
- [ ] 1) Repo sanity & config check
  - [ ] Confirm `pnpm dev` runs and App Router routes compile.
  - [ ] Verify `tsconfig` path alias `@/*` works for `app`/`lib` imports.
  - [ ] Note existing test runner (Vitest/Jest) or plan lightweight harness if absent.

- [ ] 2) Utilities: env, validation, idempotency
  - [x] Create `lib/convert/utils.ts` with env parsing, URL validation, idempotency key, logging helper.

- [ ] 3) In‑memory job store with idempotency
  - [x] Implement `lib/convert/jobStore.ts` with start/get and background worker.

- [ ] 4) Headless render + DOM capture
  - [x] Implement `lib/convert/browser.ts` (launch, navigate, inject bundle, capture layers, screenshot, cleanup).

- [ ] 5) Layers → Builder JSON mapping
  - [x] Implement `lib/convert/mapToBuilder.ts` producing minimal valid Builder content JSON.

- [ ] 6) Conversion orchestrator + limits
  - [x] Implement `lib/convert/converter.ts` enforcing caps and returning artifacts.

- [ ] 7) Async LLM refinement (safe, optional)
  - [x] Implement `lib/convert/llm.ts` with strict prompt and safe fallback.

- [ ] 8) `POST /api/convert` route
  - [x] Create `app/api/convert/route.ts` returning 202 + `jobId` + `statusUrl`.

- [ ] 9) `GET /api/jobs/[id]` route
  - [x] Create `app/api/jobs/[id]/route.ts` returning job status/artifacts.

- [ ] 10) Integration test (API contract)
  - [x] Add `test/integration/convert.api.test.js` polling until `done` and asserting blocks/text.

- [ ] 11) E2E smoke tests
  - [x] Add `test/e2e/convert.smoke.test.js` covering two additional URLs.

- [ ] 12) Local smoke and usage docs
  - [x] Add README section documenting endpoints, env, and Puppeteer note.

- [ ] 13) Fallbacks / hardening (time‑boxed)
  - [x] Add bundle fallback path; light logs at key stages.

HTTP Contracts (final)
- POST `/api/convert`
  - Body: `{ "url": "https://example.com" }`
  - Headers: `Idempotency-Key` (optional, recommended)
  - 202 body: `{ jobId, statusUrl: "/api/jobs/{jobId}" }` + `Location` header.
  - 400 invalid URL; 413 on prechecked caps; 500 internal.
- GET `/api/jobs/{jobId}`
  - `{ status: 'pending' | 'done' | 'error', artifacts?, error? }`.

Risks & Mitigations
- Puppeteer weight/flakiness → `--no-sandbox`, strict timeouts, small screenshots, retry once on nav.
- html‑to‑figma bundle variance → detect global symbol at runtime; vendor fallback.
- Large/dynamic pages → cap layers/size; abort heavy networks; accept partial fidelity for MVP.
- Robots/TOS → single user‑provided URL only; honest `USER_AGENT`; no auth‑gated pages.
- No Firecrawl fallback → if navigation fails, return a clear job error (document common causes: robots/CSP/heavy SPA).

Next Action (upon approval)
- Begin with steps 2–4 (utils, job store, browser capture), then wire routes (steps 8–9), then tests (10–11).

---

## Phase 2: Productize the MVP

Milestones (targeted, small, shippable slices):
- [ ] Minimal UI: `/convert` page to input URL, kick off `POST /api/convert`, and live‑poll `GET /api/jobs/{id}`. Provide download of JSON.
- [ ] Concurrency + pooling: shared Puppeteer browser with page pool; `CONVERT_MAX_CONCURRENCY` and graceful back‑pressure.
- [ ] Persistence: Redis or SQLite store for jobs, idempotency across restarts, TTL + cleanup worker.
- [ ] Mapping fidelity: images, links, bounding boxes, grouping, richer text styles; responsive hints where obvious.
- [ ] LLM wiring: real provider with strict JSON schema guardrails; screenshot context optional; hard fallback to original JSON.
- [ ] CI: GitHub Actions workflow for `pnpm lint`, `pnpm build`, and integration smoke using `https://example.com`.
- [ ] Telemetry: structured logs per job (durations, layer counts, size), basic metrics dashboard.

Backlog Cleanups (optional)
- [ ] Remove Firecrawl references from README and `.env.example` if no longer used elsewhere.
- [ ] Drop `@mendable/firecrawl-js` from dependencies once unused; consider removing `app/api/scrape-website/route.ts`.
