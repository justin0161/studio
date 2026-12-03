import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { guestAccess, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/config";

const PROTECTED = ["/app", "/editor", "/admin", "/preview", "/invite"];

// Refreshes the Supabase session cookie and redirects signed-out users away from
// private areas. Real authorisation happens server-side and in Row Level Security.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const isGuest = data?.claims?.is_anonymous === true;
  const path = request.nextUrl.pathname;

  if (!signedIn && PROTECTED.some((p) => path === p || path.startsWith(p + "/"))) {
    const url = request.nextUrl.clone();
    // With guest access on, start a guest session instead of asking for a login
    // (except for the admin area, which always needs a real admin account).
    url.pathname = guestAccess() && !path.startsWith("/admin") ? "/guest" : "/login";
    url.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  if (signedIn && !isGuest && (path === "/login" || path === "/signup")) {
    const url = request.nextUrl.clone();
    url.pathname = "/app";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/app/:path*", "/editor/:path*", "/admin/:path*", "/preview/:path*", "/invite/:path*", "/login", "/signup"],
};
