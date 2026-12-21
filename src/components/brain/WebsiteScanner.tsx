"use client";
// Morgan reads the owner's website. While he works, a browser window shows the real page rebuilt from
// what he read (its headings, words and photos), a scan line sweeps down it, and everything he finds
// lights up and drops into the list beside it. Then it's saved to the brain under "From your website".
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowRight, AtSign, Building2, Check, CircleHelp, Clock, Globe, Lock, MapPin, Phone, RotateCcw, ScanSearch, Share2, Sparkles, Tag, Wrench } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { scanWebsite, type ScanPreview } from "@/app/actions/brain";
import type { BrainEntry } from "@/lib/brain";
import type { Finding, FindingKind } from "@/lib/brain-scan";
import { cn } from "@/lib/utils";

const KIND: Record<FindingKind, { label: string; icon: typeof Tag; tone: string }> = {
  name: { label: "Business name", icon: Building2, tone: "text-violet-600 bg-violet-500/10 dark:text-violet-300" },
  about: { label: "About you", icon: Sparkles, tone: "text-fuchsia-600 bg-fuchsia-500/10 dark:text-fuchsia-300" },
  service: { label: "Service", icon: Wrench, tone: "text-sky-600 bg-sky-500/10 dark:text-sky-300" },
  price: { label: "Price", icon: Tag, tone: "text-emerald-600 bg-emerald-500/10 dark:text-emerald-300" },
  hours: { label: "Opening hours", icon: Clock, tone: "text-amber-600 bg-amber-500/10 dark:text-amber-300" },
  phone: { label: "Phone", icon: Phone, tone: "text-teal-600 bg-teal-500/10 dark:text-teal-300" },
  email: { label: "Email", icon: AtSign, tone: "text-teal-600 bg-teal-500/10 dark:text-teal-300" },
  address: { label: "Address", icon: MapPin, tone: "text-rose-600 bg-rose-500/10 dark:text-rose-300" },
  faq: { label: "Customer question", icon: CircleHelp, tone: "text-indigo-600 bg-indigo-500/10 dark:text-indigo-300" },
  social: { label: "Social media", icon: Share2, tone: "text-pink-600 bg-pink-500/10 dark:text-pink-300" },
};

type Phase = "idle" | "fetching" | "reveal" | "done";
type Result = { pages: ScanPreview[]; findings: Finding[]; saved: number };

