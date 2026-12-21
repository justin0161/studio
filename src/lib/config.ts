// Public configuration. The Supabase URL and publishable key are designed to be
// public (they ship to every browser); access is controlled by Row Level Security.
// Environment variables override these defaults.
const DEFAULT_URL = "https://rfonpwclxkgoiolmzyqk.supabase.co";
const DEFAULT_KEY = "sb_publishable_wiL-gtTRi-pE2K0gppKCNg_LHrewy8s";

// Works with the Vercel ↔ Supabase integration, which sets NEXT_PUBLIC_SUPABASE_URL
// and NEXT_PUBLIC_SUPABASE_ANON_KEY (and, in newer versions, a publishable key).
export const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_URL).replace(/\/+$/, "");
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  // Only fall back to the built-in key when it belongs to the same project.
  (SUPABASE_URL === DEFAULT_URL ? DEFAULT_KEY : "");

export const PRODUCT_NAME = "Work Office App";

/**
 * Guest access: visitors get a private guest account automatically, with no
 * login screen (uses Supabase anonymous sign-ins). On while testing; set
 * NEXT_PUBLIC_GUEST_ACCESS=off in Vercel to require a normal login again.
 */
export function guestAccess(): boolean {
  return process.env.NEXT_PUBLIC_GUEST_ACCESS !== "off";
}

/** True when a Claude API key is configured on the server. Server-only. */
export function aiLive(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}
