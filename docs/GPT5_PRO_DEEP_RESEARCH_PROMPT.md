Title: Open Lovable — Deep Research + Fix Plan (MVP URL → Builder JSON → React/Tailwind)

You are GPT‑5 Pro with repo access. Act as a staff engineer tasked with getting this MVP to reliably: paste a URL → extract full‑page Builder.io content JSON → generate a 1:1 React + Tailwind replica → live preview in the existing green preview UI. Keep it KISS. Deliver a concrete plan and diffs.

Context (must read first)
- AGENTS.md (product goal, MVP scope, pipeline, KISS, acceptance criteria)
- app/page.tsx (home input; now URL‑only; normalizes https://)
- app/generation/page.tsx (live preview workflow, sandbox orchestration, code application)
- app/api/convert/route.ts, app/api/jobs/[id]/route.ts (jobs API)
- lib/convert/{browser.ts,converter.ts,mapToBuilder.ts,jobStore.ts,llm.ts,utils.ts} (headless render, html‑to‑figma injection, Builder JSON mapping, OpenAI codegen to React/Tailwind, job flow)
- app/api/create-ai-sandbox-v2/route.ts, lib/sandbox/{factory.ts,providers/*} (sandbox creation via E2B or Vercel providers)
- app/api/apply-ai-code/route.ts (applies generated files to sandbox)
- config/app.config.ts (AI models, UI toggles; default model should be openai/gpt-5)
- .env.example (SANDBOX_PROVIDER, E2B_API_KEY, optional Vercel creds, OPENAI_API_KEY, CODEGEN_MODEL=gpt-5)

What we want (MVP, parity‑first)
1) Require a full URL in the home input; remove/ignore web search. On submit, start the pipeline.
2) Backend extracts one Builder JSON for the full page using @builder.io/html-to-figma (MIT browser build) injected into a headless browser.
3) Feed that Builder JSON to OpenAI (GPT‑5 preferred) with a strict, minimal prompt to output complete React + Tailwind code (single file is fine for MVP).
4) Apply that code to a running sandbox and show it in the existing live preview UI (green preview). No extra steps.
5) Keep the app KISS: no crawling, no external scraping APIs, in‑memory jobs only.

Known issues to investigate and fix
- Home input still supports “search” and shows “No results found.” It must be URL‑only (we already changed copy and behavior; validate end‑to‑end).
- Generation flow does NOT use /api/convert results yet. Wire convert → jobs → codegen → apply → preview.
- Sandbox creation can fail with “invalid VERCEL_TOKEN” or misconfigured auth. Use /api/create-ai-sandbox-v2 (factory) and prefer SANDBOX_PROVIDER=e2b unless Vercel creds are valid. Improve error messaging.
- Model selection: ensure default UI model is GPT‑5 (openai/gpt-5) and that backend routes handle model strings safely (avoid model.replace on undefined; guard everywhere).
- Builder JSON size caps removed for MVP; confirm no code path still enforces old cap and that we don’t crash on large JSON.
- Ensure html‑to‑figma UMD resolution is stable across environments; provide a clear fallback path if import.meta.resolve fails.
- Make code application path robust: single <file path="src/App.jsx">…</file> should apply cleanly; do not require extra packages.

Deliverables (what you must output)
- A step‑by‑step implementation plan with file‑specific diffs (unified) to:
  a) Trigger /api/convert from the home or generation screen and poll /api/jobs/[id].
  b) Use artifacts.reactTailwindCode when present; otherwise fall back to instructing the AI with builderJson to produce code, then apply via /api/apply-ai-code.
  c) Create/update a minimal UI at /convert or integrate directly in /generation to display builderJson and code and to preview via sandbox. Use the existing green preview UX.
  d) Consolidate sandbox creation on /api/create-ai-sandbox-v2 and clarify SANDBOX_PROVIDER defaults (e2b by default, Vercel only with valid creds). Better error surfaces.
  e) Guard all model usages (model?.startsWith, model?.replace) with safe fallbacks; default to openai/gpt-5.
  f) Ensure OpenAI codegen (lib/convert/llm.ts) accepts CODEGEN_MODEL and enforces “complete code only, no prose.”
- A minimal test plan: one integration call (example.com) that asserts non‑empty builderJson and non‑empty reactTailwindCode; and a smoke path that applies App.jsx to a sandbox and verifies the iframe loads 200 OK.
- Risk list + mitigations (Puppeteer in CI, large DOMs, CORS in iframe previews, sandbox auth failure modes).

Non‑goals
- No crawling or search. No persistence. No third‑party scraping SDKs. No multi‑file codegen for MVP.

Acceptance criteria (repeat back explicitly)
- Paste a valid URL and click once → within ~15–45s (variable by site) the live preview shows a close 1:1 replica; code view contains a complete React + Tailwind App.jsx; artifacts in GET /api/jobs/{id} include builderJson and reactTailwindCode.
- With SANDBOX_PROVIDER=e2b and E2B_API_KEY set, sandbox spins up, applies code, and the iframe loads.
- With Vercel creds set and valid, the vercel provider also works; bad creds produce a clear error message (no stack traces in UI).
- next build passes in CI (Node 20 + pnpm). Local dev can use any Node.

House rules
- Keep it simple. Prefer smallest possible changes to meet MVP. If in doubt, bias toward shipping.
- Provide concrete diffs and explain exactly where to add code.

Start by confirming the current wiring:
1) Does /generation currently call /api/convert? If not, add a small module to fetch and poll jobs, then integrate where we store targetUrl/session flags.
2) Verify /api/create-ai-sandbox-v2 path is used and respects SANDBOX_PROVIDER. Propose a simple UI warning if no provider creds available.
3) Validate lib/convert/browser.ts injects the correct global symbol for @builder.io/html-to-figma in this package version.

Then propose the patch set in ≤10 diff blocks, grouped by feature area. 

