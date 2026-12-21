"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, BarChart3, Bot, Check, CheckCircle2, ChevronDown, Copy, Inbox, LayoutGrid, Loader2, Mail, Workflow } from "lucide-react";
import { checkConnection } from "@/app/actions/connect";
import { installSnippet } from "@/lib/connect";
import { installCodeEmail } from "@/lib/http/mailto";
import { cn, timeAgo } from "@/lib/utils";

type Props = {
  siteId: string; name: string; url: string; host: string; appOrigin: string;
  address: string; addressHref: string; connected: boolean; canEdit: boolean;
  stats: { visits: number; leads: number; lastVisit: string | null };
};

/** Where the code goes in the most common website builders. */
const PLATFORMS: { id: string; name: string; steps: string[] }[] = [
  { id: "wordpress", name: "WordPress", steps: ["Install a free plugin that adds code to the header, such as WPCode (“Insert Headers and Footers”).", "Open its settings and paste the code into the Header box.", "Save. The code is now on every page."] },
  { id: "wix", name: "Wix", steps: ["In your Wix dashboard, open Settings, then Custom code (under Advanced).", "Click Add custom code and paste the code.", "Choose All pages and Load code in Head, then Apply. Custom code needs a paid Wix plan with your own domain."] },
  { id: "squarespace", name: "Squarespace", steps: ["Open Settings, then Advanced (or Developer tools), then Code injection.", "Paste the code into the Header box.", "Save. Code injection needs a Squarespace plan that includes it."] },
  { id: "shopify", name: "Shopify", steps: ["Go to Online Store, then Themes. On your live theme, open the ⋯ menu and choose Edit code.", "Open theme.liquid and paste the code just above the closing head tag.", "Save."] },
  { id: "webflow", name: "Webflow", steps: ["Open Site settings, then Custom code.", "Paste the code into Head code and save.", "Publish your site so the change goes live."] },
  { id: "other", name: "Something else", steps: ["Paste the code into the head section of every page, just above the closing head tag. Most website builders have a “custom code” or “header code” setting.", "Save and publish your website.", "Not sure? Send the code to whoever looks after your website with the button below."] },
];

