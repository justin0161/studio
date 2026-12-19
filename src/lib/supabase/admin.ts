import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/config";

// The server's own key, for background jobs that run without a signed-in person (Ziggy posting
// at the scheduled time). It bypasses Row Level Security, so it only ever lives in the server's
// environment settings (SUPABASE_SECRET_KEY, or the older SUPABASE_SERVICE_ROLE_KEY) and is never sent to a browser.
const secret = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export const hasAdminKey = () => secret().length > 20;

export function createAdminClient() {
  if (!hasAdminKey()) throw new Error("SUPABASE_SECRET_KEY is not set");
  return createClient(SUPABASE_URL, secret(), { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Whether Ziggy can post by himself: the server key and the scheduler's secret are both set. */
export const autoPostReady = () => hasAdminKey() && (process.env.CRON_SECRET ?? "").length >= 32;
