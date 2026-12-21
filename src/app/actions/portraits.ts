"use server";

import { revalidatePath } from "next/cache";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, hasAdminKey } from "@/lib/supabase/admin";
import { memberById, type MemberId } from "@/lib/employees/roster";
import { cleanPortraits, portraitPrompt } from "@/lib/employees/portraits";
import { downloadOutput, failedMessage, getPrediction, IMAGE_MODEL, imageInput, outputUrl, ReplicateError, replicateReady, startPrediction } from "@/lib/ai/replicate";

type Result = { ok: true; url: string | null } | { ok: false; error: string };

// Team portraits are made once by a platform admin and shown to everyone. The photo is made with
// Replicate (REPLICATE_API_TOKEN) and kept in our own storage (needs the server's Supabase key).
async function adminOnly() {
  const ctx = await getContext();
  if (!ctx.profile.is_admin) throw new Error("Not allowed");
  return ctx;
}

async function save(member: MemberId, url: string | null) {
  const supabase = await createClient();
  const { data } = await supabase.from("platform_settings").select("value").eq("key", "portraits").maybeSingle();
  const next: Record<string, string> = { ...cleanPortraits(data?.value) };
  if (url) next[member] = url; else delete next[member];
  const { error } = await supabase.from("platform_settings").upsert({ key: "portraits", value: next, updated_at: new Date().toISOString() });
  if (error) throw new ReplicateError("Couldn't save the portrait setting.");
  revalidatePath("/", "layout");
}

export async function makePortrait(id: string, look: string): Promise<Result> {
  await adminOnly();
  const m = memberById(id);
  if (!m) return { ok: false, error: "Unknown teammate." };
  const text = look.trim().slice(0, 600);
  if (text.length < 10) return { ok: false, error: "Describe how they look in a few more words." };
  if (!replicateReady()) return { ok: false, error: "Add REPLICATE_API_TOKEN in Vercel first." };
  if (!hasAdminKey()) return { ok: false, error: "Add SUPABASE_SERVICE_ROLE_KEY in Vercel first." };
  try {
    let p = await startPrediction(IMAGE_MODEL, imageInput(portraitPrompt(text, m.colors.soft), "square"), true);
    for (let i = 0; i < 20 && (p.status === "starting" || p.status === "processing"); i++) {
      await new Promise((r) => setTimeout(r, 3000));
      p = await getPrediction(p.id);
    }
    if (p.status !== "succeeded") return { ok: false, error: p.status === "failed" || p.status === "canceled" ? failedMessage(p) : "That took too long. Please try again." };
    const out = outputUrl(p);
    if (!out) return { ok: false, error: "The picture service sent back nothing." };
    const file = await downloadOutput(out, "image");
    const admin = createAdminClient();
    const path = `team/portraits/${m.id}-${crypto.randomUUID()}.${file.ext}`;
    const up = await admin.storage.from("site-assets").upload(path, file.bytes, { contentType: file.type, cacheControl: "31536000" });
    if (up.error) return { ok: false, error: "Couldn't keep the photo. Please try again." };
    const url = admin.storage.from("site-assets").getPublicUrl(path).data.publicUrl;
    await save(m.id, url);
    return { ok: true, url };
  } catch (e) {
    return { ok: false, error: e instanceof ReplicateError ? e.message : "Something went wrong. Please try again." };
  }
}

/** Go back to the 3D character for this teammate. */
export async function removePortrait(id: string): Promise<Result> {
  await adminOnly();
  const m = memberById(id);
  if (!m) return { ok: false, error: "Unknown teammate." };
  try { await save(m.id, null); } catch { return { ok: false, error: "Couldn't save the portrait setting." }; }
  return { ok: true, url: null };
}
