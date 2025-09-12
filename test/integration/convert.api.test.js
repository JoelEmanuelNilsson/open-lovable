// Simple integration test script.
// Requires the dev server running at http://localhost:3000.
// Usage: node test/integration/convert.api.test.js

const BASE = process.env.BASE_URL || "http://localhost:3000";
const URL = process.env.TEST_URL || "https://example.com";

async function main() {
  const postRes = await fetch(`${BASE}/api/convert`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": `itest-${Date.now()}` },
    body: JSON.stringify({ url: URL }),
  });
  if (postRes.status !== 202) {
    const body = await postRes.text();
    throw new Error(`Expected 202 from POST, got ${postRes.status}: ${body}`);
  }
  const { jobId, statusUrl } = await postRes.json();
  if (!jobId || !statusUrl) throw new Error("Missing jobId/statusUrl");

  const deadline = Date.now() + 90_000;
  let last; let tries = 0;
  while (Date.now() < deadline) {
    tries++;
    const r = await fetch(`${BASE}${statusUrl}`);
    const j = await r.json();
    last = j;
    if (j.status === "done") break;
    if (j.status === "error") throw new Error(`Job error: ${j.error}`);
    await new Promise((res) => setTimeout(res, 1000));
  }
  if (!last || last.status !== "done") throw new Error("Timed out waiting for job");
  const json = last.artifacts?.builderJson;
  if (!json) throw new Error("No builderJson in artifacts");
  const text = JSON.stringify(json);
  if (!/Example Domain/i.test(text)) {
    throw new Error("Output JSON did not include 'Example Domain'");
  }
  const blocks = json?.data?.blocks || [];
  if (!Array.isArray(blocks) || blocks.length === 0) throw new Error("No blocks in builder JSON");
  console.log("PASS", { jobId, blocks: blocks.length, tries });
}

main().catch((e) => {
  console.error("FAIL", e);
  process.exit(1);
});
