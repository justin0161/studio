"use client";

import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Check, Globe, Loader2, Rocket, X, XCircle } from "lucide-react";
import { changeSlug, checkSiteName, type SiteNameCheck } from "@/app/actions/hosting";
import { SITES, siteAddress } from "@/lib/domains";
import { cleanSiteName, siteNameProblem } from "@/lib/site-names";
import { cn } from "@/lib/utils";

/** Checks a web address as it's typed (after a short pause), so people see straight away if it's free. */
export function useSiteNameCheck(value: string, siteId?: string) {
  const name = cleanSiteName(value);
  const local = siteNameProblem(name);
  const quick = local?.status === "invalid";
  const [result, setResult] = useState<SiteNameCheck | null>(null);
  useEffect(() => {
    if (quick) return;
    let live = true;
    const t = setTimeout(async () => {
      try {
        const r = await checkSiteName(name, siteId);
        if (live) setResult(r);
      } catch {
        if (live) setResult({ name, status: "invalid", message: "Couldn't check that address right now. Please try again.", ideas: [] });
      }
    }, 350);
    return () => { live = false; clearTimeout(t); };
  }, [name, siteId, quick]);
  const current = quick && local ? { name, ...local, ideas: [] } : result?.name === name ? result : null;
  return { name, result: current, checking: !current, usable: current?.status === "available" || current?.status === "yours" };
}

/** Web address input with a live available / taken message and free alternatives to pick from. */
export function SiteNameField({ value, onChange, check, disabled, autoFocus }: {
  value: string;
  onChange: (v: string) => void;
  check: ReturnType<typeof useSiteNameCheck>;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const { result, checking, usable } = check;
  const bad = !checking && !usable;
  return (
    <div>
      <div className={cn("flex h-12 min-w-0 items-center rounded-xl border bg-panel ps-3 focus-within:ring-4",
        bad ? "border-bad/50 focus-within:ring-bad/10" : usable ? "border-good/50 focus-within:ring-good/10" : "border-line-2 focus-within:border-accent focus-within:ring-accent/10")}>
        {!SITES && <span className="shrink-0 text-[13px] text-ink-3">/s/</span>}
        <input
          value={value}
          onChange={(e) => onChange(cleanSiteName(e.target.value))}
          className="h-full min-w-0 flex-1 bg-transparent px-1 text-[15px] font-medium outline-none"
          disabled={disabled}
          autoFocus={autoFocus}
          aria-label="Web address"
          aria-describedby="site-name-status"
          aria-invalid={bad || undefined}
          maxLength={48}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="mybusiness"
        />
        {SITES && <span className="shrink-0 pe-2 text-[13.5px] text-ink-3">.{SITES.host}</span>}
        <span className="flex size-8 shrink-0 items-center justify-center pe-1" aria-hidden>
          {checking ? <Loader2 className="size-4 animate-spin text-ink-3" /> : usable ? <Check className="size-4 text-good" /> : <XCircle className="size-4 text-bad" />}
        </span>
      </div>
      <p id="site-name-status" role="status" aria-live="polite" className={cn("mt-2 min-h-5 text-[13px]", checking ? "text-ink-3" : usable ? "text-good" : "text-bad")}>
        {checking ? "Checking…" : result?.message}
      </p>
      {!checking && !!result?.ideas.length && (
        <div className="mt-2">
          <p className="text-[12.5px] text-ink-3">These are free:</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {result.ideas.map((n) => (
              <button key={n} type="button" onClick={() => onChange(n)} disabled={disabled}
                className="inline-flex items-center gap-1 rounded-full border border-line-2 bg-panel px-3 py-1 text-[12.5px] font-medium hover:border-accent hover:text-accent">
                <Check className="size-3 text-good" />{siteAddress(n)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Shown before a website goes live: pick its web address (checked live), then publish.
 * `publish` does the actual publishing once the address is saved, and is given the address chosen.
 */
export function PublishAddressDialog({ siteId, slug, onClose, publish }: {
  siteId: string;
  slug: string;
  onClose: () => void;
  publish: (name: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [value, setValue] = useState(slug);
  const check = useSiteNameCheck(value, siteId);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const go = () => start(async () => {
    setError("");
    if (check.name !== slug) {
      const r = await changeSlug(siteId, check.name);
      if (!r.ok) { setError(r.error); return; }
    }
    const r = await publish(check.name);
    if (!r.ok) setError(r.error ?? "Something went wrong");
  });

  // Rendered on the page body so a moving/animated parent can't shift it off-screen.
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[2px]" onClick={busy ? undefined : onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="pick-address-title" className="relative w-full max-w-lg rounded-[24px] bg-panel p-6 shadow-[0_40px_120px_-20px_rgba(0,0,0,.45)] animate-fade-up sm:p-7" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} disabled={busy} className="absolute end-4 top-4 inline-flex size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-soft hover:text-ink" aria-label="Close"><X className="size-4" /></button>
        <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Globe className="size-5" /></span>
        <h2 id="pick-address-title" className="mt-4 text-[20px] font-semibold tracking-tight">Choose your web address</h2>
        <p className="mt-1 text-[14px] text-ink-3">This is where people will find your website. It&apos;s free and comes with a secure padlock (HTTPS). You can change it later in Settings.</p>
        <form className="mt-5" onSubmit={(e) => { e.preventDefault(); if (check.usable) go(); }}>
          <SiteNameField value={value} onChange={(v) => { setValue(v); setError(""); }} check={check} disabled={busy} autoFocus />
          {error && <p className="mt-2 text-[13px] text-bad">{error}</p>}
          <button disabled={!check.usable || busy}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 text-[14.5px] font-semibold text-on-ink hover:bg-ink-hover disabled:opacity-50">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />}
            <span className="truncate">{check.usable ? `Publish at ${siteAddress(check.name)}` : "Publish"}</span>
          </button>
        </form>
      </div>
    </div>,
    document.body,
  );
}
