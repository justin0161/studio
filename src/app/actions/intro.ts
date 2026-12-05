"use server";

import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";

/** Remembers that this person has seen the welcome intro, so it only plays by itself once. */
export async function markIntroSeen(): Promise<void> {
  await getContext();
  const supabase = await createClient();
  await supabase.rpc("mark_intro_seen");
}
