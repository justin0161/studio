"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Check, Globe, Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { BUNDLED, isBundled, LANG_COOKIE, LANGUAGES, languageNames } from "./languages";

type TranslatorApi = {
  availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<string>;
  create(o: { sourceLanguage: string; targetLanguage: string }): Promise<unknown>;
};
const browserApi = () => (globalThis as unknown as { Translator?: TranslatorApi }).Translator;

const noop = () => () => {};
export function useCurrentLang() {
  return useSyncExternalStore(noop, () => document.documentElement.lang || "en", () => "en");
}
const short = (code: string) => (code === "en" ? "EN" : code.split("-")[0].toUpperCase());

export function setLanguage(code: string) {
  document.cookie = `${LANG_COOKIE}=${encodeURIComponent(code)};path=/;max-age=31536000;samesite=lax`;
  window.location.reload();
}

/**
 * Globe button that opens the language picker.
 * `ai` says whether Claude can translate languages that aren't built in (live AI is on and the person is signed in).
 */
export function LanguageButton({ ai = false, variant = "icon", dark = false, className }: { ai?: boolean; variant?: "icon" | "pill" | "row"; dark?: boolean; className?: string }) {
  const [open, setOpen] = useState(false);
  const lang = useCurrentLang();
  const name = lang === "en" ? "English" : languageNames(lang).native;
  return (
    <>
      {variant === "icon" && (
        <button type="button" onClick={() => setOpen(true)} aria-label="Change language" title="Change language"
          className={cn("relative flex h-8 items-center gap-1 rounded-lg px-2 transition", dark ? "text-white/75 hover:bg-white/10 hover:text-white" : "text-ink-3 hover:bg-soft hover:text-ink", className)}>
          <Globe className="size-[17px]" />
          <span translate="no" className="text-[11.5px] font-semibold tracking-wide">{short(lang)}</span>
        </button>
      )}
      {variant === "pill" && (
        <button type="button" onClick={() => setOpen(true)} aria-label="Change language"
          className={cn("inline-flex h-9 items-center gap-2 rounded-full px-3 text-[13px] font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-soft hover:text-ink", className)}>
          <Globe className="size-4" /><span translate="no">{name}</span>
        </button>
      )}
      {variant === "row" && (
        <button type="button" onClick={() => setOpen(true)}
          className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-start text-[13.5px] text-ink-2 transition hover:bg-soft hover:text-ink", className)}>
          <Globe className="size-4 shrink-0" /><span className="flex-1">Language</span><span translate="no" className="text-ink-3">{name}</span>
        </button>
      )}
      {open && <LanguageDialog ai={ai} current={lang} onClose={() => setOpen(false)} />}
    </>
  );
}

type Status = "built-in" | "ai" | "browser" | "download" | "unavailable";

