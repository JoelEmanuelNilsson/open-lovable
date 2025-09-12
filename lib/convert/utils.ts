import crypto from "node:crypto";

export type ConvertEnv = {
  navTimeoutMs: number;
  maxLayers: number;
  maxJsonKB: number;
  userAgent: string;
};

const DEFAULTS: ConvertEnv = {
  navTimeoutMs: 10_000,
  maxLayers: 4000,
  maxJsonKB: 1500,
  userAgent: "OpenLovableBot/1.0 (+https://github.com/you/open-lovable)",
};

function parseIntFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number.parseInt(String(raw), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function getEnv(): ConvertEnv {
  return {
    navTimeoutMs: parseIntFromEnv("CONVERT_NAV_TIMEOUT_MS", DEFAULTS.navTimeoutMs),
    maxLayers: parseIntFromEnv("CONVERT_MAX_LAYERS", DEFAULTS.maxLayers),
    maxJsonKB: parseIntFromEnv("CONVERT_MAX_JSON_KB", DEFAULTS.maxJsonKB),
    userAgent: process.env.USER_AGENT?.trim() || DEFAULTS.userAgent,
  };
}

/**
 * Validate a user-provided URL. Only allows http/https.
 * Returns a normalized string or null if invalid.
 */
export function validateUrl(input: unknown): string | null {
  if (typeof input !== "string" || input.trim().length === 0) return null;
  try {
    const u = new URL(input);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    // Normalize: strip hash fragment; keep search params.
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

/**
 * Compute a deterministic idempotency key from request header or URL.
 */
export function idempotencyKeyFrom(header: string | null, url: string): string {
  const basis = (header && header.trim().length > 0 ? header.trim() : url).slice(0, 8_192);
  return sha256Hex(`open-lovable:convert:v1:${basis}`);
}

export function sha256Hex(text: string): string {
  return crypto.createHash("sha256").update(text).digest("hex");
}

/**
 * Lightweight logger helpers for convert flow.
 */
export function log(...args: any[]) {
  // eslint-disable-next-line no-console
  console.log("[convert]", ...args);
}

export function logWithJob(jobId?: string) {
  return (...args: any[]) => {
    // eslint-disable-next-line no-console
    if (jobId) console.log("[convert]", `[job:${jobId}]`, ...args);
    else console.log("[convert]", ...args);
  };
}

