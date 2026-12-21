import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { guestAccess } from "@/lib/config";
import { safeNext } from "@/lib/utils";
import { requestOrigin } from "@/lib/domains";

// Starts a private guest session (Supabase anonymous sign-in) so people can try
// Work Office App without creating an account. Each guest gets their own workspace,
// protected by the same Row Level Security as normal accounts.
export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const origin = requestOrigin(request.headers.get("x-forwarded-host") ?? request.headers.get("host"), request.nextUrl.origin);
  const to = (path: string) => NextResponse.redirect(new URL(path, origin));
  if (!guestAccess()) return to(`/login?next=${encodeURIComponent(next)}`);

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.sub) return to(next);

  const { error } = await supabase.auth.signInAnonymously();
  if (error) {
    console.error("Guest sign-in failed:", error.message);
    return to(`/login?next=${encodeURIComponent(next)}&error=guest_unavailable`);
  }
  return to(next);
}
