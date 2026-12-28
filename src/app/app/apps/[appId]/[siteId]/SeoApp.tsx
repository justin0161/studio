"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import {
  AlertTriangle, ArrowRight, Building2, Check, CircleCheck, ExternalLink, FileText, Image as ImageIcon, LayoutDashboard,
  Loader2, Search, Share2, Sparkles, Trash2, X,
} from "lucide-react";
import { Alert, Button, Card, Input, Label, Select, Textarea } from "@/components/ui";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import {
  auditSeo, BUSINESS_TYPES, DESC_MAX, DESC_MIN, pageUrl, resolvePageMeta, siteImages, TITLE_MAX, TITLE_MIN, validHours,
  type CheckStatus, type SeoCheck, type SeoPage, type SeoSettings,
} from "@/lib/apps/seo";
import type { Page, SiteDoc } from "@/lib/site/schema";
import { optimiseSiteSeo, saveSeoSettings, setAppEnabled, uninstallApp } from "@/app/actions/apps";
import { cn } from "@/lib/utils";
import { ScoreRing } from "../ScoreRing";
import { useLiftHelper } from "@/components/helper/CaspaHelper";

const BLANK_PAGE: SeoPage = { title: "", description: "", noindex: false, keyword: "" };
type Tab = "overview" | "pages" | "business" | "social" | "images" | "search";
const TABS: { id: Tab; label: string; icon: typeof Search; sub: string }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, sub: "Your score and what to fix" },
  { id: "pages", label: "Google listing", icon: FileText, sub: "What people see before they click" },
  { id: "business", label: "Business details", icon: Building2, sub: "Phone, address and hours for Google" },
  { id: "social", label: "Sharing", icon: Share2, sub: "How links look on WhatsApp and Facebook" },
  { id: "images", label: "Photos", icon: ImageIcon, sub: "Descriptions Google can read" },
  { id: "search", label: "Google & Bing", icon: Search, sub: "Sitemap and Search Console" },
];

/** Plain-English notes for each part: what it is, and what it does for the business. */
const EXPLAIN: Record<Exclude<Tab, "overview">, { what: string; why: string }> = {
  pages: {
    what: "Every page has a search title (the blue link in Google) and a search description (the grey lines under it). They're like the sign above your shop: the first thing a customer reads.",
    why: "A clear title with what you do and where you are tells Google when to show you, and a helpful description makes people pick you over the next result.",
  },
  business: {
    what: "Your name, phone, address, opening hours and type of business, written in a special code (called structured data) that search engines read but visitors don't see.",
    why: "Google can show your phone number, hours and map pin, and is surer of who you are and where. That matters most for “near me” searches.",
  },
  social: {
    what: "The picture, title and words that appear when someone shares your website link on WhatsApp, Facebook, LinkedIn or X.",
    why: "A link with a good photo gets noticed and tapped. Without one, it's a plain line of text that's easy to scroll past.",
  },
  images: {
    what: "A short description of each photo, called alt text. It isn't shown on the page; Google and screen readers use it.",
    why: "Google can't see pictures, so this is how your photos turn up in Google Images. It also makes your website usable for people who are blind or partially sighted.",
  },
  search: {
    what: "A sitemap is a list of all your pages for search engines. Google Search Console and Bing Webmaster Tools are free tools from Google and Microsoft.",
    why: "The sitemap helps search engines find every page quickly. Connecting Search Console shows you which searches bring people to you, and tells you if Google has a problem with your website.",
  },
};

/** What each group in the health check is about. */
const GROUP_NOTE: Record<SeoCheck["group"], string> = {
  "Search engines": "Can Google find and list your website at all?",
  Pages: "Does each page tell Google, and searchers, what it's about?",
  Business: "Does Google know who you are, where you are and when you're open?",
  Content: "Are your words and photos easy for Google to understand?",
};

type Props = {
  siteId: string; siteName: string; doc: SiteDoc; initial: SeoSettings; enabled: boolean;
  published: boolean; customDomain: boolean; liveBase: string; editable: boolean;
};

