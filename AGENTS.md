# Repository Guidelines

## Simplicity (KISS)
- Keep features minimal and focused; avoid over‑engineering.
- Prefer defaults over custom config; only add config when necessary.
- Minimize dependencies; do not add libraries for trivial tasks.
- Keep build flow simple: pnpm + Next.js; avoid extra tooling.
- CI builds target Node 20; don’t enforce auto‑switch locally (.nvmrc removed).
- Scope discipline: single‑URL convert API, in‑memory jobs, no external scraping APIs.
- If in doubt, choose the simplest workable solution and document it.

## Product Goal (Why)
- Paste a public URL → extract Builder.io content JSON (page or component) → feed that Builder JSON to an LLM that generates a 1:1 replica in React + Tailwind CSS.
- Builder JSON is the canonical intermediate because LLMs produce the most faithful UI replicas when given Builder JSON as input and asked to code React/Tailwind.
- Priority is parity‑first (1:1 look) for the generated React/Tailwind, while preserving semantics and accessibility.

## MVP Scope (Keep It Simple)
- Single action: user pastes a URL and clicks a button.
- The backend fetches and renders the page headlessly, extracts a single Builder JSON for the full page.
- We return two artifacts via jobs API: `builderJson` and `reactTailwindCode` (string). Screenshot is optional and purely diagnostic.
- No multi‑page crawl, no persistence, no extra UX beyond a minimal input+results page.
- One LLM call with a short, strict prompt; React + Tailwind only; no extra libraries.

## Conversion + Codegen Pipeline (KISS)
- Render: Headless browser (Puppeteer) navigates to the URL; wait for network idle; ensure fonts/styles are loaded. Optional full‑page screenshot.
- Capture: Inject `@builder.io/html-to-figma` (MIT), capture DOM layers the same way the official extension does.
- Map: Convert captured layers to Builder JSON (blocks for text, images, links, frames, spacing, colors) with deterministic limits.
- Codegen (LLM): Provide the Builder JSON to the LLM with a strict prompt to produce a 1:1 replica as React + Tailwind CSS code. Screenshot is optional context for visual parity.
- Output: Async job exposes artifacts: `builderJson` and generated React/Tailwind code (and optional screenshot) via `/api/jobs/[id]`.

## LLM Codegen Rules (React + Tailwind)
- Output: complete React + Tailwind files only; no prose, no placeholders, no ellipses.
- Parity-first: match typography, spacing, colors, alignment; use Tailwind classes; may use absolute positioning where needed.
- Preserve semantics and accessibility: keep text, links, `href`, `alt`, and structure; do not invent content.
- No third‑party UI libraries; React + Tailwind only.
- Keep code minimal and readable; avoid unnecessary wrappers; respect size caps.
- If screenshot is provided, use it to correct sizes/colors/spacing; otherwise rely on DOM/computed styles from the Builder JSON.

### Minimal Prompt Skeleton (MVP)
- System: “You generate 1:1 visual replicas in React + Tailwind. Return only complete code, no prose.”
- User: “Here is `builderJson` for a full page. Create a one‑to‑one replica in React + Tailwind. Do not change content or links. Use classes, absolute positioning if required, and match typography, spacing, and colors.”

- ## Environment & Flags
- Conversion:
  - `CONVERT_NAV_TIMEOUT_MS` – navigation timeout (ms).
  - `CONVERT_MAX_LAYERS` – cap on captured layers.
  - `CONVERT_MAX_JSON_KB` – cap on output JSON size.
  - `USER_AGENT` – HTTP user agent for headless browser.
- Codegen:
  - Optional LLM keys (pick one): `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`.
  - Codegen route uses strict prompts and returns complete files; gate the step if no key is present.

## Build & CI Norms
- Package manager: pnpm (documented; no strict guard unless requested).
- CI: Node 20 LTS for standard webpack, fully minified `next build`.
- Local dev: any Node works; for release‑equivalent builds, use Node 20.
- Prefer defaults; avoid custom webpack overrides unless necessary.

