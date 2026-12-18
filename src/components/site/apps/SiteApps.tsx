"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { contrastText } from "@/lib/site/theme";
import type { Theme } from "@/lib/site/schema";
import { bookableDates, type BookingSettings } from "@/lib/apps/bookings";
import type { ReviewSettings, ReviewSummary } from "@/lib/apps/reviews";
import type { SignupSettings } from "@/lib/apps/signups";

type Props = {
  slug: string;
  path: string;
  theme: Theme;
  brand: string;
  bookings: BookingSettings | null;
  reviews: { settings: ReviewSettings; summary: ReviewSummary } | null;
  signups: SignupSettings | null;
};

type Colors = { primary: string; onPrimary: string };

const field = "w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-[15px] text-[#111] outline-none transition placeholder:text-black/35 focus:border-[var(--a-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--a-primary)_22%,transparent)]";

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, json: json as Record<string, unknown> };
}

/** The apps a website owner switched on, drawn over their published website. */
export function SiteApps({ slug, path, theme, brand, bookings, reviews, signups }: Props) {
  const colors: Colors = { primary: theme.primary, onPrimary: contrastText(theme.primary) };
  const [open, setOpen] = useState<null | "book" | "reviews">(null);
  const close = useCallback(() => setOpen(null), []);
  const bookingSide = bookings?.position ?? "right";
  const badge = reviews && reviews.settings.badge ? reviews : null;
  const sameSide = badge && bookings && badge.settings.position === bookingSide;

  // A shared review link (…#reviews) opens the reviews window straight away.
  useEffect(() => {
    if (window.location.hash !== "#reviews" || !reviews) return;
    const t = requestAnimationFrame(() => setOpen("reviews"));
    return () => cancelAnimationFrame(t);
  }, [reviews]);

  // Any link to #book or #reviews on the website opens the matching window.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.("a[href$='#book'], a[href$='#reviews']") as HTMLAnchorElement | null;
      if (!a) return;
      const want = a.getAttribute("href")!.endsWith("#book") ? "book" : "reviews";
      if ((want === "book" && bookings) || (want === "reviews" && reviews)) { e.preventDefault(); setOpen(want); }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [bookings, reviews]);

  return (
    <div className="caspa-apps" style={{ "--a-primary": colors.primary, "--a-on-primary": colors.onPrimary } as React.CSSProperties}>
      {bookings && (
        <button onClick={() => setOpen("book")} aria-haspopup="dialog"
          className={`fixed bottom-5 z-[60] inline-flex h-12 items-center gap-2 rounded-full bg-[var(--a-primary)] px-5 text-[15px] font-semibold text-[var(--a-on-primary)] shadow-[0_12px_30px_-10px_rgba(0,0,0,.45)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-12px_rgba(0,0,0,.5)] motion-safe:animate-[a-in_.5s_.6s_both] ${bookingSide === "left" ? "left-5" : "right-5"}`}>
          <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><rect x="3" y="4.5" width="18" height="16" rx="3" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4M9 15l2 2 4-4" /></svg>
          {bookings.button}
        </button>
      )}
      {badge && (
        <button onClick={() => setOpen("reviews")} aria-haspopup="dialog"
          className={`fixed z-[60] inline-flex h-11 items-center gap-2 rounded-full bg-white px-4 text-[14px] font-semibold text-[#111] shadow-[0_10px_28px_-10px_rgba(0,0,0,.35)] ring-1 ring-black/5 transition hover:-translate-y-0.5 motion-safe:animate-[a-in_.5s_.8s_both] ${sameSide ? "bottom-20" : "bottom-5"} ${badge.settings.position === "right" ? "right-5" : "left-5"}`}>
          <span className="text-[#f59e0b]" aria-hidden>★</span>
          {badge.summary.count > 0 ? <>{badge.summary.average?.toFixed(1)}<span className="font-normal text-black/55">· {badge.summary.count} review{badge.summary.count === 1 ? "" : "s"}</span></> : <span>{badge.settings.ask}</span>}
        </button>
      )}

      {open === "book" && bookings && <Modal label="Book an appointment" onClose={close}><Booking slug={slug} s={bookings} brand={brand} onDone={close} /></Modal>}
      {open === "reviews" && reviews && <Modal label="Reviews" onClose={close} side><Reviews slug={slug} s={reviews.settings} summary={reviews.summary} brand={brand} /></Modal>}
      {signups && <Signup slug={slug} path={path} s={signups} />}
    </div>
  );
}

