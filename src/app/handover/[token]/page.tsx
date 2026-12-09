import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Globe, ImageIcon, LayoutGrid, Lock, Mail, ShieldCheck, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getContext, canManage } from "@/lib/data";
import { HANDOVER_TOKEN_RE, maskEmail, type HandoverSummary } from "@/lib/handover";
import { normalizeDoc } from "@/lib/site/schema";
import { formatDateTime } from "@/lib/utils";
import { Logo, buttonClass } from "@/components/ui";
import { Thumbnail } from "@/components/site/Thumbnail";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { ThemeScope, ThemeToggle } from "@/components/theme/ThemeToggle";
import { LanguageButton } from "@/i18n/LanguagePicker";
import { AcceptHandover } from "./AcceptHandover";

export const metadata: Metadata = {
  title: "Take over your website",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-canvas">
      <ThemeScope />
      <header className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-6">
        <Link href="/" className="w-fit"><Logo className="text-lg" /></Link>
        <span className="flex items-center gap-1"><ThemeToggle /><LanguageButton /></span>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-16">{children}</main>
    </div>
  );
}

function Notice({ icon, title, text, action }: { icon: React.ReactNode; title: string; text: string; action?: React.ReactNode }) {
  return (
    <Shell>
      <div className="mx-auto mt-10 max-w-md rounded-[22px] border border-line bg-panel p-8 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-soft text-ink-2">{icon}</div>
        <h1 className="mt-4 text-[22px] font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">{text}</p>
        {action && <div className="mt-6">{action}</div>}
      </div>
    </Shell>
  );
}

export default async function HandoverPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!HANDOVER_TOKEN_RE.test(token)) return <Notice icon={<XCircle className="size-6" />} title="This link isn't valid" text="Check that you copied the whole link, or ask the person who built your website to send a new one." />;

  const supabase = await createClient();
  const [{ data: raw }, { data: auth }] = await Promise.all([supabase.rpc("get_site_handover", { p_token: token }), supabase.auth.getClaims()]);
  const h = raw as HandoverSummary | null;
  if (!h) return <Notice icon={<XCircle className="size-6" />} title="This link isn't valid" text="It may have been replaced by a newer link. Ask the person who built your website to send you the latest one." />;
  if (h.status === "accepted") return <Notice icon={<CheckCircle2 className="size-6 text-good" />} title="This website has already been handed over" text="If it was handed over to you, you'll find it in your dashboard." action={<Link href="/app/hosting" className={buttonClass("primary")}>Go to my websites</Link>} />;
  if (h.status === "cancelled") return <Notice icon={<XCircle className="size-6" />} title="This handover was cancelled" text={`${h.fromName} cancelled it or sent a newer link. Ask them for the latest link.`} />;
  if (h.status === "expired") return <Notice icon={<Clock className="size-6" />} title="This link has expired" text={`Handover links work for 14 days. Ask ${h.fromName} to send you a new one from their dashboard.`} />;

  const claims = auth?.claims;
  const signedIn = Boolean(claims?.sub) && claims?.is_anonymous !== true;
  const ctx = signedIn ? await getContext() : null;
  const doc = normalizeDoc(h.site.doc);
  const here = `/handover/${token}`;
  const email = h.emailMatches ? h.clientEmail : maskEmail(h.clientEmail);

  const included = [
    { icon: LayoutGrid, text: `All ${doc.pages.length} pages, the design and every backup` },
    { icon: ImageIcon, text: "Every photo and file the website uses" },
    { icon: Mail, text: "Its apps, enquiries, bookings, orders and visitor stats" },
    { icon: Globe, text: h.site.status === "published" ? "It stays online at the same address the whole time" : "It isn't online yet. You can put it online whenever you're ready" },
  ];

  return (
    <Shell>
      <p className="text-[12.5px] font-semibold uppercase tracking-[0.14em] text-accent">Website handover</p>
      <h1 className="mt-2 text-[clamp(1.7rem,4vw,2.3rem)] font-semibold leading-tight tracking-tight text-balance">
        {`${h.fromName} is handing ${h.site.name} over to you`}
      </h1>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-2">
        {`Once you accept, the website is yours: it moves into your own Caspa Studio account and ${h.fromName} no longer has access to it.`}
      </p>

      {h.message && (
        <figure className="mt-6 rounded-2xl border border-line bg-panel p-5">
          <blockquote className="whitespace-pre-line text-[14.5px] leading-relaxed text-ink">{h.message}</blockquote>
          <figcaption className="mt-2 text-[13px] text-ink-3">{h.fromName}</figcaption>
        </figure>
      )}

      <div className="mt-6 grid gap-5 md:grid-cols-[1.1fr_1fr]">
        <div className="overflow-hidden rounded-2xl border border-line bg-panel">
          <Thumbnail aspect={0.62}><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
        </div>
        <div className="rounded-2xl border border-line bg-panel p-5">
          <h2 className="text-[15px] font-semibold">What you get</h2>
          <ul className="mt-3 space-y-3">
            {included.map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-3 text-[14px] text-ink-2"><Icon className="mt-0.5 size-4 shrink-0 text-accent" />{text}</li>
            ))}
          </ul>
        </div>
      </div>

      <section className="mt-6 rounded-[22px] border border-line bg-panel p-6">
        {!signedIn ? (
          <>
            <h2 className="text-[17px] font-semibold">Step 1: sign in to your own account</h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">
              {`This website is being handed over to ${email}. Create a free account or log in with that email address. You never need ${h.fromName}'s password.`}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href={`/signup?next=${encodeURIComponent(here)}`} className={buttonClass("primary")}>Create a free account<ArrowRight className="size-4" /></Link>
              <Link href={`/login?next=${encodeURIComponent(here)}`} className={buttonClass("secondary")}>Log in</Link>
            </div>
          </>
        ) : !h.emailMatches ? (
          <>
            <h2 className="text-[17px] font-semibold">This website is for a different email address</h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">
              {`You're logged in as ${ctx?.email ?? ""}, but ${h.fromName} is handing it over to ${email}. Log out, then log in or sign up with that address. If the address is wrong, ask ${h.fromName} to send a new link.`}
            </p>
            <form action="/auth/signout" method="post" className="mt-5">
              <input type="hidden" name="next" value={`/login?next=${encodeURIComponent(here)}`} />
              <button className={buttonClass("secondary")}>Log out and switch account</button>
            </form>
          </>
        ) : ctx && !canManage(ctx.role) ? (
          <>
            <h2 className="text-[17px] font-semibold">Switch to your own workspace</h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">{`You're working in ${ctx.workspace.name}, which you don't own. Switch to your own workspace from the dashboard, then open this link again.`}</p>
          </>
        ) : (
          <AcceptHandover token={token} siteName={h.site.name} fromName={h.fromName} workspaceName={ctx?.workspace.name ?? ""} />
        )}
        <p className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-[12.5px] text-ink-3">
          <Lock className="size-3.5 shrink-0" />{`This private link works once and expires on ${formatDateTime(h.expiresAt)}.`}
        </p>
      </section>

      <p className="mt-6 flex items-start gap-2 text-[13px] leading-relaxed text-ink-3">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
        After the handover, only you can change the website. You can download a backup of it whenever you like.
      </p>
    </Shell>
  );
}
