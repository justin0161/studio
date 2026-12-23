"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { ArrowRight, Check, Copy, Globe2, Heart, Sparkles } from "lucide-react";
import { appHref, marketingHref } from "@/lib/domains";
import { CONNECT_ON } from "@/lib/features";

export const field = "h-11 w-full rounded-xl border border-black/[.12] bg-white px-3.5 text-[15px] outline-none transition focus:border-[#0f172a] focus:ring-4 focus:ring-black/[.06]";
export const area = "w-full rounded-xl border border-black/[.12] bg-white px-3.5 py-2.5 text-[15px] leading-relaxed outline-none transition focus:border-[#0f172a] focus:ring-4 focus:ring-black/[.06]";
export const labelCls = "text-[13.5px] font-semibold text-[#2b2938]";
export const card = "rounded-[24px] border border-black/[.08] bg-[#faf9f6] p-5 sm:p-7";
export const primaryBtn = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#0f172a] px-5 text-[14.5px] font-semibold text-white transition hover:bg-[#2b2938] disabled:opacity-50";
export const ghostBtn = "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-black/[.12] bg-white px-4 text-[14px] font-semibold text-[#0f172a] transition hover:border-black/30 disabled:opacity-50";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className={labelCls}>{label}</span>
      {children}
      {hint && <span className="text-[12.5px] text-[#64748b]">{hint}</span>}
    </label>
  );
}

export function CopyButton({ text, what = "Copy", small }: { text: string; what?: string; small?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label={small ? `${what}: ${text.slice(0, 40)}` : undefined}
      onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1600); } catch { setDone(false); } }}
      className={small ? "inline-flex size-8 items-center justify-center rounded-full text-[#64748b] transition hover:bg-black/[.06] hover:text-[#0f172a]" : ghostBtn}>
      {done ? <Check className="size-4 text-[#16a34a]" /> : <Copy className="size-4" />}{!small && (done ? "Copied" : what)}
    </button>
  );
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`inline-flex h-9 items-center rounded-full border px-3.5 text-[13.5px] font-medium transition ${on ? "border-[#0f172a] bg-[#0f172a] text-white" : "border-black/[.12] bg-white text-[#2b2938] hover:border-black/30"}`}>
      {children}
    </button>
  );
}

/* State kept in this browser only (localStorage, or memory in private mode). Nothing is sent anywhere. */
const memory = new Map<string, string>();
const listeners = new Set<() => void>();
function readStore(key: string): string | null {
  try { const v = localStorage.getItem(key); if (v !== null) return v; } catch { /* private mode */ }
  return memory.get(key) ?? null;
}
function writeStore(key: string, value: string) {
  memory.set(key, value);
  try { localStorage.setItem(key, value); } catch { /* private mode */ }
  listeners.forEach((f) => f());
}
const subscribeStore = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/** Like useState, but remembered in this browser. `check` turns stored JSON back into a value (or null if it's not valid). */
export function useLocalState<T>(key: string, initial: T, check: (v: unknown) => T | null): [T, (next: T | ((v: T) => T)) => void] {
  const raw = useSyncExternalStore(subscribeStore, () => readStore(key), () => null);
  const parse = useCallback((r: string | null): T => { if (r === null) return initial; try { return check(JSON.parse(r)) ?? initial; } catch { return initial; } }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const value = useMemo(() => parse(raw), [raw, parse]);
  const set = useCallback((next: T | ((v: T) => T)) => {
    const v = typeof next === "function" ? (next as (v: T) => T)(parse(readStore(key))) : next;
    writeStore(key, JSON.stringify(v));
  }, [key, parse]);
  return [value, set];
}

const stringList = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 100) : null);

/** A list saved in this browser only. */
export function useSaved(key: string) {
  const [items, save] = useLocalState<string[]>(key, [], stringList);
  return {
    items,
    has: (x: string) => items.includes(x),
    toggle: (x: string) => save((cur) => (cur.includes(x) ? cur.filter((i) => i !== x) : [x, ...cur])),
    clear: () => save([]),
  };
}

