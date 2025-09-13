# Open Lovable

Chat with AI to build React apps instantly. An example app made by the Lovable team. ❤️

<img src="https://media1.giphy.com/media/v1.Y2lkPTc5MGI3NjExbmZtaHFleGRsMTNlaWNydGdianI4NGQ4dHhyZjB0d2VkcjRyeXBucCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/ZFVLWMa6dVskQX0qu1/giphy.gif" alt="Open Lovable Demo" width="100%"/>

## Setup

1. **Clone & Install**
```bash
git clone https://github.com/mendableai/open-lovable.git
cd open-lovable
pnpm install  # or npm install / yarn install
```

> Node version: Builds are standardized on Node 20. If you use `nvm`:
```bash
nvm use 20   # or install then `nvm use 20`
```

2. **Add `.env.local`**

```env
# =================================================================
# AI PROVIDER (optional) – Choose your LLM
# =================================================================
ANTHROPIC_API_KEY=your_anthropic_api_key  # https://console.anthropic.com
OPENAI_API_KEY=your_openai_api_key        # https://platform.openai.com
GEMINI_API_KEY=your_gemini_api_key        # https://aistudio.google.com/app/apikey
GROQ_API_KEY=your_groq_api_key            # https://console.groq.com

# =================================================================
# SANDBOX PROVIDER - Choose ONE: Vercel (default) or E2B
# =================================================================
SANDBOX_PROVIDER=vercel  # or 'e2b'

# Option 1: Vercel Sandbox (default)
# Choose one authentication method:

# Method A: OIDC Token (recommended for development)
# Run `vercel link` then `vercel env pull` to get VERCEL_OIDC_TOKEN automatically
VERCEL_OIDC_TOKEN=auto_generated_by_vercel_env_pull

# Method B: Personal Access Token (for production or when OIDC unavailable)
# VERCEL_TEAM_ID=team_xxxxxxxxx      # Your Vercel team ID 
# VERCEL_PROJECT_ID=prj_xxxxxxxxx    # Your Vercel project ID
# VERCEL_TOKEN=vercel_xxxxxxxxxxxx   # Personal access token from Vercel dashboard

# Option 2: E2B Sandbox
# E2B_API_KEY=your_e2b_api_key      # https://e2b.dev
```

Conversion knobs (optional):

```env
# Navigation timeout (ms)
CONVERT_NAV_TIMEOUT_MS=10000
# Max captured layers from html-to-figma
CONVERT_MAX_LAYERS=4000
# Max output size in KB for Builder JSON
CONVERT_MAX_JSON_KB=1500
# HTTP user agent for the headless browser
USER_AGENT="OpenLovableBot/1.0 (+https://github.com/mendableai/open-lovable)"
```

3. **Run**
```bash
pnpm dev  # or npm run dev / yarn dev
```

Open [http://localhost:3000](http://localhost:3000)

## Conversion API (URL → Builder JSON)

Two endpoints are available when the dev server is running:

- POST `/api/convert` with body `{ "url": "https://example.com" }` → `202` and `{ jobId, statusUrl }`.
- GET `/api/jobs/{jobId}` → `{ status: 'pending' | 'done' | 'error', artifacts? }`.

Puppeteer note: if Chromium isn’t downloaded on install, run:

```bash
pnpm approve-builds   # select "puppeteer" to allow its postinstall
# or
npx puppeteer browsers install chromium
```

Quick smoke:

```bash
curl -s -X POST http://localhost:3000/api/convert \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com"}'
```

## License

MIT
