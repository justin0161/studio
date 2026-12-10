"use server";

// Things the AI employees do for you once you've said yes: Ollie's search titles go into the website's draft
// (saved as a version you can restore), and Rex's replies are posted through the Reviews app's own action.
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { normalizeDoc } from "@/lib/site/schema";
import { cleanText } from "@/lib/employees/roster";
import { saveDraft, type ActionResult } from "./sites";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function applySeoChanges(siteId: string, changes: { pageId: string; title: string; description: string }[]): Promise<ActionResult<{ applied: number }>> {
  if (!UUID.test(siteId) || !Array.isArray(changes)) return { ok: false, error: "Website not found." };
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("draft").eq("id", siteId).maybeSingle();
  if (!site) return { ok: false, error: "Website not found." };
  const doc = normalizeDoc(site.draft);
  let applied = 0;
  for (const c of changes.slice(0, 50)) {
    const page = doc.pages.find((p) => p.id === String(c?.pageId ?? ""));
    const title = cleanText(c?.title, 70), description = cleanText(c?.description, 170);
    if (!page || !title || !description) continue;
    page.seo = { title, description };
    // The home page's details are also the website's own.
    if (page === doc.pages[0]) doc.seo = { title, description };
    applied++;
  }
  if (!applied) return { ok: false, error: "There was nothing to apply." };
  const r = await saveDraft(siteId, doc, "Search titles by Ollie");
  if (!r.ok) return r;
  revalidatePath("/app/employees", "layout");
  return { ok: true, applied };
}