export function HeartButton({ on, onClick, name }: { on: boolean; onClick: () => void; name: string }) {
  return (
    <button type="button" aria-pressed={on} aria-label={on ? `Remove ${name} from favourites` : `Save ${name} to favourites`} onClick={onClick}
      className={`inline-flex size-8 items-center justify-center rounded-full transition hover:bg-black/[.06] ${on ? "text-[#e11d48]" : "text-[#64748b] hover:text-[#0f172a]"}`}>
      <Heart className={`size-4 ${on ? "fill-current" : ""}`} />
    </button>
  );
}

/** The website builder, pre-filled with a description. */
export const createHref = (prompt: string) => appHref(`/app/create?prompt=${encodeURIComponent(prompt.slice(0, 400))}`);
export const connectHref = () => appHref("/app/connect");
export const toolHref = (slug: string, q?: Record<string, string>) => marketingHref(`/tools/${slug}${q ? "?" + new URLSearchParams(q).toString() : ""}`);

/** The two next steps every tool ends with: build a new website, or connect the one you have. */
export function NextSteps({ title, text, prompt }: { title: string; text: string; prompt: string }) {
  return (
    <div className="mt-6 overflow-hidden rounded-[24px] bg-[#0f172a] p-6 text-white sm:p-8">
      <div className="flex items-center gap-2 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-white/55"><Sparkles className="size-3.5" />Next step</div>
      <h2 className="mt-3 text-[1.5rem] font-semibold leading-tight tracking-[-0.03em] text-balance sm:text-[1.8rem]">{title}</h2>
      <p className="mt-2 max-w-2xl text-[15.5px] leading-relaxed text-white/75">{text}</p>
      <div className={`mt-6 grid gap-3 ${CONNECT_ON ? "sm:grid-cols-2" : ""}`}>
        <a href={createHref(prompt)} className="group rounded-2xl bg-white p-4 text-[#0f172a] transition hover:bg-white/90">
          <span className="flex items-center justify-between text-[15.5px] font-semibold">Build a new website<ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
          <span className="mt-1 block text-[13.5px] leading-snug text-[#475569]">Describe your business and Maxxe builds the site. Free plan and free .caspa.website address.</span>
        </a>
        {CONNECT_ON && <a href={connectHref()} className="group rounded-2xl border border-white/20 p-4 transition hover:border-white/50">
          <span className="flex items-center justify-between text-[15.5px] font-semibold"><span className="inline-flex items-center gap-2"><Globe2 className="size-4" />Already have a website?</span><ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
          <span className="mt-1 block text-[13.5px] leading-snug text-white/70">Connect it to see visitors and get messages, bookings and reviews, wherever it&apos;s hosted.</span>
        </a>}
      </div>
    </div>
  );
}

/** Downloads a text or binary file in the browser. */
export function download(name: string, data: Blob | string, type = "text/plain;charset=utf-8") {
  const blob = typeof data === "string" ? new Blob([data], { type }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Reads ?key=value from the address bar once, so tools can link to each other. */
export function useQueryParam(key: string, apply: (v: string) => void) {
  useEffect(() => {
    try { const v = new URLSearchParams(window.location.search).get(key); if (v) apply(v.slice(0, 120)); } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/**
 * Asks the server's AI writer for personalised results. When AI isn't available the server says so,
 * and the tool keeps showing its built-in results with an honest notice.
 */
export function useAiWriter<T>(kind: "slogans" | "describe") {
  const [items, setItems] = useState<T[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const run = async (body: Record<string, string>) => {
    setBusy(true); setNotice("");
    try {
      const res = await fetch("/api/tools/write", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, ...body }) });
      const json = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(json.items)) { setItems(json.items as T[]); return; }
      setItems(null);
      setNotice(typeof json.error === "string" ? json.error : "The AI couldn't answer just now. The built-in results are shown instead.");
    } catch {
      setItems(null);
      setNotice("Couldn't reach the AI. Check your connection; the built-in results are shown instead.");
    } finally { setBusy(false); }
  };
  return { items, busy, notice, run, clear: () => setItems(null) };
}

export function AiButton({ busy, onClick, label = "Write with AI" }: { busy: boolean; onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={busy} className={ghostBtn}>
      <Sparkles className={`size-4 text-[#1d4ed8] ${busy ? "animate-pulse" : ""}`} />{busy ? "Writing…" : label}
    </button>
  );
}
