// Public configuration. The Supabase URL and publishable key are designed to be
// public (they ship to every browser); access is controlled by Row Level Security.
// Environment variables override these defaults.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://rfonpwclxkgoiolmzyqk.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_wiL-gtTRi-pE2K0gppKCNg_LHrewy8s";

export const PRODUCT_NAME = "Studio";

/** True when a Claude API key is configured on the server. Server-only. */
export function aiLive(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}
