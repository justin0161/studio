import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { canEdit, getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { hasAiTeam } from "@/lib/employees/roster";
import { isProvider } from "@/lib/social/platforms";
import { USES_PKCE, authorizeUrl, providerReady } from "@/lib/social/providers";
import { pkce, randomState } from "@/lib/social/crypto";

const OAUTH_COOKIE = "ghozio_social_oauth";
const back = (req: Request, error: string) => NextResponse.redirect(new URL(`/app/employees/social?tab=accounts&social_error=${encodeURIComponent(error)}`, req.url));

/** Start signing in to a social platform: off to the platform, which sends the owner back to /callback. */
export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!isProvider(provider)) return back(req, "That platform isn't available.");
  const ctx = await getContext();
  if (!canEdit(ctx.role)) return back(req, "You have view-only access.");
  if (!hasAiTeam(ctx.plan)) return back(req, "Ziggy comes with the Business plan.");
  const site = await getCurrentSite();
  if (!site) return back(req, "Create a website first.");
  if (!providerReady(provider)) return back(req, "Connecting this platform is coming soon.");

  const state = randomState();
  const { verifier, challenge } = pkce();
  const redirect = `${new URL(req.url).origin}/api/social/callback/${provider}`;
  (await cookies()).set(OAUTH_COOKIE, JSON.stringify({ state, provider, site: site.id, verifier: USES_PKCE.includes(provider) ? verifier : "" }), {
    httpOnly: true, secure: new URL(req.url).protocol === "https:", sameSite: "lax", path: "/api/social", maxAge: 600,
  });
  return NextResponse.redirect(authorizeUrl(provider, redirect, state, challenge));
}