## Expert Guidance (GPT‑5 Pro)
- For complex or ambiguous tasks, consult GPT‑5 Pro (in ChatGPT) with repo access.
- Use docs/GPT5_PRO_DEEP_RESEARCH_PROMPT.md for a ready-to-paste deep research brief.
- Template prompt you can paste into GPT‑5 Pro:

  "You are assisting on Open Lovable (this GitHub repo). Read these files: 
  - AGENTS.md (product goal, pipeline, KISS)
  - app/api/convert/route.ts, app/api/jobs/[id]/route.ts (jobs API)
  - lib/convert/{browser.ts,converter.ts,mapToBuilder.ts,jobStore.ts,llm.ts,utils.ts} (URL→Builder JSON→LLM codegen)
  - app/api/create-ai-sandbox/route.ts and app/api/apply-ai-code/route.ts (live preview pipeline)

  Goal: given a URL, extract Builder JSON and generate a 1:1 React + Tailwind replica. 
  Primary steps to critique/improve:
  1) Reliability of Puppeteer navigation and html-to-figma injection
  2) Mapping quality in mapToBuilder.ts for parity
  3) LLM prompt for React + Tailwind codegen (lib/convert/llm.ts)
  4) Jobs artifact shape and how the UI should apply code to the sandbox
  5) Minimal test coverage and CI on Node 20 with pnpm

  Provide concrete, file-specific recommendations with diffs or code snippets, KISS-first."

## Do / Don’t
- Do: Single explicit URL only; headless render; no crawling/search.
- Do: Keep jobs in memory; return clear errors/timeouts.
- Do: Generate React + Tailwind code from Builder JSON with strict, reproducible prompts.
- Don’t: Add Firecrawl or third‑party scraping/search SDKs.
- Don’t: Introduce persistence or additional infra unless explicitly requested.

## Acceptance Criteria (Feature PRs)
- POST `/api/convert` returns `202 { jobId, statusUrl }` quickly for valid URLs.
- GET `/api/jobs/[id]` returns `{ status: 'done', artifacts: { builderJson, reactTailwindCode, screenshot? } }`.
- Builder JSON is valid, deterministic under caps, and reflects visible page text.
- Generated React + Tailwind code compiles and visually matches the source page closely (1:1 parity as the target).
- `pnpm build` passes in CI (Node 20); integration and e2e smokes pass locally.

## Project Structure & Module Organization
- App Router lives in `app/`. API routes are under `app/api/*` (notably `app/api/convert/route.ts` and `app/api/jobs/[id]/route.ts`).
- Conversion logic is in `lib/convert/` (`browser.ts`, `converter.ts`, `mapToBuilder.ts`, `jobStore.ts`, `utils.ts`, `llm.ts`).
- UI and shared code: `components/`, `hooks/`, `utils/`, `types/`, `styles/`, and static assets in `public/`.
- Tests: `test/integration` and `test/e2e` (Node scripts). Docs: `README.md`, `PRD.md`, `plan.md`.

## Build, Test, and Development Commands
- `pnpm dev` (or `npm run dev`): Start Next.js dev server on `http://localhost:3000`.
- `pnpm build` / `pnpm start`: Production build and serve.
- `pnpm lint`: ESLint with Next.js config.
- `pnpm test:integration`: Runs `test/integration/convert.api.test.js`.
- `pnpm test:e2e`: Runs `test/e2e/convert.smoke.test.js`.
- Puppeteer note (headless Chromium): `pnpm approve-builds` or `npx puppeteer browsers install chromium` if needed.

## Coding Style & Naming Conventions
- TypeScript + ES Modules. Indent with 2 spaces; trailing commas OK; single quotes or consistent existing style.
- Components/React files use PascalCase (`HeroInput.tsx`); utilities are camelCase (`jobStore.ts`).
- Next.js routes use lowercase folders with `route.ts`.
- Prefer named exports; colocate small helpers near usage in `lib/*`.
- Lint rules extend `next/core-web-vitals`; run `pnpm lint` before PRs.

## Testing Guidelines
- Tests are executable Node scripts (no Jest). Start the dev server first.
- Example: `BASE_URL=http://localhost:3000 node test/integration/convert.api.test.js`.
- Add new API tests under `test/integration`; cross‑site or longer flows under `test/e2e`.
- Keep tests deterministic; gate network with env flags when possible.

## Commit & Pull Request Guidelines
- Use concise, imperative commits (e.g., `fix: handle empty layer list`, `feat: add /api/jobs polling`).
- PRs should include: summary, linked issue, screenshots for UI, and curl examples for API changes.
- Before opening: run `pnpm lint`, `pnpm build`, and integration/e2e tests.

## Security & Configuration Tips
- Never commit secrets; keep `.env.local` local. Optional LLM keys (e.g., `OPENAI_API_KEY`) may be used for refinement.
- Conversion limits via env: `CONVERT_NAV_TIMEOUT_MS`, `CONVERT_MAX_LAYERS`, `CONVERT_MAX_JSON_KB`, `USER_AGENT`.
- Avoid logging tokens; scrub sensitive fields in API handlers.
- For CI/Vercel, set env vars in project settings; do not rely on developer machines.
