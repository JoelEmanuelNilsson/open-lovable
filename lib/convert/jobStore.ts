import { randomUUID } from "node:crypto";
import { log, logWithJob } from "@/lib/convert/utils";

export type JobStatus = "pending" | "done" | "error";

export type JobArtifacts = {
  builderJson: any;
  reactTailwindCode?: string; // contents of src/App.jsx
  screenshotPngBase64?: string;
};

export type JobRecord = {
  id: string;
  url: string;
  status: JobStatus;
  createdAt: number;
  updatedAt: number;
  artifacts?: JobArtifacts;
  error?: string;
};

// Persist across dev hot-reloads and route module instances by stashing in globalThis
const g = globalThis as unknown as { __convert_jobs?: Map<string, JobRecord>; __convert_keyToJob?: Map<string, string> };
const jobs = g.__convert_jobs ?? (g.__convert_jobs = new Map<string, JobRecord>());
const keyToJob = g.__convert_keyToJob ?? (g.__convert_keyToJob = new Map<string, string>()); // idempotencyKey -> jobId

export function getJob(id: string): JobRecord | null {
  return jobs.get(id) ?? null;
}

export async function startJobForUrl(url: string, idemKey: string): Promise<string> {
  const existing = keyToJob.get(idemKey);
  if (existing) return existing;

  const id = randomUUID();
  keyToJob.set(idemKey, id);
  const now = Date.now();
  const record: JobRecord = { id, url, status: "pending", createdAt: now, updatedAt: now };
  jobs.set(id, record);

  const jobLog = logWithJob(id);
  // Fire-and-forget background task
  void (async () => {
    try {
      jobLog("start", { url });

      // Lazy-load to avoid build-time coupling while we scaffold.
      const { convertOnce } = await import("@/lib/convert/converter").catch(() => ({
        convertOnce: async () => {
          throw new Error("converter not ready");
        },
      }));

      const { builderJson, screenshotPngBase64 } = await convertOnce(url);

      const { generateReactTailwindFromBuilder } = await import("@/lib/convert/llm").catch(() => ({
        generateReactTailwindFromBuilder: async () => null,
      }));

      const reactTailwindCode = await generateReactTailwindFromBuilder(builderJson, {
        url,
        screenshotPngBase64,
      }).catch((e: any) => {
        jobLog("llm codegen failed; continuing without code", e?.message || e);
        return null;
      });

      const done: JobRecord = {
        ...record,
        status: "done",
        updatedAt: Date.now(),
        artifacts: { builderJson, reactTailwindCode: reactTailwindCode ?? undefined, screenshotPngBase64 },
      };
      jobs.set(id, done);
      jobLog("done");
    } catch (e: any) {
      const errMsg = e?.message || String(e) || "Conversion failed";
      const failed: JobRecord = { ...record, status: "error", updatedAt: Date.now(), error: errMsg };
      jobs.set(id, failed);
      jobLog("error", errMsg);
    }
  })();

  return id;
}
