import puppeteer, { Browser, HTTPRequest, Page } from "puppeteer";
import fs from "node:fs";
import path from "node:path";
import { getEnv, log } from "@/lib/convert/utils";

export type CaptureResult = {
  layers: any[];
  screenshotPngBase64?: string;
};

/**
 * Headless-render a URL, inject @builder.io/html-to-figma browser bundle,
 * capture DOM as Figma-like layers, return layers and an optional screenshot.
 */
export async function renderAndCapture(url: string): Promise<CaptureResult> {
  const env = getEnv();
  const launchArgs = [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu",
  ];

  let browser: Browser | null = null;
  let page: Page | null = null;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: launchArgs,
    });

    page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
    if (env.userAgent) {
      await page.setUserAgent(env.userAgent);
    }

    // Light request throttling: abort media/websocket, keep images/css/js for fidelity.
    await page.setRequestInterception(true);
    page.on("request", (req: HTTPRequest) => {
      const rtype = req.resourceType();
      if (rtype === "media" || rtype === "websocket" || rtype === "eventsource") {
        return req.abort();
      }
      // Skip extremely large downloads when size is known (rare at request time).
      return req.continue();
    });

    log("navigating", url);
    const startedAt = Date.now();
    const resp = await page.goto(url, {
      waitUntil: "networkidle2",
      timeout: env.navTimeoutMs,
    });
    if (!resp) throw new Error("No response from navigation");

    // Ensure we have a reasonable DOM ready state.
    await page.waitForFunction(
      () => document.readyState === "complete" || document.readyState === "interactive",
      { timeout: 3000 }
    ).catch(() => void 0);

    // Inject the html-to-figma UMD bundle into the page.
    const bundlePath = await resolveHtmlToFigmaBundle();
    await page.addScriptTag({ path: bundlePath });

    // Verify the global symbol exists.
    const hasSymbol = await page.evaluate(() => {
      const w = globalThis as any;
      return Boolean(w.htmlToFigma || (w.builder && w.builder.htmlToFigma));
    });
    if (!hasSymbol) {
      throw new Error("html-to-figma bundle did not expose htmlToFigma on window");
    }

    // Execute capture in page context.
    const layers = await page.evaluate(() => {
      const w = globalThis as any;
      const candidates = [
        w.htmlToFigma,
        w.htmlToFigma?.default,
        w.builder?.htmlToFigma,
        w.builder?.htmlToFigma?.default,
        w.htmlToFigma?.htmlToFigma,
      ];
      for (const c of candidates) {
        if (typeof c === "function") {
          return c("body");
        }
      }
      const types = {
        typeof_htmlToFigma: typeof w.htmlToFigma,
        keys_htmlToFigma: w.htmlToFigma && Object.keys(w.htmlToFigma),
        typeof_builder: typeof w.builder,
        typeof_builder_htmlToFigma: typeof w.builder?.htmlToFigma,
      };
      throw new Error("htmlToFigma not found in page context: " + JSON.stringify(types));
    });

    // Optional small screenshot for dev/LLM hints.
    let screenshotPngBase64: string | undefined;
    try {
      const buf = (await page.screenshot({ type: "png", fullPage: false })) as Buffer;
      screenshotPngBase64 = `data:image/png;base64,${buf.toString("base64")}`;
    } catch {
      // Ignore screenshot errors
    }

    log("captured", { ms: Date.now() - startedAt, layers: Array.isArray(layers) ? layers.length : -1 });
    if (!Array.isArray(layers)) {
      throw new Error("htmlToFigma returned non-array result");
    }

    return { layers, screenshotPngBase64 };
  } finally {
    try { await page?.close(); } catch {}
    try { await browser?.close(); } catch {}
  }
}

async function resolveHtmlToFigmaBundle(): Promise<string> {
  // Try import.meta.resolve to get a file URL for the export.
  try {
    // @ts-ignore - import.meta.resolve available in Node 20+
    if (typeof import.meta.resolve === "function") {
      // Prefer the export alias if supported by the package.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const url1: string = (import.meta as any).resolve("@builder.io/html-to-figma/browser");
      const { fileURLToPath } = await import("node:url");
      const p1 = fileURLToPath(url1);
      if (fs.existsSync(p1)) return p1;
    }
  } catch {
    // ignore and try other strategies
  }

  // Fallback using createRequire in ESM to resolve package paths
  try {
    const { createRequire } = await import("node:module");
    const req = createRequire(import.meta.url);
    const candidates = [
      "@builder.io/html-to-figma/dist/browser.js",
      "@builder.io/html-to-figma/browser",
      "@builder.io/html-to-figma/dist/browser.umd.js",
    ];
    for (const c of candidates) {
      try {
        const p = req.resolve(c);
        if (p && fs.existsSync(p)) return p;
      } catch {
        // continue
      }
    }
  } catch {
    // continue
  }

  // Fallback to Node's require.resolve if available (CommonJS contexts)
  const candidates = [
    "@builder.io/html-to-figma/dist/browser.js",
    "@builder.io/html-to-figma/dist/browser.umd.js",
  ];
  for (const c of candidates) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const r = (require as any)?.resolve?.(c);
      if (r && fs.existsSync(r)) return r;
    } catch {
      // continue
    }
  }

  // Last resort: vendored copy under public
  const cwd = process.cwd();
  const vendored = path.join(cwd, "public", "vendor", "html-to-figma.browser.js");
  if (fs.existsSync(vendored)) return vendored;
  // Try direct node_modules path (dev/server-only usage)
  const direct = path.join(cwd, "node_modules", "@builder.io", "html-to-figma", "dist", "browser.js");
  if (fs.existsSync(direct)) return direct;
  // As a last debug hint, log what we checked
  // eslint-disable-next-line no-console
  console.error("[convert] resolveHtmlToFigmaBundle failed", { cwd, vendored, direct, vendoredExists: fs.existsSync(vendored), directExists: fs.existsSync(direct) });
  throw new Error("Unable to resolve @builder.io/html-to-figma browser bundle");
}