function Modal({ label, onClose, side, children }: { label: string; onClose: () => void; side?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("button, input, textarea")?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = overflow; prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={label}>
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[3px] motion-safe:animate-[a-fade_.2s_both]" onClick={onClose} />
      <div ref={ref} className={`relative max-h-[92dvh] w-full overflow-y-auto bg-white text-[#111] shadow-2xl motion-safe:animate-[a-up_.35s_cubic-bezier(.2,.8,.2,1)_both] ${side ? "sm:absolute sm:inset-y-3 sm:right-3 sm:max-h-none sm:w-[420px] sm:rounded-3xl" : "sm:w-[560px] sm:rounded-3xl"} rounded-t-3xl`}>
        <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 z-10 flex size-9 items-center justify-center rounded-full bg-black/5 text-black/60 transition hover:bg-black/10 hover:text-black">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        {children}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ bookings

function Booking({ slug, s, brand, onDone }: { slug: string; s: BookingSettings; brand: string; onDone: () => void }) {
  const [service, setService] = useState(s.services.length === 1 ? s.services[0].name : "");
  // The window only opens after a click, so reading the clock once here is safe.
  const [dates] = useState(() => bookableDates(s, Date.now()));
  const [date, setDate] = useState(dates[0] ?? "");
  const [slots, setSlots] = useState<{ time: string; at: number }[] | null>(null);
  const [at, setAt] = useState<number | null>(null);
  const [state, setState] = useState<"pick" | "details" | "sending" | "done">("pick");
  const [result, setResult] = useState<"pending" | "confirmed">("pending");
  const [error, setError] = useState("");
  const svc = s.services.find((x) => x.name === service);

  const load = useCallback(async () => {
    if (!svc || !date) return;
    setSlots(null);
    const res = await fetch(`/api/apps/bookings?slug=${encodeURIComponent(slug)}&date=${date}&service=${encodeURIComponent(svc.name)}`);
    const json = await res.json().catch(() => ({}));
    setSlots(Array.isArray(json.slots) ? json.slots : []);
  }, [slug, date, svc]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetching free times when the day or service changes
  useEffect(() => { void load(); }, [load]);

  const fmtDay = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
  const fmtAt = (t: number) => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: s.timezone }).format(new Date(t));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!svc || at == null) return;
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    setState("sending"); setError("");
    const { ok, json } = await post("/api/apps/bookings", { ...data, slug, service: svc.name, at });
    if (ok) { setResult(json.status === "confirmed" ? "confirmed" : "pending"); setState("done"); return; }
    setError(String(json.error || "Something went wrong."));
    if (json.taken) { setAt(null); setState("pick"); void load(); } else setState("details");
  }

  if (state === "done") {
    return (
      <div className="px-6 pb-8 pt-12 text-center sm:px-10">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-[var(--a-primary)] text-[var(--a-on-primary)] motion-safe:animate-[a-pop_.5s_both]">
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </span>
        <p className="mt-5 text-[22px] font-semibold tracking-tight">{result === "confirmed" ? "You're booked in!" : "Request sent!"}</p>
        <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-black/60">
          {svc?.name} · {at != null && fmtAt(at)}. {result === "confirmed" ? `See you then. ${brand} has your details.` : `${brand} will confirm shortly.`}
        </p>
        <button onClick={onDone} className="mt-7 h-11 rounded-full bg-[#111] px-6 text-[14.5px] font-semibold text-white">Done</button>
      </div>
    );
  }

  return (
    <div className="px-5 pb-6 pt-6 sm:px-8 sm:pb-8">
      <p className="pr-10 text-[22px] font-semibold tracking-tight">Book with {brand}</p>
      {s.intro && <p className="mt-1 pr-8 text-[14.5px] leading-relaxed text-black/55">{s.intro}</p>}

      {state === "pick" ? (
        <>
          <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.12em] text-black/45">1 · Service</p>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {s.services.map((x) => (
              <button key={x.name} onClick={() => { setService(x.name); setAt(null); }} aria-pressed={service === x.name}
                className={`rounded-2xl border px-4 py-3 text-left transition ${service === x.name ? "border-[var(--a-primary)] bg-[color-mix(in_srgb,var(--a-primary)_8%,white)] ring-1 ring-[var(--a-primary)]" : "border-black/10 hover:border-black/25"}`}>
                <span className="block text-[15px] font-semibold">{x.name}</span>
                <span className="text-[13px] text-black/55">{x.minutes} min{x.price ? ` · ${x.price}` : ""}</span>
              </button>
            ))}
          </div>

          {svc && (
            <>
              <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.12em] text-black/45">2 · Day</p>
              {dates.length === 0 ? <p className="mt-2 text-[14px] text-black/55">There are no days open for booking right now.</p> : (
                <div className="-mx-1 mt-2.5 flex snap-x gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
                  {dates.map((d) => (
                    <button key={d} onClick={() => { setDate(d); setAt(null); }} aria-pressed={date === d}
                      className={`flex w-[62px] shrink-0 snap-start flex-col items-center rounded-2xl border py-2.5 transition ${date === d ? "border-transparent bg-[var(--a-primary)] text-[var(--a-on-primary)]" : "border-black/10 hover:border-black/25"}`}>
                      <span className="text-[11.5px] font-medium uppercase opacity-70">{fmtDay(d, { weekday: "short" })}</span>
                      <span className="text-[19px] font-semibold leading-tight">{fmtDay(d, { day: "numeric" })}</span>
                      <span className="text-[11.5px] opacity-70">{fmtDay(d, { month: "short" })}</span>
                    </button>
                  ))}
                </div>
              )}

              <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.12em] text-black/45">3 · Time <span className="font-normal normal-case tracking-normal">({s.timezone.replace(/_/g, " ")})</span></p>
              {slots === null ? (
                <div className="mt-2.5 grid grid-cols-4 gap-2">{Array.from({ length: 8 }, (_, i) => <span key={i} className="h-10 animate-pulse rounded-xl bg-black/5" />)}</div>
              ) : slots.length === 0 ? (
                <p className="mt-2.5 rounded-2xl bg-black/[.03] px-4 py-3 text-[14px] text-black/55">No free times on this day. Try another.</p>
              ) : (
                <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slots.map((x) => (
                    <button key={x.at} onClick={() => setAt(x.at)} aria-pressed={at === x.at}
                      className={`h-10 rounded-xl border text-[14.5px] font-semibold tabular-nums transition ${at === x.at ? "border-transparent bg-[var(--a-primary)] text-[var(--a-on-primary)]" : "border-black/10 hover:border-[var(--a-primary)]"}`}>{x.time}</button>
                  ))}
                </div>
              )}
            </>
          )}
          {error && <p role="alert" className="mt-4 rounded-xl bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] text-[#b91c1c]">{error}</p>}
          <button disabled={at == null} onClick={() => { setError(""); setState("details"); }}
            className="mt-6 h-12 w-full rounded-full bg-[var(--a-primary)] text-[15px] font-semibold text-[var(--a-on-primary)] transition disabled:opacity-35">Continue</button>
        </>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-3">
          <div className="flex items-center justify-between rounded-2xl bg-black/[.035] px-4 py-3 text-[14px]">
            <span><span className="font-semibold">{svc?.name}</span><span className="block text-black/55">{at != null && fmtAt(at)}</span></span>
            <button type="button" onClick={() => setState("pick")} className="font-semibold text-[var(--a-primary)] underline-offset-2 hover:underline">Change</button>
          </div>
          <input name="name" required maxLength={200} autoComplete="name" placeholder="Your name" className={field} />
          <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="Email" className={field} />
          <input name="phone" type="tel" maxLength={50} autoComplete="tel" placeholder="Phone (optional)" className={field} />
          <textarea name="note" rows={2} maxLength={2000} placeholder="Anything we should know? (optional)" className={field} />
          <input name="company_website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          {error && <p role="alert" className="rounded-xl bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] text-[#b91c1c]">{error}</p>}
          <button disabled={state === "sending"} className="h-12 w-full rounded-full bg-[var(--a-primary)] text-[15px] font-semibold text-[var(--a-on-primary)] transition disabled:opacity-60">
            {state === "sending" ? "Booking…" : s.autoConfirm ? "Confirm booking" : "Request booking"}
          </button>
        </form>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ reviews

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex text-[#f59e0b]" aria-label={`${value} out of 5 stars`} style={{ fontSize: size, letterSpacing: 1 }}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} aria-hidden className={i <= Math.round(value) ? "" : "text-black/15"}>★</span>)}
    </span>
  );
}

