import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { marketingHref, requestOrigin } from "@/lib/domains";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  // Back to the homepage, which is on the marketing address when the two are split.
  const origin = requestOrigin(request.headers.get("x-forwarded-host") ?? request.headers.get("host"), request.nextUrl.origin);
  // An optional same-site page to continue on (used by the website handover page to switch accounts).
  const form = await request.formData().catch(() => null);
  const next = String(form?.get("next") ?? "");
  if (/^\/(login|signup)\?next=%2Fhandover%2F[0-9a-f]{48}$/.test(next)) return NextResponse.redirect(new URL(next, origin), { status: 303 });
  return NextResponse.redirect(new URL(marketingHref("/"), origin), { status: 303 });
}
