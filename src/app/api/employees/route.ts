import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canEdit, getContext } from "@/lib/data";
import { sameOrigin } from "@/lib/http/origin";
import { runEmployeeJob, type JobInput } from "@/lib/employees/run";

export const maxDuration = 120;

/** Runs one job for one of the AI employees. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return NextResponse.json({ error: "You have view-only access." }, { status: 403 });
  let body: JobInput;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const out = await runEmployeeJob(await createClient(), ctx, body ?? { employee: "" }, new URL(req.url).origin);
  if (!out.ok) return NextResponse.json({ error: out.error }, { status: out.status });
  return NextResponse.json({ result: out.result, live: out.live, fallback: out.fallback, workId: out.workId });
}
