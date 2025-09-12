// Smoke test across a couple of public URLs.
// Requires the dev server running at http://localhost:3000.
// Usage: node test/e2e/convert.smoke.test.js

const BASE = process.env.BASE_URL || "http://localhost:3000";
const URLS = [
  "https://www.wikipedia.org",
  "https://www.w3.org/",
];

async function runOne(url) {
  const postRes = await fetch(`${BASE}/api/convert`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  if (postRes.status !== 202) {
    const body = await postRes.text();
    throw new Error(`POST ${url} expected 202, got ${postRes.status}: ${body}`);
  }
  const { statusUrl } = await postRes.json();
  const deadline = Date.now() + 120_000;
  let last;
  while (Date.now() < deadline) {
    const r = await fetch(`${BASE}${statusUrl}`);
    const j = await r.json();
    last = j;
    if (j.status === "done") break;
    if (j.status === "error") throw new Error(`Job error: ${j.error}`);
    await new Promise((res) => setTimeout(res, 1500));
  }
  if (!last || last.status !== "done") throw new Error(`Timed out: ${url}`);
  const json = last.artifacts?.builderJson;
  const blocks = json?.data?.blocks || [];
  if (!Array.isArray(blocks) || blocks.length === 0) throw new Error(`No blocks for ${url}`);
  const kb = Math.ceil(Buffer.byteLength(JSON.stringify(json), "utf8") / 1024);
  if (kb > (Number(process.env.CONVERT_MAX_JSON_KB) || 1500)) throw new Error(`JSON too large: ${kb}KB`);
  return { url, blocks: blocks.length, kb };
}

async function main() {
  const out = [];
  for (const url of URLS) {
    // eslint-disable-next-line no-await-in-loop
    out.push(await runOne(url));
  }
  console.log("PASS", out);
}

main().catch((e) => {
  console.error("FAIL", e);
  process.exit(1);
});

