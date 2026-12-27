"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Check, ExternalLink, Globe, Lock, Maximize2, Monitor, PenLine, Rocket, Smartphone, Sparkles, Undo2, Wand2 } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import type { ChatCard } from "@/lib/employees/chat";
import { cn } from "@/lib/utils";

/** Runs one of Maxxe's card buttons on the server and puts the answer in the chat. */
export type ChatAct = (action: "build" | "theme" | "undo" | "publish", body: Record<string, string>) => Promise<boolean>;

const SITES_DOMAIN = process.env.NEXT_PUBLIC_SITES_DOMAIN || "caspa.website";
const address = (slug: string) => (slug ? `${slug}.${SITES_DOMAIN}` : "your-website");

/* ------------------------------------------------------------------ a little burst of sparkles */

function Burst({ n = 18 }: { n?: number }) {
  const colours = ["#6c47ff", "#a594ff", "#f59e0b", "#ec4899", "#10b981", "#a855f7"];
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-visible">
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const r = 120 + ((i * 37) % 90);
        return (
          <span key={i} className="chat-burst absolute left-1/2 top-1/2 size-2.5 rounded-[3px]"
            style={{ background: colours[i % colours.length], "--bx": `${Math.cos(a) * r}px`, "--by": `${Math.sin(a) * r}px`, "--br": `${(i * 47) % 360}deg`, animationDelay: `${(i % 4) * 40}ms` } as CSSProperties} />
        );
      })}
    </span>
  );
}

/* ------------------------------------------------------------------ the website, live in the chat */

