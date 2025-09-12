import { NextRequest, NextResponse } from "next/server";
import { getJob } from "@/lib/convert/jobStore";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const job = getJob(params.id);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  if (job.status === "pending") return NextResponse.json({ status: "pending" });
  if (job.status === "error") return NextResponse.json({ status: "error", error: job.error });
  return NextResponse.json({ status: "done", artifacts: job.artifacts });
}