export function InstallGuide(p: Props) {
  const router = useRouter();
  const [button, setButton] = useState(true);
  const [label, setLabel] = useState("Message us");
  const [copied, setCopied] = useState(false);
  const [platform, setPlatform] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const code = useMemo(() => installSnippet(p.appOrigin, p.siteId, { button, label: label === "Message us" ? "" : label }), [p.appOrigin, p.siteId, button, label]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setCopied(false); }
  };
  const check = () => start(async () => {
    setMsg(null);
    const r = await checkConnection(p.siteId);
    if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
    setMsg({ ok: true, text: `Found it. ${p.host} is connected.` });
    router.refresh();
  });
  const mail = installCodeEmail(p.host, code);

  return (
    <div className="mx-auto max-w-3xl animate-fade-up">
      <p className="text-[12.5px] font-medium text-ink-3">{p.connected ? "Connected website" : "Step 2 of 2"}</p>
      <h1 className="mt-1 text-[clamp(1.5rem,3.6vw,1.9rem)] font-semibold tracking-[-0.03em]">{p.connected ? p.name : `Add one line of code to ${p.host}`}</h1>
      <p className="mt-1.5 text-[14.5px] text-ink-3">
        {p.connected
          ? `Visits and messages from ${p.host} now come straight here.`
          : "This lets us count your visitors and pass on messages. It doesn't change how your website looks, apart from the optional message button."}
      </p>

      {p.connected && (
        <section className="mt-6 rounded-2xl bg-panel p-5 shadow-card sm:p-6">
          <p className="flex items-center gap-2 text-[14px] font-semibold text-good"><CheckCircle2 className="size-4.5" />Connected</p>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-soft px-2 py-3"><dt className="text-[12px] text-ink-3">Visits, 30 days</dt><dd className="mt-0.5 text-[20px] font-semibold tabular-nums">{p.stats.visits.toLocaleString()}</dd></div>
            <div className="rounded-xl bg-soft px-2 py-3"><dt className="text-[12px] text-ink-3">Messages, 30 days</dt><dd className="mt-0.5 text-[20px] font-semibold tabular-nums">{p.stats.leads.toLocaleString()}</dd></div>
            <div className="rounded-xl bg-soft px-2 py-3"><dt className="text-[12px] text-ink-3">Last visit</dt><dd className="mt-1.5 text-[13.5px] font-semibold">{p.stats.lastVisit ? timeAgo(p.stats.lastVisit) : "None yet"}</dd></div>
          </dl>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {[
              { href: "/app/analytics", icon: BarChart3, title: "Analytics", text: "Who visits and how they find you" },
              { href: "/app/leads", icon: Inbox, title: "Enquiries", text: "Messages from your website" },
              { href: "/app/apps", icon: LayoutGrid, title: "Apps", text: `Bookings, reviews and more at ${p.address}` },
              { href: "/app/employees", icon: Bot, title: "AI employees", text: "Help with replies, posts and follow-ups" },
              { href: "/app/workflows", icon: Workflow, title: "Workflows", text: "Do things automatically when a message arrives" },
            ].map(({ href, icon: Icon, title, text }) => (
              <Link key={href} href={href} className="group flex items-center gap-3 rounded-xl p-3 ring-1 ring-inset ring-line transition hover:bg-soft">
                <Icon className="size-4 shrink-0 text-ink-3" />
                <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-semibold">{title}</span><span className="block truncate text-[12.5px] text-ink-3">{text}</span></span>
                <ArrowRight className="size-3.5 shrink-0 text-ink-3 transition group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
          <p className="mt-4 text-[12.5px] leading-relaxed text-ink-3">{`Apps such as Bookings and Reviews open on your Work Office App address, ${p.address}. Add a link to it from your website, for example a “Book now” button.`}</p>
          <a href={p.addressHref} target="_blank" rel="noopener" className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-medium text-ink-2 hover:text-ink">{`Open ${p.address}`}<ArrowUpRight className="size-3.5" /></a>
        </section>
      )}

      {/* The code */}
      <section className="mt-6 rounded-2xl bg-panel p-5 shadow-card sm:p-6">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{p.connected ? "Your install code" : "1. Copy your code"}</h2>
        <label className="mt-4 flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={button} onChange={(e) => setButton(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-accent)]" />
          <span>
            <span className="block text-[13.5px] font-medium">Add a “Message us” button</span>
            <span className="block text-[12.5px] text-ink-3">A small button in the corner of your website. Messages go to your Enquiries.</span>
          </span>
        </label>
        {button && (
          <div className="ms-7 mt-3">
            <label htmlFor="btn-label" className="text-[12.5px] text-ink-3">Button text</label>
            <input id="btn-label" value={label} maxLength={40} onChange={(e) => setLabel(e.target.value)}
              className="mt-1 block h-10 w-full max-w-xs rounded-xl bg-soft px-3 text-[14px] outline-none ring-1 ring-inset ring-line focus:bg-panel focus:ring-2 focus:ring-accent" />
          </div>
        )}
        <div className="relative mt-4">
          <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-xl bg-[#16161a] p-4 pe-24 font-mono text-[12.5px] leading-relaxed text-[#e8e8ee]" aria-label="Install code">{code}</pre>
          <button type="button" onClick={copy} className="absolute end-2.5 top-2.5 inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 text-[12.5px] font-medium text-white transition hover:bg-white/20">
            {copied ? <><Check className="size-3.5" />Copied</> : <><Copy className="size-3.5" />Copy</>}
          </button>
        </div>
        <span className="sr-only" role="status">{copied ? "Code copied" : ""}</span>
        {p.connected && <p className="mt-2 text-[12.5px] text-ink-3">If you change the button, replace the code on your website with this new one.</p>}
        <a href={mail} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-2 hover:text-ink"><Mail className="size-3.5" />Email it to whoever looks after your website</a>
      </section>

      {/* Where it goes */}
      <section className="mt-5 rounded-2xl bg-panel p-5 shadow-card sm:p-6">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{p.connected ? "Where the code goes" : "2. Paste it into your website"}</h2>
        <p className="mt-1 text-[13px] text-ink-3">Which website builder do you use?</p>
        <div className="mt-3 divide-y divide-line rounded-xl ring-1 ring-inset ring-line">
          {PLATFORMS.map((pl) => {
            const open = platform === pl.id;
            return (
              <div key={pl.id}>
                <button type="button" onClick={() => setPlatform(open ? null : pl.id)} aria-expanded={open}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start text-[14px] font-medium hover:bg-soft">
                  {pl.name}<ChevronDown className={cn("size-4 text-ink-3 transition", open && "rotate-180")} />
                </button>
                {open && (
                  <ol className="list-decimal space-y-1.5 px-4 pb-4 ps-9 text-[13px] leading-relaxed text-ink-2">
                    {pl.steps.map((s) => <li key={s}>{s}</li>)}
                  </ol>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Check */}
      {p.canEdit && (
        <section className="mt-5 rounded-2xl bg-panel p-5 shadow-card sm:p-6">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{p.connected ? "Check the code is still there" : "3. Check it's working"}</h2>
          <p className="mt-1 text-[13px] text-ink-3">{`We'll look at the home page of ${p.host} for your code. Finding it also proves the website is yours.`}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={check} disabled={pending}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-5 text-[14px] font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-60">
              {pending ? <><Loader2 className="size-4 animate-spin" />{`Checking ${p.host}…`}</> : <>Check my website</>}
            </button>
            <a href={p.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-2 hover:text-ink">{`Open ${p.host}`}<ArrowUpRight className="size-3.5" /></a>
          </div>
          {msg && <p role="status" className={cn("mt-3 rounded-xl px-3 py-2 text-[13px]", msg.ok ? "bg-good/10 text-good" : "bg-bad/10 text-bad")}>{msg.text}</p>}
        </section>
      )}
    </div>
  );
}
