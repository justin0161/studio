import type { Metadata } from "next";
import Link from "next/link";
import { mailReady } from "@/lib/mail/send";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { CheckCircle2, CircleDashed } from "lucide-react";
import { Card, CardHeader, PageHeader, Alert } from "@/components/ui";
import { adminPanelAccess } from "@/lib/admin/page-access";
import { aiLive } from "@/lib/config";
import { DOMAINS } from "@/lib/domains";
import { canSeal } from "@/lib/social/crypto";
import { providerReady } from "@/lib/social/providers";
import { PROVIDERS } from "@/lib/social/platforms";
import { hasAdminKey } from "@/lib/supabase/admin";
import { replicateReady } from "@/lib/ai/replicate";

export const metadata: Metadata = { title: "Launch setup" };
export const dynamic = "force-dynamic";

// Shows which server settings are in place for Ziggy's live features. It only ever says whether a
// setting exists, never its value. Platform admins only.
const set = (k: string) => Boolean(process.env[k]);

function Row({ ok, name, envs, children }: { ok: boolean; name: string; envs: string[]; children?: React.ReactNode }) {
  return (
    <li className="flex gap-3 border-t border-line py-3 first:border-t-0">
      {ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-label="Set" /> : <CircleDashed className="mt-0.5 size-5 shrink-0 text-ink-3" aria-label="Not set" />}
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink">{name} <span className="text-sm font-normal text-ink-3">{ok ? "Ready" : "Not set yet"}</span></p>
        <p className="mt-0.5 break-words font-mono text-xs text-ink-2">{envs.join(" · ")}</p>
        {children && <div className="mt-1 text-sm text-ink-2">{children}</div>}
      </div>
    </li>
  );
}

export default async function SetupPage() {
  const access = await adminPanelAccess();
  if (!access) notFound();
  if (!access.admin) {
    return (
      <>
        <PageHeader title="Launch setup" />
        <Alert>Only platform admins can see this page.</Alert>
      </>
    );
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? "https";
  const origin = DOMAINS?.app.origin ?? (host ? `${proto}://${host}` : "");
  const cron = (process.env.CRON_SECRET ?? "").length >= 32;
  const cronShort = set("CRON_SECRET") && !cron;

  return (
    <>
      <PageHeader title="Launch setup" description="Which server settings are in place for the AI team and Ziggy's live posting. Values are never shown here." actions={<Link href="/admin" className="text-sm text-ink-2 hover:text-ink">Back to admin</Link>} />
      <div className="grid gap-6">
        <Card>
          <CardHeader title="1. Live AI" />
          <ul className="px-5 pb-2">
            <Row ok={aiLive()} name="Claude API key" envs={["ANTHROPIC_API_KEY"]}>Without it the team gives example answers instead of real ones.</Row>
          </ul>
        </Card>
        <Card>
          <CardHeader title="2. Automatic posting" />
          <ul className="px-5 pb-2">
            <Row ok={hasAdminKey()} name="Supabase secret key" envs={["SUPABASE_SERVICE_ROLE_KEY"]}>Lets the poster read the queue for every workspace.</Row>
            <Row ok={cron} name="Poster password" envs={["CRON_SECRET"]}>{cronShort ? "It's set but too short: use at least 32 characters." : "A long random string, also saved in the Supabase Vault as ziggy_cron_secret."}</Row>
          </ul>
          <p className="px-5 pb-5 text-sm text-ink-2">
            The database also needs two Vault secrets, <code className="font-mono text-xs">ziggy_cron_url</code> (set it to <code className="break-all font-mono text-xs">{origin || "https://your-app-domain"}/api/social/cron</code>) and <code className="font-mono text-xs">ziggy_cron_secret</code>. This page can&apos;t check those; until both exist, nothing is posted.
          </p>
        </Card>
        <Card>
          <CardHeader title="Contact-form emails" />
          <ul className="px-5 pb-2">
            <Row ok={mailReady()} name="Resend key and sender" envs={["RESEND_API_KEY", "RESEND_FROM"]}>Emails contact-form messages to owners who choose that in Enquiries. Create a key at resend.com, verify your sending domain there, and set RESEND_FROM to an address on it, like Maxxe &lt;messages@yourdomain&gt;.</Row>
            <Row ok={hasAdminKey()} name="Server key" envs={["SUPABASE_SECRET_KEY"]}>Lets the form look up the owner&apos;s email privately. Visitors never see it.</Row>
          </ul>
        </Card>
        <Card>
          <CardHeader title="Pictures, videos and team photos" />
          <ul className="px-5 pb-2">
            <Row ok={replicateReady()} name="Replicate key" envs={["REPLICATE_API_TOKEN"]}>Turns on the Image maker and Video maker in the AI Studio, and team portraits. Optional: REPLICATE_IMAGE_MODEL, REPLICATE_VIDEO_MODEL.</Row>
          </ul>
          <p className="px-5 pb-5 text-sm text-ink-2"><Link href="/admin/portraits" className="font-medium text-ink underline-offset-2 hover:underline">Make the team portraits</Link></p>
        </Card>
        <Card>
          <CardHeader title="3. Social accounts" />
          <ul className="px-5 pb-2">
            <Row ok={canSeal()} name="Token key" envs={["SOCIAL_TOKEN_KEY"]}>Encrypts each account&apos;s sign-in. Needed before any platform can connect.</Row>
            {PROVIDERS.map((p) => (
              <Row key={p.id} ok={providerReady(p.id)} name={p.label} envs={ENVS[p.id]}>
                Redirect address: <code className="break-all font-mono text-xs">{origin || "https://your-app-domain"}/api/social/callback/{p.id}</code>
                {(p.id === "tiktok" || p.id === "google") && <span className="block">Connects for stats only. Ziggy can&apos;t post here for you yet.</span>}
              </Row>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

const ENVS: Record<string, string[]> = {
  meta: ["META_APP_ID", "META_APP_SECRET"],
  tiktok: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"],
  linkedin: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET"],
  google: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
  x: ["X_CLIENT_ID", "X_CLIENT_SECRET"],
  pinterest: ["PINTEREST_APP_ID", "PINTEREST_APP_SECRET"],
};
