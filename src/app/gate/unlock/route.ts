import { NextResponse, type NextRequest } from "next/server";
import { requestOrigin } from "@/lib/domains";
import { GATE_COOKIE, GATE_MAX_AGE, gateCookieDomain, gatePassword, gateToken, safeNext } from "@/lib/gate";

export async function POST(request: NextRequest) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const origin = requestOrigin(host, request.nextUrl.origin);
  const form = await request.formData().catch(() => null);
  const next = safeNext(String(form?.get("next") ?? ""));
  const password = gatePassword();
  if (!password) return NextResponse.redirect(new URL(next, origin), 303);

  const given = String(form?.get("password") ?? "");
  if (given !== password) {
    // A short pause makes guessing slower.
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.redirect(new URL(`/gate?error=1&next=${encodeURIComponent(next)}`, origin), 303);
  }
  const res = NextResponse.redirect(new URL(next, origin), 303);
  res.cookies.set(GATE_COOKIE, await gateToken(password), {
    httpOnly: true,
    secure: origin.startsWith("https:"),
    sameSite: "lax",
    path: "/",
    maxAge: GATE_MAX_AGE,
    domain: gateCookieDomain(host),
  });
  return res;
}
