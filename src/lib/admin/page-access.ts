import "server-only";
import { cookies } from "next/headers";
import { createClient as createSupabase, type SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { SUPABASE_URL } from "@/lib/config";

// The admin page opens with a password instead of an account. Both secrets are server-only
// environment variables (set them in Vercel, never in code):
//   ADMIN_PAGE_PASSWORD        the password for the admin page
//   SUPABASE_SERVICE_ROLE_KEY  lets the server read the admin data once the password is right
// A signed-in platform admin can also open it without the password.
//
// For now the admin page is open to everyone (ADMIN_PAGE_OPEN): it shows totals and the media
// library, never anyone's personal details. Set it to false to bring the password back.
export const ADMIN_PAGE_OPEN = true;

export const ADMIN_PAGE_COOKIE = "caspa_admin_page";
export const ADMIN_PAGE_MAX_AGE = 60 * 60 * 12;

export function adminPagePassword(): string | null {
  const p = process.env.ADMIN_PAGE_PASSWORD?.trim();
  return p ? p : null;
}
function serviceKey(): string | null {
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return k ? k : null;
}

/** The cookie value: a hash of the password, so the password itself is never stored in the browser. */
export async function adminPageToken(password: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`caspa-admin-page:${password}:${serviceKey() ?? ""}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Compares two strings in constant time. */
export function sameSecret(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export type AdminPageAccess =
  | { ok: true; via: "password" | "account" | "open"; db: SupabaseClient }
  | { ok: false; setup: { password: boolean; serviceKey: boolean } };

/** Who may use the admin page right now, and a database client to use for it. */
export async function adminPageAccess(): Promise<AdminPageAccess> {
  const password = adminPagePassword(), key = serviceKey();
  // Open to everyone: the server reads the totals with its own key (never sent to the browser).
  if (ADMIN_PAGE_OPEN && key) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    let admin = false;
    if (data.user) admin = Boolean((await supabase.from("profiles").select("is_admin").eq("id", data.user.id).maybeSingle()).data?.is_admin);
    return { ok: true, via: admin ? "account" : "open", db: createSupabase(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } }) };
  }
  if (password && key) {
    const jar = await cookies();
    const given = jar.get(ADMIN_PAGE_COOKIE)?.value ?? "";
    if (given && sameSecret(given, await adminPageToken(password))) {
      return { ok: true, via: "password", db: createSupabase(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } }) };
    }
  }
  // A signed-in platform admin gets in with their own account (the database checks it too).
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) {
    const { data: me } = await supabase.from("profiles").select("is_admin").eq("id", data.user.id).maybeSingle();
    if (me?.is_admin) return { ok: true, via: "account", db: supabase as unknown as SupabaseClient };
  }
  return { ok: false, setup: { password: Boolean(password), serviceKey: Boolean(key) } };
}

/** The /admin panel: a database client for the admin work, and whether this visitor is a real admin.
 *  Open to everyone while ADMIN_PAGE_OPEN is on; personal details are only shown to admins. */
export async function adminPanelAccess(): Promise<{ db: SupabaseClient; admin: boolean } | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const admin = data.user ? Boolean((await supabase.from("profiles").select("is_admin").eq("id", data.user.id).maybeSingle()).data?.is_admin) : false;
  const key = serviceKey();
  if (ADMIN_PAGE_OPEN && key) return { db: createSupabase(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } }), admin };
  return admin ? { db: supabase as unknown as SupabaseClient, admin } : null;
}

/** "j•••@gmail.com": enough to tell people apart, not enough to contact them. */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return "";
  const [user, domain] = email.split("@");
  return domain ? `${user.slice(0, 1)}•••@${domain}` : "•••";
}
export const maskName = (name: string | null | undefined) => (name ? `${name.trim().slice(0, 1)}•••` : "");