export function SeoApp({ siteId, siteName, doc, initial, enabled: initialEnabled, published, customDomain, liveBase, editable }: Props) {
  const router = useRouter();
  const [settings, setSettings] = useState(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [enabled, setEnabled] = useState(initialEnabled);
  const [tab, setTab] = useState<Tab>("overview");
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<"save" | "optimise" | "toggle" | "remove" | null>(null);
  const [notice, setNotice] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const dirty = JSON.stringify(settings) !== saved;
  useLiftHelper(editable && dirty);
  const audit = useMemo(() => auditSeo(doc, settings, { published, customDomain }), [doc, settings, published, customDomain]);

  const run = (kind: NonNullable<typeof busy>, fn: () => Promise<void>) => start(async () => {
    setBusy(kind); setNotice(null);
    try { await fn(); } finally { setBusy(null); }
  });
  const apply = (s: SeoSettings) => { setSettings(s); setSaved(JSON.stringify(s)); };

  const save = () => run("save", async () => {
    const r = await saveSeoSettings(siteId, settings);
    if (!r.ok) return setNotice({ tone: "bad", text: r.error });
    apply(r.settings);
    setNotice({ tone: "good", text: published ? "Saved. Your live website is already using the changes." : "Saved. The changes go live when you publish." });
  });
  const optimise = () => run("optimise", async () => {
    if (dirty) {
      const s = await saveSeoSettings(siteId, settings);
      if (!s.ok) return setNotice({ tone: "bad", text: s.error });
    }
    const r = await optimiseSiteSeo(siteId);
    if (!r.ok) return setNotice({ tone: "bad", text: r.error });
    apply(r.settings);
    setNotice({ tone: "good", text: "Optimised. Every page, image and business detail has been refreshed from your latest content." });
  });
  const toggle = () => run("toggle", async () => {
    const r = await setAppEnabled("seo", siteId, !enabled);
    if (!r.ok) return setNotice({ tone: "bad", text: r.error });
    setEnabled(!enabled);
  });
  const remove = () => {
    if (!confirm(`Remove SEO Booster from ${siteName}? Its settings will be deleted and your pages go back to their basic titles.`)) return;
    run("remove", async () => {
      const r = await uninstallApp("seo", siteId);
      if (!r.ok) return setNotice({ tone: "bad", text: r.error });
      router.push("/app/apps/seo");
    });
  };

  const setPage = (id: string, patch: Partial<SeoPage>) => setSettings((s) => ({
    ...s, pages: { ...s.pages, [id]: { ...((s.pages[id] as SeoPage | undefined) ?? BLANK_PAGE), ...patch } },
  }));
  const setBiz = (patch: Partial<SeoSettings["business"]>) => setSettings((s) => ({ ...s, business: { ...s.business, ...patch } }));
  const setSocial = (patch: Partial<SeoSettings["social"]>) => setSettings((s) => ({ ...s, social: { ...s.social, ...patch } }));
  const setSearch = (patch: Partial<SeoSettings["search"]>) => setSettings((s) => ({ ...s, search: { ...s.search, ...patch } }));
  const setAlt = (src: string, alt: string) => setSettings((s) => ({ ...s, images: { ...s.images, [src]: alt } }));

  const ro = !editable;
  const issues = audit.checks.filter((c) => c.status !== "pass").length;

  return (
    <div className="animate-fade-up pb-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-soft"><EmployeeAvatar id="ace" still className="size-12 translate-y-0.5" /></span>
          <div className="min-w-0">
            <h1 className="text-[1.6rem] font-bold leading-tight tracking-[-0.03em]">SEO Booster</h1>
            <p className="text-[13.5px] text-ink-3">Helps local customers find <span className="font-medium text-ink-2">{siteName}</span> on Google. Looked after by Ace.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className={cn("inline-flex h-10 items-center gap-2.5 rounded-[10px] bg-panel px-3 text-[13px] font-medium shadow-card", ro && "opacity-60")}>
            <Switch checked={enabled} disabled={ro || pending} onChange={toggle} label="App switched on" />
            {enabled ? "On" : "Off"}
          </label>
          {editable && (
            <Button variant="primary" disabled={pending} onClick={optimise}>
              {busy === "optimise" ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {busy === "optimise" ? "Optimising…" : "Optimise everything"}
            </Button>
          )}
        </div>
      </div>

      {!enabled && <Alert tone="warn" className="mb-5"><strong>SEO Booster is switched off.</strong> Your website is using its basic titles and has no structured data or sitemap settings. Switch it on to apply everything below.</Alert>}
      {!published && <Alert className="mb-5"><strong>{siteName} isn&apos;t published yet.</strong> Everything here is ready and goes live the moment you publish.</Alert>}
      {notice && <Alert tone={notice.tone} className="mb-5">{notice.text}</Alert>}

      {/* Tabs */}
      <div className="-mx-4 mb-6 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        <div role="tablist" className="grid min-w-[880px] grid-cols-6 gap-2">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={cn("relative flex flex-col items-start rounded-2xl px-3.5 py-3 text-start ring-1 transition",
                tab === t.id ? "bg-panel shadow-card ring-accent/45" : "bg-transparent ring-line hover:bg-panel hover:ring-line-2")}>
              <span className={cn("flex items-center gap-1.5 text-[13.5px] font-semibold", tab === t.id ? "text-ink" : "text-ink-2")}>
                <t.icon className={cn("size-4", tab === t.id ? "text-accent" : "text-ink-3")} />{t.label}
                {t.id === "overview" && issues > 0 && <span className="rounded-full bg-warn-soft px-1.5 text-[11px] font-semibold tabular-nums text-warn">{issues}</span>}
              </span>
              <span className="mt-0.5 text-[11.5px] leading-snug text-ink-3">{t.sub}</span>
            </button>
          ))}
        </div>
      </div>
      {tab !== "overview" && <Explain {...EXPLAIN[tab]} />}

      {tab === "overview" && (
        <div className="mb-5 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
          <Card className="p-5 sm:p-6">
            <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">SEO in plain English</p>
            <p className="mt-2 text-[17px] font-semibold leading-snug tracking-[-0.01em]">SEO (search engine optimisation) means making your website easy for Google to understand, so it shows you to people searching for what you do.</p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-3">{settings.pages[doc.pages[0]?.id ?? ""]?.keyword ? `When someone types “${settings.pages[doc.pages[0]?.id ?? ""]?.keyword}”, Google picks` : "When someone searches for what you do in your area, Google picks"} the websites it trusts to answer. SEO Booster fills in everything Google looks for, checks it as you edit, and tells you what to fix.</p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                { t: "Show up in local searches", d: "Each page gets a title and description that say what you do and where." },
                { t: "Get more clicks", d: "A clear listing with your phone, hours and a good description stands out." },
                { t: "Look right everywhere", d: "Google, Google Maps, WhatsApp and Facebook all show the right details and photo." },
              ].map((x) => (
                <li key={x.t} className="rounded-xl bg-soft/70 p-3.5">
                  <p className="flex items-center gap-1.5 text-[13.5px] font-semibold"><Check className="size-4 text-good" strokeWidth={2.5} />{x.t}</p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-ink-3">{x.d}</p>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-5 sm:p-6">
            <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-3">What happens next</p>
            <ol className="mt-3 space-y-3.5">
              {[
                { t: "Fix what the health check finds", d: "Start with the red items. “Optimise everything” does most of it in one click.", done: audit.score >= 85 },
                { t: "Put your website online", d: "Google can only list a website that's published.", done: published },
                { t: "Connect Google Search Console", d: "Free, and it tells Google your website exists. See the Google & Bing tab.", done: Boolean(settings.search.google) },
                { t: "Give it time", d: "Google usually takes a few days to a few weeks to visit and list new pages. Nobody can promise first place, but every box ticked here helps.", done: false },
              ].map((x, i) => (
                <li key={x.t} className="flex gap-3">
                  <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[12px] font-bold", x.done ? "bg-good text-white" : "bg-soft text-ink-2 ring-1 ring-line")}>{x.done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}</span>
                  <span className="min-w-0"><span className="block text-[13.5px] font-semibold">{x.t}</span><span className="block text-[12.5px] leading-relaxed text-ink-3">{x.d}</span></span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      )}
      {tab === "overview" && (
        <div className="grid gap-5 xl:grid-cols-[340px_1fr]">
          <div className="space-y-5">
            <Card className="flex flex-col items-center p-6 text-center">
              <ScoreRing score={audit.score} />
              <p className="mt-4 text-[16px] font-semibold">{audit.score >= 85 ? "Excellent" : audit.score >= 60 ? "Good, with room to grow" : "Needs attention"}</p>
              <p className="mt-1 text-[13.5px] leading-relaxed text-ink-3">
                {issues === 0 ? "Everything search engines look for is in place." : `${issues} thing${issues === 1 ? "" : "s"} to improve. Start with the red ones.`}
              </p>
              <div className="mt-5 grid w-full grid-cols-3 gap-2">
                {(["pass", "warn", "fail"] as CheckStatus[]).map((st) => (
                  <div key={st} className="rounded-xl bg-soft px-2 py-2.5">
                    <p className="text-[18px] font-semibold tabular-nums">{audit.checks.filter((c) => c.status === st).length}</p>
                    <p className="text-[11.5px] text-ink-3">{st === "pass" ? "Passed" : st === "warn" ? "To improve" : "Problems"}</p>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-5">
              <p className="text-[13px] font-semibold text-ink-3">How {doc.brand.name} appears in Google</p>
              <div className="mt-3"><GooglePreview base={liveBase} page={doc.pages[0]} title={resolvePageMeta(doc, doc.pages[0], settings).title} description={resolvePageMeta(doc, doc.pages[0], settings).description} brand={doc.brand.name} /></div>
            </Card>
          </div>
          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-4">
              <p className="text-[15px] font-semibold">Health check</p>
              <p className="mt-0.5 text-[13px] text-ink-3">Everything Google looks at, checked live as you edit. {settings.optimisedAt && `Last optimised ${new Date(settings.optimisedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}.`}</p>
            </div>
            {(["Search engines", "Pages", "Business", "Content"] as SeoCheck["group"][]).map((g) => (
              <div key={g}>
                <p className="bg-soft/60 px-5 py-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">{g}<span className="ms-2 font-normal normal-case tracking-normal">{GROUP_NOTE[g]}</span></p>
                <ul className="divide-y divide-line">
                  {audit.checks.filter((c) => c.group === g).sort((a, b) => order(a.status) - order(b.status)).map((c) => (
                    <li key={c.id} className="flex items-start gap-3 px-5 py-3.5">
                      <StatusIcon status={c.status} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-medium">{c.label}</p>
                        <p className="mt-0.5 text-[13px] leading-relaxed text-ink-3">{c.detail}</p>
                      </div>
                      {c.status !== "pass" && c.fix && <FixLink fix={c.fix} siteId={siteId} onTab={setTab} />}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === "pages" && (
        <div className="space-y-5">
          <Hint>Leave a box empty and we&apos;ll use one made from your page. Aim for the green part of each bar: long enough to be useful, short enough that Google doesn&apos;t cut it off.</Hint>
          {doc.pages.map((page) => {
            const own = (settings.pages[page.id] as SeoPage | undefined) ?? BLANK_PAGE;
            const meta = resolvePageMeta(doc, page, settings);
            const fallback = resolvePageMeta(doc, page, null);
            const home = page.slug === "";
            return (
              <Card key={page.id} className="p-5 sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <p className="text-[15.5px] font-semibold">{page.title}</p>
                    <span className="rounded-md bg-soft px-1.5 py-0.5 font-mono text-[11.5px] text-ink-3">/{page.slug}</span>
                    {meta.noindex && <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[11.5px] font-semibold text-warn">Hidden from search</span>}
                  </div>
                  <label className="inline-flex items-center gap-2 text-[13px] text-ink-2">
                    <Switch checked={!own.noindex} disabled={ro} onChange={() => setPage(page.id, { noindex: !own.noindex })} label={`Show ${page.title} in search results`} />
                    Show in search results
                  </label>
                </div>
                <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,440px)]">
                  <div className="space-y-4">
                    <Field label="Search title" count={meta.title.length} min={TITLE_MIN} max={TITLE_MAX}>
                      <Input value={own.title} disabled={ro} maxLength={70} placeholder={fallback.title} onChange={(e) => setPage(page.id, { title: e.target.value })} />
                    </Field>
                    <Field label="Search description" count={meta.description.length} min={DESC_MIN} max={DESC_MAX}>
                      <Textarea value={own.description} disabled={ro} maxLength={200} rows={3} className="min-h-20" placeholder={fallback.description} onChange={(e) => setPage(page.id, { description: e.target.value })} />
                    </Field>
                    {home && (
                      <div>
                        <Label htmlFor="kw">Main search phrase <span className="font-normal text-ink-3">(optional)</span></Label>
                        <Input id="kw" value={own.keyword} disabled={ro} maxLength={60} placeholder="e.g. plumber in Leeds" onChange={(e) => setPage(page.id, { keyword: e.target.value })} />
                        <p className="mt-1.5 text-[12.5px] text-ink-3">What would a customer type into Google to find you? The health check makes sure your home page uses it.</p>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="mb-2 text-[12.5px] font-medium text-ink-3">Google preview</p>
                    <GooglePreview base={liveBase} page={page} title={meta.title} description={meta.description} brand={doc.brand.name} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === "business" && (
        <Card className="p-5 sm:p-6">
          <p className="text-[15.5px] font-semibold">Business details</p>
          <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-ink-3">Fill in what applies. Use the same name, address and phone as on your Google Business Profile and other listings, so Google knows they&apos;re all you.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="b-type">Type of business</Label>
              <Select id="b-type" value={settings.business.type} disabled={ro} onChange={(e) => setBiz({ type: e.target.value })}>
                {BUSINESS_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Select></div>
            <TextField id="b-name" label="Business name" value={settings.business.name} ro={ro} max={120} placeholder={doc.brand.name} onChange={(v) => setBiz({ name: v })} />
            <div className="sm:col-span-2"><Label htmlFor="b-desc">Short description</Label>
              <Textarea id="b-desc" value={settings.business.description} disabled={ro} maxLength={300} rows={2} className="min-h-16" onChange={(e) => setBiz({ description: e.target.value })} /></div>
            <TextField id="b-phone" label="Phone" type="tel" value={settings.business.phone} ro={ro} max={40} onChange={(v) => setBiz({ phone: v })} />
            <TextField id="b-email" label="Email" type="email" value={settings.business.email} ro={ro} max={120} onChange={(v) => setBiz({ email: v })} />
            <TextField id="b-street" label="Street address" value={settings.business.street} ro={ro} max={160} onChange={(v) => setBiz({ street: v })} />
            <TextField id="b-city" label="Town or city" value={settings.business.city} ro={ro} max={80} onChange={(v) => setBiz({ city: v })} />
            <TextField id="b-region" label="County or region" value={settings.business.region} ro={ro} max={80} onChange={(v) => setBiz({ region: v })} />
            <TextField id="b-post" label="Postcode" value={settings.business.postcode} ro={ro} max={20} onChange={(v) => setBiz({ postcode: v })} />
            <TextField id="b-country" label="Country code" value={settings.business.country} ro={ro} max={2} placeholder="GB" onChange={(v) => setBiz({ country: v.toUpperCase() })} />
            <div><Label htmlFor="b-price">Price range</Label>
              <Select id="b-price" value={settings.business.priceRange} disabled={ro} onChange={(e) => setBiz({ priceRange: e.target.value })}>
                <option value="">Not shown</option>{["£", "££", "£££", "££££"].map((p) => <option key={p} value={p}>{p}</option>)}
              </Select></div>
            <div className="sm:col-span-2">
              <Label htmlFor="b-hours">Opening hours</Label>
              <Input id="b-hours" value={settings.business.hours} disabled={ro} maxLength={200} placeholder="Mo-Fr 09:00-17:30, Sa 10:00-16:00" onChange={(e) => setBiz({ hours: e.target.value })}
                aria-invalid={Boolean(settings.business.hours) && !validHours(settings.business.hours)} />
              {settings.business.hours && !validHours(settings.business.hours)
                ? <p className="mt-1.5 text-[12.5px] text-bad">Use day ranges and 24-hour times, like “Mo-Fr 09:00-17:30, Sa 10:00-16:00”. Days: Mo Tu We Th Fr Sa Su.</p>
                : <p className="mt-1.5 text-[12.5px] text-ink-3">Days are Mo Tu We Th Fr Sa Su, with 24-hour times. Separate different days with commas.</p>}
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="b-same">Your other profiles</Label>
              <Textarea id="b-same" value={settings.business.sameAs.join("\n")} disabled={ro} rows={3} className="min-h-20 font-mono text-[13px]"
                placeholder={"https://www.facebook.com/yourbusiness\nhttps://www.instagram.com/yourbusiness"}
                onChange={(e) => setBiz({ sameAs: e.target.value.split("\n") })} />
              <p className="mt-1.5 text-[12.5px] text-ink-3">One link per line: Facebook, Instagram, LinkedIn, Google Business Profile. This helps Google connect them to you.</p>
            </div>
          </div>
        </Card>
      )}

      {tab === "social" && (
        <div className="grid gap-5 lg:grid-cols-[1fr_420px]">
          <Card className="p-5 sm:p-6">
            <p className="text-[15.5px] font-semibold">Sharing image</p>
            <p className="mt-1 text-[13.5px] leading-relaxed text-ink-3">Shown when someone shares your website on WhatsApp, Facebook, LinkedIn or X. Pick one of your images.</p>
            <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {siteImages(doc, null).slice(0, 12).map((im) => (
                <button key={im.src} type="button" disabled={ro} onClick={() => setSocial({ image: im.src })} aria-pressed={settings.social.image === im.src}
                  className={cn("relative aspect-[1.6] overflow-hidden rounded-lg bg-soft ring-2 transition", settings.social.image === im.src ? "ring-accent" : "ring-transparent hover:ring-line-2")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={im.src} alt={im.alt || im.context || "Website image"} className="size-full object-cover" loading="lazy" />
                  {settings.social.image === im.src && <span className="absolute end-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-accent text-white"><Check className="size-3" strokeWidth={3} /></span>}
                </button>
              ))}
            </div>
            <div className="mt-5"><Label htmlFor="s-img">Or an image address</Label>
              <Input id="s-img" type="url" value={settings.social.image} disabled={ro} maxLength={600} placeholder="https://…" onChange={(e) => setSocial({ image: e.target.value })} /></div>
            <div className="mt-4"><Label htmlFor="s-x">X (Twitter) username <span className="font-normal text-ink-3">(optional)</span></Label>
              <Input id="s-x" value={settings.social.twitter} disabled={ro} maxLength={16} placeholder="yourbusiness" onChange={(e) => setSocial({ twitter: e.target.value.replace(/^@/, "") })} /></div>
          </Card>
          <div>
            <p className="mb-2 text-[12.5px] font-medium text-ink-3">Preview</p>
            <div className="overflow-hidden rounded-2xl bg-panel shadow-card ring-1 ring-ink/[.05]">
              <div className="aspect-[1.91] bg-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {settings.social.image ? <img src={settings.social.image} alt="" className="size-full object-cover" /> : <div className="flex size-full items-center justify-center text-[13px] text-ink-3">No image</div>}
              </div>
              <div className="border-t border-line bg-soft/50 px-4 py-3">
                <p className="truncate text-[11.5px] uppercase tracking-wide text-ink-3">{hostOf(liveBase)}</p>
                <p className="mt-0.5 truncate text-[14.5px] font-semibold">{resolvePageMeta(doc, doc.pages[0], settings).title}</p>
                <p className="mt-0.5 line-clamp-2 text-[13px] text-ink-3">{resolvePageMeta(doc, doc.pages[0], settings).description}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "images" && (
        <Card className="overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <p className="text-[15.5px] font-semibold">Image descriptions</p>
            <p className="mt-0.5 max-w-2xl text-[13.5px] leading-relaxed text-ink-3">A short description of each picture (alt text). Google Images uses it to list your photos, and screen readers read it aloud.</p>
          </div>
          {siteImages(doc, null).length === 0 ? <p className="px-5 py-10 text-center text-[14px] text-ink-3">This website has no images yet.</p> : (
            <ul className="divide-y divide-line">
              {siteImages(doc, null).map((im) => {
                const value = settings.images[im.src] ?? "";
                const missing = !value && !im.alt;
                return (
                  <li key={im.src} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={im.src} alt="" className="h-16 w-24 shrink-0 rounded-lg bg-soft object-cover" loading="lazy" />
                    <div className="min-w-0 flex-1">
                      <p className="mb-1.5 truncate text-[12.5px] text-ink-3">{im.page}{im.context && ` · ${im.context}`}</p>
                      <Input value={value} disabled={ro} maxLength={200} aria-label={`Description for image on ${im.page}`} placeholder={im.alt || "Describe what's in the picture"} onChange={(e) => setAlt(im.src, e.target.value)}
                        className={missing ? "border-warn/50" : undefined} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}

      {tab === "search" && (
        <div className="space-y-5">
          <Card className="divide-y divide-line">
            <Row title="Let search engines list this website" text="Switch off while you're still working on it, and nothing will appear in Google.">
              <Switch checked={settings.search.indexing} disabled={ro} onChange={() => setSearch({ indexing: !settings.search.indexing })} label="Let search engines list this website" />
            </Row>
            <Row title="Sitemap" text={settings.search.sitemap ? "A list of every page, kept up to date automatically. Submit it in Google Search Console." : "Switched off."}
              extra={settings.search.sitemap && published ? <a href={`${liveBase}/sitemap.xml`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 break-all font-mono text-[12.5px] text-accent hover:underline">{liveBase}/sitemap.xml<ExternalLink className="size-3 shrink-0" /></a> : null}>
              <Switch checked={settings.search.sitemap} disabled={ro} onChange={() => setSearch({ sitemap: !settings.search.sitemap })} label="Publish a sitemap" />
            </Row>
          </Card>
          <Card className="p-5 sm:p-6">
            <p className="text-[15.5px] font-semibold">Connect Google and Bing</p>
            <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-ink-3">Prove you own the website so you can see what people search to find you. In Google Search Console, add your website address, choose <strong className="font-semibold text-ink-2">HTML tag</strong>, and paste the tag or just its code here. Then save.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <TextField id="v-google" label="Google verification code" value={settings.search.google} ro={ro} max={300} placeholder={'<meta name="google-site-verification" …>'} onChange={(v) => setSearch({ google: v })} mono />
              <TextField id="v-bing" label="Bing verification code" value={settings.search.bing} ro={ro} max={300} placeholder={'<meta name="msvalidate.01" …>'} onChange={(v) => setSearch({ bing: v })} mono />
            </div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
              <a href="https://search.google.com/search-console" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-accent hover:underline">Open Google Search Console<ExternalLink className="size-3" /></a>
              <a href="https://www.bing.com/webmasters" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-accent hover:underline">Open Bing Webmaster Tools<ExternalLink className="size-3" /></a>
            </div>
          </Card>
          {editable && (
            <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div><p className="text-[15px] font-semibold">Remove SEO Booster</p><p className="mt-0.5 text-[13.5px] text-ink-3">Deletes these settings. Your pages go back to their basic titles.</p></div>
              <Button variant="secondary" className="text-bad" disabled={pending} onClick={remove}>{busy === "remove" ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}Remove app</Button>
            </Card>
          )}
        </div>
      )}

      {/* Save bar */}
      {editable && dirty && (
        <div className="sticky bottom-4 z-20 mt-6 flex items-center justify-between gap-3 rounded-2xl bg-frame px-4 py-3 text-white shadow-pop sm:px-5">
          <p className="text-[13.5px] font-medium"><span className="me-2 inline-block size-2 rounded-full bg-[#f59e0b]" />Unsaved changes</p>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" className="text-white/70 hover:bg-white/10 hover:text-white" disabled={pending} onClick={() => setSettings(JSON.parse(saved))}>Discard</Button>
            <Button size="sm" variant="primary" disabled={pending} onClick={save}>{busy === "save" && <Loader2 className="size-3.5 animate-spin" />}Save changes</Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ pieces

const order = (s: CheckStatus) => (s === "fail" ? 0 : s === "warn" ? 1 : 2);

function StatusIcon({ status }: { status: CheckStatus }) {
  if (status === "pass") return <CircleCheck className="mt-0.5 size-[18px] shrink-0 text-good" aria-label="Passed" />;
  if (status === "warn") return <AlertTriangle className="mt-0.5 size-[18px] shrink-0 text-[#f59e0b]" aria-label="Could be better" />;
  return <span className="mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full bg-bad text-white" aria-label="Problem"><X className="size-3" strokeWidth={3} /></span>;
}

function FixLink({ fix, siteId, onTab }: { fix: NonNullable<SeoCheck["fix"]>; siteId: string; onTab: (t: Tab) => void }) {
  const cls = "inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] font-semibold text-accent hover:bg-accent-soft";
  if (fix === "publish") return <Link href={`/app/edit/${siteId}`} className={cls}>Publish<ArrowRight className="size-3" /></Link>;
  if (fix === "domain") return <Link href={`/app/hosting/${siteId}?tab=domains`} className={cls}>Add domain<ArrowRight className="size-3" /></Link>;
  return <button type="button" onClick={() => onTab(fix)} className={cls}>Fix<ArrowRight className="size-3" /></button>;
}

function hostOf(url: string) {
  try { return new URL(url).host; } catch { return url; }
}

function GooglePreview({ base, page, title, description, brand }: { base: string; page: Page; title: string; description: string; brand: string }) {
  const url = pageUrl(base, page);
  let crumbs = url;
  try { const u = new URL(url); crumbs = [u.host, ...u.pathname.split("/").filter(Boolean)].join(" › "); } catch {}
  return (
    <div className="theme-light rounded-xl bg-white p-4 ring-1 ring-line" style={{ fontFamily: "arial, sans-serif" }}>
      <div className="flex items-center gap-2.5">
        <span className="flex size-7 items-center justify-center rounded-full bg-soft text-[12px] font-bold text-ink-2 ring-1 ring-line">{brand.slice(0, 1).toUpperCase()}</span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[13.5px] text-[#202124]">{brand}</p>
          <p className="truncate text-[12px] text-[#4d5156]">{crumbs}</p>
        </div>
      </div>
      <p className="mt-2 line-clamp-1 text-[19px] leading-snug text-[#1a0dab]">{title.length > TITLE_MAX + 2 ? title.slice(0, TITLE_MAX) + " …" : title}</p>
      <p className="mt-1 line-clamp-2 text-[13.5px] leading-[1.55] text-[#4d5156]">{description.length > DESC_MAX ? description.slice(0, DESC_MAX - 3) + " …" : description}</p>
    </div>
  );
}

function Field({ label, count, min, max, children }: { label: string; count: number; min: number; max: number; children: ReactNode }) {
  const tone = count === 0 ? "text-ink-3" : count < min || count > max ? "text-warn" : "text-good";
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[13px] font-medium text-ink-2">{label}</span>
        <span className={cn("text-[12px] font-medium tabular-nums", tone)}>{count} / {max}{count > 0 && count < min && ` · aim for ${min}+`}</span>
      </div>
      {children}
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink/[.06]">
        <div className={cn("h-full rounded-full transition-all", count < min ? "bg-[#f59e0b]" : count > max ? "bg-bad" : "bg-good")} style={{ width: `${Math.min(100, (count / max) * 100)}%` }} />
      </div>
    </div>
  );
}

function TextField({ id, label, value, onChange, ro, max, placeholder, type = "text", mono }: { id: string; label: string; value: string; onChange: (v: string) => void; ro: boolean; max: number; placeholder?: string; type?: string; mono?: boolean }) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value} disabled={ro} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={mono ? "font-mono text-[13px]" : undefined} />
    </div>
  );
}

function Row({ title, text, extra, children }: { title: string; text: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6 p-5 sm:p-6">
      <div className="min-w-0"><p className="text-[15px] font-semibold">{title}</p><p className="mt-0.5 text-[13.5px] leading-relaxed text-ink-3">{text}</p>{extra}</div>
      <div className="pt-0.5">{children}</div>
    </div>
  );
}

function Explain({ what, why }: { what: string; why: string }) {
  return (
    <div className="mb-5 grid gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line sm:grid-cols-2">
      <div className="bg-panel p-4 sm:p-5"><p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-3">What is this?</p><p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{what}</p></div>
      <div className="bg-panel p-4 sm:p-5"><p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">What it does for you</p><p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-2">{why}</p></div>
    </div>
  );
}

function Hint({ children }: { children: ReactNode }) {
  return <p className="flex items-center gap-2 text-[13.5px] text-ink-3"><Sparkles className="size-4 shrink-0 text-accent" />{children}</p>;
}

function Switch({ checked, onChange, disabled, label }: { checked: boolean; onChange: () => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={onChange}
      className={cn("relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50",
        checked ? "bg-accent" : "bg-ink/15")}>
      <span className={cn("inline-block size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,.25)] transition-transform", checked ? "translate-x-[18px] rtl:-translate-x-[18px]" : "translate-x-0.5")} />
    </button>
  );
}