/** The website in a browser (or phone) frame. It's the real draft: scroll it, click around. */
export function SiteFrame({ siteId, slug, rev, sweep }: { siteId: string; slug: string; rev?: number; sweep?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [phone, setPhone] = useState(false);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const src = `/preview/${siteId}${rev ? `?v=${rev}` : ""}`;
  const desk = { width: 1280, height: 820 };
  const scale = w ? w / desk.width : 0;
  return (
    <div className="overflow-hidden rounded-[18px] bg-panel shadow-[0_24px_60px_-24px_rgba(17,24,39,.45)] ring-1 ring-line">
      <div className="flex items-center gap-2 border-b border-line bg-soft/70 px-3 py-2">
        <span className="hidden gap-1.5 sm:flex">{["#ff5f57", "#febc2e", "#28c840"].map((c) => <span key={c} className="size-2.5 rounded-full" style={{ background: c }} />)}</span>
        <span className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-panel px-3 py-1 text-[12px] font-medium text-ink-3 ring-1 ring-line">
          <Lock className="size-3 shrink-0" /><span className="truncate">{address(slug)}</span>
        </span>
        <span className="flex rounded-full bg-panel p-0.5 ring-1 ring-line" role="group" aria-label="Preview size">
          <button type="button" onClick={() => setPhone(false)} aria-pressed={!phone} title="Computer" className={cn("flex size-7 items-center justify-center rounded-full transition", !phone ? "bg-accent text-white" : "text-ink-3 hover:text-ink")}><Monitor className="size-3.5" /><span className="sr-only">Computer</span></button>
          <button type="button" onClick={() => setPhone(true)} aria-pressed={phone} title="Phone" className={cn("flex size-7 items-center justify-center rounded-full transition", phone ? "bg-accent text-white" : "text-ink-3 hover:text-ink")}><Smartphone className="size-3.5" /><span className="sr-only">Phone</span></button>
        </span>
        <a href={src} target="_blank" rel="noopener" title="Open full screen" className="flex size-7 items-center justify-center rounded-full text-ink-3 transition hover:bg-panel hover:text-ink"><Maximize2 className="size-3.5" /><span className="sr-only">Open full screen</span></a>
      </div>
      <div ref={box} className={cn("relative w-full overflow-hidden", phone && "flex justify-center bg-[radial-gradient(circle_at_50%_30%,#e0ecff,#f5f7fb)] py-5 dark:bg-[radial-gradient(circle_at_50%_30%,#1e293b,#0b1120)]")}
        style={{ height: phone ? 560 : scale ? desk.height * scale : 300 }}>
        {!loaded && <div className="absolute inset-0 animate-pulse bg-soft" />}
        {phone ? (
          <div className="relative h-[520px] w-[256px] overflow-hidden rounded-[34px] bg-black p-[7px] shadow-2xl">
            <div className="absolute left-1/2 top-2.5 z-10 h-4 w-20 -translate-x-1/2 rounded-full bg-black" />
            <div className="h-full w-full overflow-hidden rounded-[28px] bg-white">
              <iframe key={`p${src}`} src={src} title="Your website on a phone" onLoad={() => setLoaded(true)} className="origin-top-left border-0" style={{ width: 375, height: 506 / (242 / 375), transform: `scale(${242 / 375})` }} />
            </div>
          </div>
        ) : scale > 0 && (
          <iframe key={`d${src}`} src={src} title="Your website" onLoad={() => setLoaded(true)} className="absolute left-0 top-0 origin-top-left border-0" style={{ width: desk.width, height: desk.height, transform: `scale(${scale})` }} />
        )}
        {sweep && loaded && <span aria-hidden className="chat-sweep pointer-events-none absolute inset-0" />}
      </div>
    </div>
  );
}

function SiteButtons({ siteId, act, extra }: { siteId: string; act: ChatAct; extra?: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  const btn = "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold transition disabled:opacity-50";
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" disabled={busy} onClick={async () => { setBusy(true); await act("publish", { siteId }); setBusy(false); }}
        className={cn(btn, "bg-accent text-white shadow-[0_8px_20px_-8px_rgba(108,71,255,.7)] hover:bg-accent-strong")}><Rocket className="size-4" />{busy ? "Publishing…" : "Publish"}</button>
      <Link href={`/app/edit/${siteId}`} className={cn(btn, "bg-soft text-ink hover:bg-black/[.06]")}><PenLine className="size-4" />Edit it myself</Link>
      {extra}
      <Link href="/app/website" className={cn(btn, "bg-soft text-ink hover:bg-black/[.06]")}><Globe className="size-4" />Dashboard</Link>
    </div>
  );
}

/** The website after a change (or when asked to see it): live preview, what changed, Undo. */
export function SiteCard({ card, msgId, act }: { card: Extract<ChatCard, { type: "site" }>; msgId: string; act: ChatAct }) {
  const [busy, setBusy] = useState(false);
  const fresh = !!card.changes?.length && !card.undone;
  return (
    <div className="w-full animate-fade-up">
      <SiteFrame siteId={card.siteId} slug={card.slug} rev={card.rev} sweep={fresh} />
      {card.changes?.length ? (
        <ul className={cn("mt-3 space-y-1.5 rounded-2xl bg-soft/70 p-3", card.undone && "opacity-50")}>
          {card.changes.map((c, i) => (
            <li key={i} className="chat-rise flex items-start gap-2 text-[13.5px]" style={{ animationDelay: `${300 + i * 160}ms` }}>
              <span className="mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full bg-good text-white"><Check className="size-3" strokeWidth={3} /></span>
              <span className={cn(card.undone && "line-through")}>{c}</span>
            </li>
          ))}
          {card.undone && <li className="text-[12.5px] font-semibold text-ink-3">Undone</li>}
        </ul>
      ) : null}
      <SiteButtons siteId={card.siteId} act={act} extra={card.undo && !card.undone ? (
        <button type="button" disabled={busy} onClick={async () => { setBusy(true); await act("undo", { id: msgId }); setBusy(false); }}
          className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3.5 py-2 text-[13px] font-semibold text-ink transition hover:bg-black/[.06] disabled:opacity-50"><Undo2 className="size-4" />{busy ? "Undoing…" : "Undo"}</button>
      ) : undefined} />
    </div>
  );
}

/* ------------------------------------------------------------------ building a website, live */

const STEPS = ["Reading about your business", "Choosing colours and fonts", "Writing your pages", "Picking the perfect photos", "Adding your contact form", "Checking it looks great on phones"];
const STEP_MS = 1150;

/** The website being built: steps ticking off while the page assembles, then the reveal. */
export function BuildCard({ card, msgId, act }: { card: Extract<ChatCard, { type: "build" }>; msgId: string; act: ChatAct }) {
  const working = card.state === "pending" || card.state === "building";
  const [step, setStep] = useState(working ? 0 : STEPS.length);
  const [shown, setShown] = useState(!working);
  // Only celebrate a build that finished while the owner watched, not every time the chat loads.
  const [watched] = useState(working);
  const started = useRef(false);
  const t0 = useRef(0);

  // Start the build (once). The server makes sure only one build ever runs for this card.
  useEffect(() => {
    if (card.state !== "pending" || started.current) return;
    started.current = true;
    t0.current = Date.now();
    void act("build", { id: msgId });
  }, [card.state, msgId, act]);

  // Tick through the steps while it works; when it's done, finish the list, then reveal.
  useEffect(() => {
    if (shown) return;
    if (!working) {
      const left = Math.max(0, STEPS.length - step);
      const t = setTimeout(() => { setStep(STEPS.length); setShown(true); }, Math.min(1800, 250 + left * 260));
      return () => clearTimeout(t);
    }
    const t = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), STEP_MS);
    return () => clearInterval(t);
  }, [working, shown, step]);

  if (card.state === "failed") return (
    <div className="rounded-2xl bg-red-50 p-4 text-[14px] text-red-900 ring-1 ring-red-200 dark:bg-red-950/40 dark:text-red-200">
      <p className="font-semibold">I couldn&apos;t build it this time.</p>
      <p className="mt-1">{card.error}</p>
      <Link href={card.prompt ? `/app/create?prompt=${encodeURIComponent(card.prompt)}` : "/app/templates"} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-white"><Wand2 className="size-4" />Try the website builder</Link>
    </div>
  );

  if (shown && card.siteId) return (
    <div className="relative w-full">
      <div className={cn("relative", watched && "chat-reveal")}>
        {watched && <Burst />}
        <p className="mb-2 flex items-center gap-1.5 text-[15px] font-bold"><Sparkles className="size-4 text-amber-500" />{card.name ? `${card.name} is ready` : "Your website is ready"}</p>
        <SiteFrame siteId={card.siteId} slug={card.slug ?? ""} />
      </div>
      <SiteButtons siteId={card.siteId} act={act} />
    </div>
  );

  const pct = Math.round(((step + (working ? 0.5 : 1)) / STEPS.length) * 100);
  return (
    <div className="w-full overflow-hidden rounded-[22px] bg-gradient-to-br from-[#eff5ff] via-panel to-[#f5f0ff] p-4 ring-1 ring-[#6c47ff]/15 dark:from-[#0f1a33] dark:to-[#1a1233] sm:p-5" role="status" aria-label="Building your website">
      <div className="flex items-center gap-3">
        <EmployeeAvatar id="maxxe" mood="working" className="size-14 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold">Building your website…</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/[.06] dark:bg-white/10">
            <div className="chat-bar h-full rounded-full bg-gradient-to-r from-[#6c47ff] via-[#8b5cf6] to-[#ec4899] transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_1.15fr]">
        <ol className="space-y-2">
          {STEPS.map((s, i) => (
            <li key={s} className={cn("flex items-center gap-2 text-[13.5px] transition-all duration-500", i > step ? "opacity-35" : "opacity-100")}>
              <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full transition", i < step ? "bg-good text-white" : i === step ? "bg-accent/15" : "bg-black/[.06] dark:bg-white/10")}>
                {i < step ? <Check className="size-3" strokeWidth={3} /> : i === step ? <span className="size-2 animate-ping rounded-full bg-accent" /> : null}
              </span>
              <span className={cn(i === step && "font-semibold")}>{s}</span>
            </li>
          ))}
        </ol>
        {/* The page putting itself together */}
        <div aria-hidden className="overflow-hidden rounded-xl bg-panel shadow-card ring-1 ring-line">
          <div className="flex items-center gap-1 border-b border-line px-2.5 py-1.5">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 rounded-full bg-line" />)}<span className="ms-2 h-2 flex-1 rounded-full bg-soft" /></div>
          <div className="space-y-2 p-2.5">
            <div className={cn("flex items-center justify-between transition-all duration-500", step >= 1 ? "opacity-100" : "opacity-0")}><span className="h-2 w-12 rounded-full bg-accent/60" /><span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-6 rounded-full bg-soft" />)}</span></div>
            <div className={cn("chat-shimmer relative h-20 overflow-hidden rounded-lg transition-all duration-700", step >= 2 ? "scale-100 opacity-100" : "scale-95 opacity-0")} style={{ background: "linear-gradient(135deg, #6c47ff, #8b5cf6)" }}>
              <span className="absolute left-3 top-4 h-2.5 w-28 rounded-full bg-white/80" /><span className="absolute left-3 top-8 h-1.5 w-20 rounded-full bg-white/55" />
              <span className="absolute bottom-3 left-3 h-4 w-14 rounded-full bg-white" />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className={cn("rounded-md bg-soft p-1.5 transition-all duration-500", step >= 3 ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0")} style={{ transitionDelay: `${i * 120}ms` }}>
                  <div className="h-8 rounded bg-gradient-to-br from-amber-200 to-rose-200 dark:from-amber-700/60 dark:to-rose-700/60" /><div className="mt-1 h-1 w-3/4 rounded-full bg-line" />
                </div>
              ))}
            </div>
            <div className={cn("flex gap-1.5 transition-all duration-500", step >= 4 ? "opacity-100" : "opacity-0")}><span className="h-4 flex-1 rounded bg-soft" /><span className="h-4 w-10 rounded bg-accent/70" /></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ themes to try */

