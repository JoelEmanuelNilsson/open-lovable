import { NextRequest, NextResponse } from "next/server";
import { startJobForUrl } from "@/lib/convert/jobStore";
import { idempotencyKeyFrom, validateUrl } from "@/lib/convert/utils";

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json().catch(() => ({}));
    console.log('[convert] POST body url=', url);
    const valid = validateUrl(url);
    if (!valid) {
      return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }
    const idemKey = idempotencyKeyFrom(req.headers.get("Idempotency-Key"), valid);
    const jobId = await startJobForUrl(valid, idemKey);
    const body = { jobId, statusUrl: `/api/jobs/${jobId}` };
    return new NextResponse(JSON.stringify(body), {
      status: 202,
      headers: {
        "Content-Type": "application/json",
        Location: `/api/jobs/${jobId}`,
      },
    });
  } catch (e: any) {
    console.error('[convert] POST /api/convert error', e);
    return NextResponse.json({ error: e?.message || "Failed to start conversion" }, { status: 500 });
  }
}
