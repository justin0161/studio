import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { marketingHref, requestOrigin } from "@/lib/domains";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  // Back to the homepage, which is on the marketing address when the two are split.
  const origin = requestOrigin(request.headers.get("x-forwarded-host") ?? request.headers.get("host"), request.nextUrl.origin);
  return NextResponse.redirect(new URL(marketingHref("/"), origin), { status: 303 });
}
