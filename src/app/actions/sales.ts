"use server";

import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "./sites";

/** An Enterprise enquiry from the pricing page. Saved for the platform admin; validated again in the database. */
export async function submitSalesEnquiry(input: { name: string; email: string; company: string; websites: string; message: string; website?: string }): Promise<ActionResult> {
  // Hidden field that people never see: if it's filled in, a bot sent this. Pretend it worked.
  if (input.website) return { ok: true };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_sales_enquiry", {
    p_name: String(input.name ?? "").slice(0, 100),
    p_email: String(input.email ?? "").slice(0, 200),
    p_company: String(input.company ?? "").slice(0, 120),
    p_websites: String(input.websites ?? "").slice(0, 40),
    p_message: String(input.message ?? "").slice(0, 3000),
  });
  if (error) return { ok: false, error: "Couldn't send your enquiry. Please try again." };
  const r = data as { ok?: boolean; error?: string };
  if (r.error) return { ok: false, error: r.error };
  return { ok: true };
}