export function LanguageDialog({ ai, current, onClose }: { ai: boolean; current: string; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [browser, setBrowser] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const all = useMemo(() => LANGUAGES.map((code) => ({ code, ...languageNames(code) })), []);

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    // Which languages this browser can translate on the device (Chrome and Edge have this).
    const api = browserApi();
    if (api && !ai) {
      Promise.all(LANGUAGES.filter((c) => c !== "en" && !isBundled(c)).map(async (c) => {
        try { return [c, await api.availability({ sourceLanguage: "en", targetLanguage: c })] as const; } catch { return [c, "unavailable"] as const; }
      })).then((r) => setBrowser(Object.fromEntries(r)));
    }
    return () => window.removeEventListener("keydown", onKey);
  }, [ai, onClose]);

  const status = (code: string): Status => {
    if (code === "en" || isBundled(code)) return "built-in";
    if (ai) return "ai";
    const b = browser[code];
    if (b === "available") return "browser";
    if (b === "downloadable" || b === "downloading") return "download";
    return "unavailable";
  };

  const needle = q.trim().toLocaleLowerCase();
  const match = (l: { code: string; native: string; english: string }) =>
    !needle || l.native.toLocaleLowerCase().includes(needle) || l.english.toLowerCase().includes(needle) || l.code.toLowerCase().startsWith(needle);
  const featured = all.filter((l) => (l.code === "en" || (BUNDLED as readonly string[]).includes(l.code)) && match(l));
  const others = all.filter((l) => l.code !== "en" && !isBundled(l.code) && match(l)).sort((a, b) => a.english.localeCompare(b.english));

  async function choose(code: string) {
    if (code === current) { onClose(); return; }
    setError("");
    const s = status(code);
    if (s === "unavailable") return;
    if (s === "download") {
      // The browser downloads the language the first time (needs this click).
      setBusy(code);
      try { await browserApi()!.create({ sourceLanguage: "en", targetLanguage: code }); }
      catch { setBusy(null); setError("Your browser couldn't download that language. Please try again."); return; }
    }
    setBusy(code);
    setLanguage(code);
  }

  const label: Record<Status, string> = {
    "built-in": "Built in",
    ai: "Translated by AI",
    browser: "Your browser translates",
    download: "Browser download",
    unavailable: "Not available yet",
  };

  const row = (l: { code: string; native: string; english: string }) => {
    const s = status(l.code);
    const on = l.code === current;
    return (
      <button key={l.code} type="button" onClick={() => choose(l.code)} disabled={s === "unavailable" || !!busy} lang={l.code}
        className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition", on ? "bg-accent-soft" : "hover:bg-soft", s === "unavailable" && "cursor-not-allowed opacity-50")}>
        <span className="min-w-0 flex-1">
          <span translate="no" className="block truncate text-[14px] font-medium">{l.native}</span>
          {l.native !== l.english && <span translate="no" lang="en" className="block truncate text-[12px] text-ink-3">{l.english}</span>}
        </span>
        {busy === l.code ? <Loader2 className="size-4 animate-spin text-accent" />
          : on ? <Check className="size-4 text-accent" />
          : <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", s === "built-in" ? "bg-good/10 text-good" : s === "unavailable" ? "bg-soft text-ink-3" : "bg-accent-soft text-accent")}>{label[s]}</span>}
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-start sm:px-4 sm:pt-[10vh]" role="dialog" aria-modal="true" aria-label="Choose your language">
      <div className="absolute inset-0 bg-black/25 backdrop-blur-[3px] animate-fade-in" onClick={onClose} />
      <div className="relative flex max-h-[85vh] w-full flex-col overflow-hidden rounded-t-2xl bg-panel shadow-pop animate-palette sm:max-w-[520px] sm:rounded-2xl">
        <div className="flex items-start gap-3 px-5 pb-3 pt-5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><Globe className="size-[18px]" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[16px] font-semibold">Choose your language</h2>
            <p className="mt-0.5 text-[12.5px] text-ink-3">Changes the whole of Work Office App for you. Your websites stay in the language you wrote them in.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-me-1 flex size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-soft hover:text-ink"><X className="size-4" /></button>
        </div>
        <div className="px-5 pb-3">
          <label className="flex h-10 items-center gap-2 rounded-xl bg-soft px-3 ring-1 ring-inset ring-ink/[.04] focus-within:ring-accent/40">
            <Search className="size-4 shrink-0 text-ink-3" />
            <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search languages" aria-label="Search languages"
              className="h-full flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink-3" />
          </label>
          {error && <p className="mt-2 text-[12.5px] text-bad">{error}</p>}
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          {featured.length > 0 && <p className="px-3 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-3">Fully translated</p>}
          {featured.map(row)}
          {others.length > 0 && (
            <>
              <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-3">More languages</p>
              <p className="px-3 pb-2 text-[12px] leading-relaxed text-ink-3">
                {ai ? "Translated by AI the first time you see each screen, then remembered."
                  : "Translated on this device by your browser where it can. Full AI translation for every language switches on with the platform's AI key."}
              </p>
              {others.map(row)}
            </>
          )}
          {!featured.length && !others.length && <p className="px-3 py-10 text-center text-[13px] text-ink-3">No language matches &ldquo;{q}&rdquo;.</p>}
        </div>
      </div>
    </div>
  );
}