export function ThemesCard({ card, act }: { card: Extract<ChatCard, { type: "themes" }>; act: ChatAct }) {
  const [busy, setBusy] = useState("");
  return (
    <div className="-mx-4 w-[calc(100%+2rem)] sm:mx-0 sm:w-full">
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 pt-1 [scrollbar-width:thin] sm:px-0">
        {card.themes.map((t, i) => (
          <div key={t.id} className="chat-rise group w-[210px] shrink-0 snap-start overflow-hidden rounded-[18px] bg-panel shadow-card ring-1 ring-line" style={{ animationDelay: `${i * 90}ms` }}>
            <div className="relative h-[150px] overflow-hidden bg-soft">
              <iframe src={`/preview/theme/${t.id}`} title={t.name} loading="lazy" tabIndex={-1} aria-hidden
                className="pointer-events-none absolute left-0 top-0 origin-top-left border-0 transition-transform duration-[2500ms] ease-in-out group-hover:-translate-y-[120px]"
                style={{ width: 1280, height: 1600, transform: `scale(${210 / 1280})` }} />
            </div>
            <div className="p-3">
              <p className="truncate text-[14px] font-bold">{t.name}</p>
              <p className="truncate text-[12px] text-ink-3">{t.style}</p>
              <div className="mt-2.5 flex gap-1.5">
                <button type="button" disabled={!!busy} onClick={async () => { setBusy(t.id); await act("theme", { theme: t.id }); setBusy(""); }}
                  className="flex-1 rounded-full bg-accent px-3 py-1.5 text-[12.5px] font-semibold text-white transition hover:bg-accent-strong disabled:opacity-50">
                  {busy === t.id ? (card.hasSite ? "Trying…" : "Starting…") : card.hasSite ? "Try it" : "Use this"}
                </button>
                <a href={`/preview/theme/${t.id}`} target="_blank" rel="noopener" title="Look around" className="flex size-8 items-center justify-center rounded-full bg-soft text-ink-3 transition hover:text-ink"><ExternalLink className="size-3.5" /><span className="sr-only">{`Look around ${t.name}`}</span></a>
              </div>
            </div>
          </div>
        ))}
        <Link href="/app/templates" className="flex w-[150px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-[18px] bg-soft p-4 text-center text-[13.5px] font-semibold text-ink-2 ring-1 ring-line transition hover:text-accent">
          <Sparkles className="size-5" />See all themes
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ while Maxxe works on the website */

export function WorkingCard({ what }: { what: "edit" | "look" | "show" | "create" }) {
  const lines = what === "edit" ? ["Reading your website", "Making the change", "Checking it looks right"] : what === "create" ? ["Reading what you said", "Getting ready to build"] : ["Getting your website", "Making it look good"];
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((n) => Math.min(lines.length - 1, n + 1)), 1600); return () => clearInterval(t); }, [lines.length]);
  return (
    <div className="mt-3 flex items-center gap-3 rounded-[20px] rounded-bl-md bg-gradient-to-r from-[#eff5ff] to-panel px-3 py-2.5 ring-1 ring-[#6c47ff]/15 dark:from-[#0f1a33]" role="status">
      <EmployeeAvatar id="maxxe" mood="working" className="size-10 shrink-0" />
      <div className="min-w-0">
        <p key={i} className="animate-fade-up text-[14px] font-semibold">{lines[i]}…</p>
        <div className="chat-shimmer relative mt-1.5 h-1.5 w-40 overflow-hidden rounded-full bg-accent/20" />
      </div>
    </div>
  );
}
