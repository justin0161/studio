import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { guestAccess, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/config";
import { requestOrigin, routeForHost, siteNameFromHost } from "@/lib/domains";
import { GATE_COOKIE, gateOpenPath, gatePassword, gateToken } from "@/lib/gate";

const PROTECTED = ["/app", "/editor", "/admin", "/preview", "/invite"];
// Paths where the Supabase session is read and refreshed.
const SESSION = [...PROTECTED, "/login", "/signup", "/handover"];
const under = (path: string, list: string[]) => list.some((p) => path === p || path.startsWith(p + "/"));

// 0. When SITE_PASSWORD is set, nothing opens until the visitor has entered it.
// 1. When the marketing site and the app have separate addresses, sends each page to its own address.
// 2. Refreshes the Supabase session cookie and redirects signed-out users away from private areas.
// Real authorisation happens server-side and in Row Level Security.
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(",")[0].trim();
  // robots.txt, sitemap.xml and rss.xml only come through here so a customer website can answer with its own.
  const siteName = siteNameFromHost(host);
  if ((path === "/robots.txt" || path === "/sitemap.xml" || path === "/rss.xml") && siteName === null) return NextResponse.next();
  if (path === "/robots.txt" && siteName !== null) return NextResponse.rewrite(new URL(`/s/${siteName || "-"}/robots.txt`, request.nextUrl.origin));
  const password = gatePassword();
  if (password && !gateOpenPath(path)) {
    const ok = request.cookies.get(GATE_COOKIE)?.value === (await gateToken(password));
    if (!ok) {
      if (path.startsWith("/api/")) return NextResponse.json({ error: "This site is password protected." }, { status: 401 });
      const url = new URL("/gate", requestOrigin(host, request.nextUrl.origin));
      url.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
      return NextResponse.redirect(url, 307);
    }
  }
  if (gateOpenPath(path)) return NextResponse.next();
  const move = routeForHost(host, path, request.nextUrl.search);
  if (move && "rewrite" in move) return NextResponse.rewrite(new URL(move.rewrite, request.nextUrl.origin));
  if (move) return NextResponse.redirect(move.redirect, move.status);
  if (!under(path, SESSION)) return NextResponse.next();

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

  const origin = requestOrigin(host, request.nextUrl.origin);
  // The admin page has its own password screen, so it doesn't send people to the login page.
  const ownLock = path === "/admin/command" || path.startsWith("/admin/command/");
  if (!signedIn && under(path, PROTECTED) && !ownLock) {
    const url = new URL(path, origin);
    // With guest access on, start a guest session instead of asking for a login
    // (except for the admin area, which always needs a real admin account).
    url.pathname = guestAccess() && !path.startsWith("/admin") ? "/guest" : "/login";
    url.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  if (signedIn && !isGuest && (path === "/login" || path === "/signup")) {
    return NextResponse.redirect(new URL("/app", origin));
  }
  return response;
}

export const config = {
  // Every page and API, but not build files or files from /public (they're the same on both addresses).
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|jpe?g|gif|webp|avif|svg|ico|mp4|webm|woff2?|json|txt|xml|webmanifest)$).*)", "/robots.txt", "/sitemap.xml", "/rss.xml"],
};
