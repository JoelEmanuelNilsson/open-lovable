import { NextResponse } from "next/server";
import { getJob } from "@/lib/convert/jobStore";

export async function GET(_req: Request, context: any) {
  const params = (context && context.params && typeof context.params.then === 'function')
    ? await context.params
    : context?.params;
  const jobId = params?.id as string;
  const job = getJob(jobId);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  if (job.status === "pending") return NextResponse.json({ status: "pending" });
  if (job.status === "error") return NextResponse.json({ status: "error", error: job.error });
  return NextResponse.json({ status: "done", artifacts: job.artifacts });
}
