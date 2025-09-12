# Repository Guidelines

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
- Never commit secrets; keep `.env.local` local. Required keys: `FIRECRAWL_API_KEY`; optional provider keys as in `README.md`.
- Avoid logging tokens; scrub sensitive fields in API handlers.
- For CI/Vercel, set env vars in project settings; do not rely on developer machines.
