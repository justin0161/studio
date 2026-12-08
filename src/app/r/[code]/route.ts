import { NextResponse, type NextRequest } from "next/server";
import { REFERRAL_COOKIE, REFERRAL_RE } from "@/lib/points";
import { requestOrigin } from "@/lib/domains";

/** Friend invite links: /r/<code>. Remembers who invited them, then shows the sign-up page. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toLowerCase();
  const res = NextResponse.redirect(new URL(REFERRAL_RE.test(code) ? `/signup?ref=${code}` : "/signup", requestOrigin(req.headers.get("x-forwarded-host") ?? req.headers.get("host"), req.nextUrl.origin)));
  if (REFERRAL_RE.test(code)) res.cookies.set(REFERRAL_COOKIE, code, { maxAge: 60 * 60 * 24 * 30, sameSite: "lax", path: "/", secure: req.nextUrl.protocol === "https:" });
  return res;
}