function Reviews({ slug, s, summary, brand }: { slug: string; s: ReviewSettings; summary: ReviewSummary; brand: string }) {
  const [writing, setWriting] = useState(summary.count === 0);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [status, setStatus] = useState("pending");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rating) return setError("Please choose a star rating.");
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    setState("sending"); setError("");
    const { ok, json } = await post("/api/apps/reviews", { ...data, slug, rating });
    if (!ok) { setError(String(json.error || "Something went wrong.")); setState("idle"); return; }
    setStatus(String(json.status)); setState("done");
  }

  return (
    <div className="px-5 pb-8 pt-6 sm:px-7">
      <p className="pr-10 text-[22px] font-semibold tracking-tight">{s.title}</p>
      {summary.count > 0 && (
        <div className="mt-3 flex items-center gap-3">
          <span className="text-[40px] font-semibold leading-none tracking-tight">{summary.average?.toFixed(1)}</span>
          <span><Stars value={summary.average ?? 0} size={18} /><span className="block text-[13px] text-black/55">{summary.count} review{summary.count === 1 ? "" : "s"} of {brand}</span></span>
        </div>
      )}

      {state === "done" ? (
        <div className="mt-6 rounded-2xl bg-black/[.035] p-5 text-center">
          <p className="text-[17px] font-semibold">Thank you for your review!</p>
          <p className="mt-1 text-[14px] text-black/55">{status === "approved" ? "It's live now." : `${brand} will publish it shortly.`}</p>
        </div>
      ) : writing ? (
        <form onSubmit={submit} className="mt-6 space-y-3 rounded-2xl border border-black/10 p-4">
          <p className="text-[15px] font-semibold">{s.ask}</p>
          <div className="flex gap-1" role="radiogroup" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((i) => (
              <button type="button" key={i} role="radio" aria-checked={rating === i} aria-label={`${i} star${i === 1 ? "" : "s"}`}
                onMouseEnter={() => setHover(i)} onClick={() => setRating(i)}
                className={`text-[30px] leading-none transition hover:scale-110 ${(hover || rating) >= i ? "text-[#f59e0b]" : "text-black/15"}`}>★</button>
            ))}
          </div>
          <textarea name="body" required rows={3} maxLength={2000} placeholder="What was it like?" className={field} />
          <input name="name" required maxLength={120} autoComplete="name" placeholder="Your name (shown with your review)" className={field} />
          <input name="email" type="email" maxLength={254} autoComplete="email" placeholder="Email (optional, never shown)" className={field} />
          <input name="company_website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          {error && <p role="alert" className="rounded-xl bg-[#fef2f2] px-3.5 py-2.5 text-[13.5px] text-[#b91c1c]">{error}</p>}
          <button disabled={state === "sending"} className="h-11 w-full rounded-full bg-[var(--a-primary)] text-[15px] font-semibold text-[var(--a-on-primary)] disabled:opacity-60">{state === "sending" ? "Sending…" : "Send review"}</button>
        </form>
      ) : (
        <button onClick={() => setWriting(true)} className="mt-5 h-11 w-full rounded-full border border-black/15 text-[14.5px] font-semibold transition hover:border-black/40">{s.ask}</button>
      )}

      <ul className="mt-6 space-y-3">
        {summary.items.map((r, i) => (
          <li key={i} className="rounded-2xl bg-black/[.03] p-4 motion-safe:animate-[a-up_.4s_both]" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
            <div className="flex items-center justify-between gap-3">
              <span className="truncate text-[14.5px] font-semibold">{r.name}</span>
              <Stars value={r.rating} size={14} />
            </div>
            <p className="mt-1.5 whitespace-pre-line text-[14.5px] leading-relaxed text-black/75">{r.body}</p>
            {r.reply && <p className="mt-3 border-l-2 border-[var(--a-primary)] pl-3 text-[13.5px] leading-relaxed text-black/60"><span className="font-semibold text-black/75">{brand} replied: </span>{r.reply}</p>}
            {r.date && <p className="mt-2 text-[12px] text-black/40">{new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(r.date))}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ------------------------------------------------------------------ email signups

function Signup({ slug, path, s }: { slug: string; path: string; s: SignupSettings }) {
  const key = `caspa-signup-${slug}`;
  const [show, setShow] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    let seen: string | null = null;
    try { seen = localStorage.getItem(key); } catch {}
    if (seen) return;
    const t = setTimeout(() => setShow(true), s.delay * 1000);
    return () => clearTimeout(t);
  }, [key, s.delay]);

  const dismiss = (why: "closed" | "joined") => {
    try { localStorage.setItem(key, why); } catch {}
    setShow(false);
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    setState("sending"); setError("");
    const { ok, json } = await post("/api/apps/signups", { ...data, slug, path });
    if (!ok) { setError(String(json.error || "Something went wrong.")); setState("idle"); return; }
    try { localStorage.setItem(key, "joined"); } catch {}
    setState("done");
  }

  if (!show) return null;
  const done = state === "done";
  const form = (compact: boolean) => done ? (
    <div className={compact ? "flex flex-wrap items-center gap-x-3 gap-y-1" : "mt-5 text-center"}>
      <p className={compact ? "text-[14.5px] font-semibold" : "text-[16px] font-semibold"}>{s.thanks}</p>
      {s.offer && <p className={compact ? "text-[14px]" : "mt-3"}>Your code: <span className="rounded-lg border-2 border-dashed border-current px-2.5 py-1 font-mono text-[15px] font-bold tracking-wider">{s.offer}</span></p>}
      {!compact && <button onClick={() => dismiss("joined")} className="mt-5 text-[14px] font-semibold underline underline-offset-2">Close</button>}
    </div>
  ) : (
    <form onSubmit={submit} className={compact ? "flex w-full max-w-md gap-2" : "mt-5 space-y-2.5"}>
      {s.askName && !compact && <input name="name" maxLength={200} autoComplete="given-name" placeholder="First name" className={field} />}
      <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="Your email" aria-label="Your email" className={`${field} ${compact ? "h-10 py-0" : ""}`} />
      <input name="company_website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <button disabled={state === "sending"} className={`shrink-0 rounded-full bg-[var(--a-primary)] font-semibold text-[var(--a-on-primary)] disabled:opacity-60 ${compact ? "h-10 px-4 text-[14px]" : "h-12 w-full text-[15px]"}`}>{state === "sending" ? "…" : s.button}</button>
      {error && <p role="alert" className="text-[13px] text-[#b91c1c]">{error}</p>}
    </form>
  );

  if (s.style === "bar") {
    return (
      <div role="region" aria-label="Join our email list" className="fixed inset-x-0 top-0 z-[65] bg-[#111] text-white shadow-lg motion-safe:animate-[a-down_.45s_cubic-bezier(.2,.8,.2,1)_both]">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-2.5 px-4 py-3 pr-12 sm:flex-row sm:items-center sm:gap-5">
          {!done && <p className="text-[14.5px]"><span className="font-semibold">{s.headline}</span><span className="hidden text-white/65 md:inline"> · {s.text}</span></p>}
          <div className="flex-1 sm:flex sm:justify-end [&_input]:border-white/20 [&_input]:bg-white/10 [&_input]:text-white [&_input]:placeholder:text-white/50">{form(true)}</div>
        </div>
        <button onClick={() => dismiss(done ? "joined" : "closed")} aria-label="Close" className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[68] flex items-end justify-center p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={s.headline}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] motion-safe:animate-[a-fade_.25s_both]" onClick={() => dismiss(done ? "joined" : "closed")} />
      <div className="relative w-full max-w-[420px] overflow-hidden rounded-3xl bg-white text-[#111] shadow-2xl motion-safe:animate-[a-pop_.45s_cubic-bezier(.2,1.2,.4,1)_both]">
        <div aria-hidden className="h-24 bg-[var(--a-primary)] [background-image:radial-gradient(circle_at_20%_120%,rgba(255,255,255,.35),transparent_45%),radial-gradient(circle_at_90%_-10%,rgba(255,255,255,.25),transparent_40%)]" />
        <span aria-hidden className="absolute left-1/2 top-12 flex size-[72px] -translate-x-1/2 items-center justify-center rounded-full bg-white text-[var(--a-primary)] shadow-lg">
          <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3.5 6.5l8.5 6 8.5-6" /></svg>
        </span>
        <button onClick={() => dismiss(done ? "joined" : "closed")} aria-label="Close" className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-full bg-black/15 text-white hover:bg-black/25">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <div className="px-6 pb-7 pt-14 text-center">
          {!done && <><p className="text-[22px] font-semibold leading-tight tracking-tight">{s.headline}</p>
            {s.text && <p className="mt-2 text-[14.5px] leading-relaxed text-black/60">{s.text}</p>}</>}
          {form(false)}
        </div>
      </div>
    </div>
  );
}