const host = (u: string) => { try { return new URL(/^https?:\/\//i.test(u) ? u : `https://${u}`).hostname.replace(/^www\./, ""); } catch { return u; } };
const path = (u: string) => { try { return new URL(u).pathname.replace(/\/$/, "") || "/"; } catch { return "/"; } };
const STEP_MS = 520;

export function WebsiteScanner({ siteId, defaultUrl, autoUrl, onSaved, onSee }: {
  siteId: string | null;
  defaultUrl: string;
  /** Start straight away with this address (from Home). */
  autoUrl?: string;
  onSaved: (notes: BrainEntry[], replaced: string[]) => void;
  onSee: () => void;
}) {
  const [url, setUrl] = useState(autoUrl || defaultUrl);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState(0);
  const [, start] = useTransition();
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const beam = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const started = useRef(false);

  const run = (raw: string) => {
    if (!raw.trim()) { setError("Type your web address first, like yourbusiness.co.uk"); return; }
    setError(""); setResult(null); setStep(0); setStatus(0); setPhase("fetching");
    start(async () => {
      const r = await scanWebsite({ url: raw, siteId });
      if (!r.ok) { setPhase("idle"); setError(r.error); return; }
      onSaved(r.notes, r.replaced);
      if (autoUrl && typeof window !== "undefined") window.history.replaceState(null, "", window.location.pathname);
      const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setResult({ pages: r.pages, findings: r.findings, saved: r.notes.length });
      setStep(still ? Math.max(0, r.findings.length - 1) : 0);
      setPhase(still || !r.findings.length ? "done" : "reveal");
    });
  };

  // From Home: the address is already typed, so start (just after the page appears).
  useEffect(() => {
    if (!autoUrl || started.current) return;
    started.current = true;
    const t = setTimeout(() => run(autoUrl), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, [autoUrl]);

  // While the website is being fetched, say what's happening.
  useEffect(() => {
    if (phase !== "fetching") return;
    const t = setInterval(() => setStatus((s) => s + 1), 1500);
    return () => clearInterval(t);
  }, [phase]);

  // One finding at a time, then done.
  useEffect(() => {
    if (phase !== "reveal" || !result) return;
    const last = step >= result.findings.length - 1;
    const t = setTimeout(() => (last ? setPhase("done") : setStep((s) => s + 1)), last ? 1100 : STEP_MS);
    return () => clearTimeout(t);
  }, [phase, step, result]);

  const now = result?.findings[step] ?? null;
  const pageIdx = now?.page ?? 0;
  const page = result?.pages[pageIdx] ?? null;
  const shown = useMemo(() => (result ? result.findings.slice(0, phase === "done" ? result.findings.length : step + 1) : []), [result, step, phase]);
  const lit = useMemo(() => new Set(shown.filter((f) => f.page === pageIdx).map((f) => f.block)), [shown, pageIdx]);

  // Keep the block being read in view, with the scan line on it. (DOM only: no re-render needed.)
  useEffect(() => {
    if (!stage.current || !sheet.current || !beam.current || !now || phase === "fetching") return;
    const el = sheet.current.querySelector<HTMLElement>(`[data-block="${now.block}"]`);
    if (!el) return;
    const view = stage.current.clientHeight;
    const max = Math.max(0, sheet.current.scrollHeight - view);
    const offset = Math.min(max, Math.max(0, el.offsetTop - view * 0.38));
    sheet.current.style.transform = `translateY(${-offset}px)`;
    beam.current.style.top = `${el.offsetTop - offset + el.offsetHeight / 2}px`;
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [now, phase, pageIdx]);

  const STATUS = [
    `Opening ${host(url)}…`, "Reading your home page…", "Looking for your services and prices…",
    "Finding opening hours and contact details…", "Reading your other pages…", "Almost there…",
  ];
  const busy = phase === "fetching" || phase === "reveal";

  return (
    <section id="scan" className="scroll-mt-24 overflow-hidden rounded-[24px] bg-panel shadow-card">
      {/* Ask for the address */}
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
        <EmployeeAvatar id="caspa" mood={phase === "fetching" || phase === "reveal" ? "working" : phase === "done" ? "happy" : "idle"} className="size-16 sm:size-20" />
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-semibold tracking-[-0.01em]">{phase === "done" ? "Morgan has read your website" : "Let Morgan read your website"}</p>
          <p className="mt-1 max-w-2xl text-[14px] leading-relaxed text-ink-3">
            {phase === "done"
              ? "Everything he found is saved in your business brain under From your website. Your team uses it in every reply, post and email."
              : "Add your web address and Morgan reads it for you: your services, prices, opening hours, contact details and customer questions. It takes about 20 seconds."}
          </p>
          <form className="mt-4 flex max-w-xl flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); run(url); }}>
            <label className="relative flex-1">
              <span className="sr-only">Your web address</span>
              <Globe className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
              <input value={url} onChange={(e) => setUrl(e.target.value)} disabled={busy} inputMode="url" autoComplete="url" spellCheck={false}
                placeholder="yourbusiness.co.uk" className="h-11 w-full rounded-xl bg-soft ps-10 pe-3 text-[14.5px] outline-none ring-1 ring-inset ring-line transition placeholder:text-ink-3 focus:bg-panel focus:ring-2 focus:ring-accent disabled:opacity-70" />
            </label>
            <button type="submit" disabled={busy}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-ink px-5 text-[14.5px] font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-70">
              {phase === "done" ? <><RotateCcw className="size-4" />Scan again</> : <><ScanSearch className="size-4" />{busy ? "Scanning…" : "Scan my website"}</>}
            </button>
          </form>
          {error && <p role="alert" className="mt-2 text-[13px] font-medium text-bad">{error}</p>}
          {phase === "idle" && !error && <p className="mt-2 text-[12.5px] text-ink-3">Work Office App only reads public pages. Nothing on your website changes.</p>}
        </div>
      </div>

      {/* The scanner */}
      {phase !== "idle" && (
        <div className="grid gap-4 border-t border-line/70 bg-soft/50 p-4 sm:p-6 lg:grid-cols-[1.45fr_1fr]">
          {/* Browser window with the page being read */}
          <div className="theme-light overflow-hidden rounded-2xl bg-white shadow-[0_24px_60px_-28px_rgba(40,20,90,.45),0_0_0_1px_rgba(9,9,11,.08)]">
            <div className="flex items-center gap-3 border-b border-zinc-200 bg-zinc-50 px-3.5 py-2.5">
              <span className="flex gap-1.5" aria-hidden><i className="size-2.5 rounded-full bg-[#ff5f57]" /><i className="size-2.5 rounded-full bg-[#febc2e]" /><i className="size-2.5 rounded-full bg-[#28c840]" /></span>
              <span className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[12px] text-zinc-500 ring-1 ring-zinc-200">
                <Lock className="size-3 shrink-0 text-emerald-600" />
                <span className="truncate">{host(page?.url ?? url)}<span className="text-zinc-400">{page && path(page.url) !== "/" ? path(page.url) : ""}</span></span>
              </span>
            </div>
            {result && result.pages.length > 1 && (
              <div className="flex gap-1 overflow-x-auto border-b border-zinc-100 px-3 py-1.5 [scrollbar-width:none]">
                {result.pages.map((p, i) => (
                  <span key={p.url} className={cn("shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium capitalize transition", i === pageIdx ? "bg-violet-600 text-white" : i < pageIdx || phase === "done" ? "bg-zinc-100 text-zinc-600" : "text-zinc-400")}>
                    {i === 0 ? "Home" : path(p.url).split("/").pop()?.replace(/[-_]/g, " ")}
                  </span>
                ))}
              </div>
            )}
            <div ref={stage} className="relative h-[340px] overflow-hidden sm:h-[400px]">
              {/* Grid and corner marks: it's a scanner */}
              <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] bg-[linear-gradient(rgba(124,58,237,.05)_1px,transparent_1px),linear-gradient(90deg,rgba(124,58,237,.05)_1px,transparent_1px)] bg-[size:24px_24px]" />
              {["start-2 top-2 border-s-2 border-t-2", "end-2 top-2 border-e-2 border-t-2", "start-2 bottom-2 border-s-2 border-b-2", "end-2 bottom-2 border-e-2 border-b-2"].map((c) => (
                <span key={c} aria-hidden className={cn("pointer-events-none absolute z-20 size-5 rounded-[3px] border-violet-500/70", c)} />
              ))}

              {phase === "fetching" || !page ? (
                <div className="space-y-4 p-6" aria-hidden>
                  <div className="scan-shimmer h-7 w-2/3 rounded-md" />
                  <div className="scan-shimmer h-3 w-full rounded" /><div className="scan-shimmer h-3 w-5/6 rounded" />
                  <div className="scan-shimmer h-32 w-full rounded-xl" />
                  <div className="grid grid-cols-3 gap-3"><div className="scan-shimmer h-16 rounded-lg" /><div className="scan-shimmer h-16 rounded-lg" /><div className="scan-shimmer h-16 rounded-lg" /></div>
                  <div className="scan-shimmer h-3 w-3/4 rounded" />
                </div>
              ) : (
                <div ref={sheet} key={page.url} className="scan-page relative px-6 pb-24 pt-6 transition-transform duration-500 ease-out">
                  {page.blocks.map((b, i) => {
                    const on = lit.has(i), here = now?.block === i && now.page === pageIdx && phase === "reveal";
                    const f = here ? now : null;
                    return (
                      <div key={i} data-block={i} className={cn("relative -mx-2 rounded-lg px-2 py-1 transition duration-300", on && "bg-violet-500/[.07] ring-1 ring-violet-500/30", here && "bg-violet-500/[.12] ring-2 ring-violet-500/70")}>
                        {b.t === "img" ? (
                          // eslint-disable-next-line @next/next/no-img-element -- the owner's own photo, shown as it is on their website
                          <img src={b.text} alt="" loading="lazy" referrerPolicy="no-referrer" className="my-1 h-32 w-full rounded-lg bg-zinc-100 object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                        ) : b.t === "h1" ? <p className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-zinc-900">{b.text}</p>
                          : b.t === "h2" ? <p className="mt-2 text-[16px] font-semibold text-zinc-900">{b.text}</p>
                          : b.t === "h3" ? <p className="mt-1 text-[14px] font-semibold text-zinc-800">{b.text}</p>
                          : b.t === "li" ? <p className="flex gap-2 text-[13px] text-zinc-600"><span className="mt-[7px] size-1 shrink-0 rounded-full bg-zinc-400" />{b.text}</p>
                          : <p className="line-clamp-3 text-[13px] leading-relaxed text-zinc-500">{b.text}</p>}
                        {f && (
                          <span className="scan-tag absolute -top-3 end-1 z-10 inline-flex items-center gap-1 rounded-full bg-violet-600 px-2 py-0.5 text-[10.5px] font-semibold text-white shadow-md">
                            {(() => { const I = KIND[f.kind].icon; return <I className="size-3" />; })()}{KIND[f.kind].label}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* The scan line */}
              <div ref={beam} aria-hidden className={cn("pointer-events-none absolute inset-x-0 z-10", phase === "fetching" || !page ? "scan-sweep" : "transition-[top] duration-500 ease-out", phase === "done" && "opacity-0 transition-opacity")}>
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-violet-500/[.14]" />
                <div className="relative h-[2px] bg-gradient-to-r from-transparent via-violet-500 to-transparent shadow-[0_0_14px_3px_rgba(139,92,246,.55)]" />
              </div>
              <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-12 bg-gradient-to-t from-white to-transparent" />
            </div>
          </div>

          {/* What Morgan found */}
          <div className="flex min-h-[260px] flex-col rounded-2xl bg-panel p-4 shadow-card lg:h-[466px]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[14px] font-semibold">What Morgan found</p>
              <span className="rounded-full bg-soft px-2 py-0.5 text-[12px] font-semibold tabular-nums text-ink-2">{shown.length}</span>
            </div>
            {phase === "fetching" ? (
              <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-3 text-center" aria-live="polite">
                <span className="relative grid size-12 place-items-center rounded-full bg-accent-soft text-accent">
                  <span className="absolute inset-0 animate-ping rounded-full bg-accent/20" /><ScanSearch className="relative size-5" />
                </span>
                <p className="text-[13.5px] font-medium text-ink-2">{STATUS[Math.min(status, STATUS.length - 1)]}</p>
              </div>
            ) : (
              <ol ref={list} className="mt-3 flex-1 space-y-1.5 overflow-y-auto pe-1" aria-live="polite">
                {shown.map((f, i) => {
                  const k = KIND[f.kind], I = k.icon;
                  return (
                    <li key={`${f.kind}-${i}`} className="scan-found flex items-start gap-2.5 rounded-xl bg-soft/60 px-2.5 py-2">
                      <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg", k.tone)}><I className="size-3.5" /></span>
                      <span className="min-w-0">
                        <span className="block text-[11px] font-semibold uppercase tracking-wide text-ink-3">{k.label}</span>
                        <span className="line-clamp-2 text-[13px] text-ink">{f.text}</span>
                      </span>
                    </li>
                  );
                })}
                {phase === "done" && !shown.length && <li className="py-6 text-center text-[13px] text-ink-3">Work Office App read your pages and saved them, but didn&apos;t spot prices, hours or contact details. Add them as notes below.</li>}
              </ol>
            )}
            {phase === "done" && result && (
              <div className="scan-found mt-3 rounded-xl bg-good-soft p-3">
                <p className="flex items-center gap-2 text-[13.5px] font-semibold text-good"><Check className="size-4" strokeWidth={3} />{result.saved === 1 ? "Added 1 note to your brain" : `Added ${result.saved} notes to your brain`}</p>
                <button type="button" onClick={onSee} className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink hover:underline">See what Morgan learned<ArrowRight className="size-3.5" /></button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
