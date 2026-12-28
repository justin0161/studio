"use client";

import { useEffect, useState } from "react";
import { contrastText } from "@/lib/site/theme";
import { popupFor, type Popup, type PopupSettings } from "@/lib/apps/popups";

type State = "idle" | "sending" | "done";

const field = "w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-[15px] text-[#111] outline-none transition placeholder:text-black/40 focus:border-[var(--a-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--a-primary)_25%,transparent)]";

/**
 * One popup, as visitors see it. Also the live preview on the owner's screen, so what they design
 * is exactly what goes on the website.
 */
export function PopupCard({ p, primary, state = "idle", error = "", onSubmit, onClose, preview = false }: {
  p: Popup; primary: string; state?: State; error?: string; preview?: boolean;
  onSubmit?: (data: Record<string, string>) => void; onClose?: () => void;
}) {
  const done = state === "done";
  const corner = p.layout === "corner";
  const style = { "--a-primary": primary, "--a-on-primary": contrastText(primary) } as React.CSSProperties;
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (preview) return;
    onSubmit?.(Object.fromEntries([...new FormData(e.currentTarget).entries()].map(([k, v]) => [k, String(v)])));
  };
  return (
    <div style={style} className={`relative w-full overflow-hidden bg-white text-[#111] shadow-[0_24px_60px_-18px_rgba(0,0,0,.35),0_0_0_1px_rgba(0,0,0,.05)] ${corner ? "max-w-[340px] rounded-[22px]" : "max-w-[400px] rounded-[26px]"}`}>
      <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 flex size-8 items-center justify-center rounded-full text-black/45 transition hover:bg-black/5 hover:text-black">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <div className={corner ? "p-5 pt-6" : "px-6 pb-6 pt-8 sm:px-7"}>
        {done ? (
          <div className="py-2 text-center">
            <span aria-hidden className="mx-auto flex size-12 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--a-primary)_14%,white)] text-[var(--a-primary)]">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </span>
            <p className="mt-3 text-[17px] font-semibold">{p.thanks}</p>
            {p.offer && <p className="mt-3 text-[14px] text-black/60">Your code<span className="mt-1.5 block"><span className="inline-block rounded-xl border-2 border-dashed border-[var(--a-primary)] px-3.5 py-1.5 font-mono text-[17px] font-bold tracking-wider text-[#111]">{p.offer}</span></span></p>}
            <button type="button" onClick={onClose} className="mt-5 text-[14px] font-semibold text-black/60 underline underline-offset-2">Close</button>
          </div>
        ) : (
          <>
            <p className={`pe-6 font-semibold leading-tight tracking-[-0.02em] ${corner ? "text-[18px]" : "text-[23px]"}`}>{p.headline}</p>
            {p.text && <p className="mt-2 text-[14.5px] leading-relaxed text-black/60">{p.text}</p>}
            <form onSubmit={submit} className="mt-4 space-y-2.5">
              {p.fields.name && <input name="name" maxLength={200} autoComplete="name" placeholder="Your name" aria-label="Your name" className={field} />}
              {p.fields.email && <input name="email" type="email" required={!p.fields.phone} maxLength={254} autoComplete="email" placeholder="Your email" aria-label="Your email" className={field} />}
              {p.fields.phone && <input name="phone" type="tel" required={!p.fields.email} maxLength={50} autoComplete="tel" placeholder="Your phone number" aria-label="Your phone number" className={field} />}
              {p.fields.message && <textarea name="message" rows={3} maxLength={2000} placeholder="What do you need?" aria-label="What do you need?" className={`${field} resize-none`} />}
              <input name="company_website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
              <button disabled={state === "sending"} className="h-12 w-full rounded-full bg-[var(--a-primary)] text-[15px] font-semibold text-[var(--a-on-primary)] shadow-[0_8px_20px_-8px_var(--a-primary)] transition hover:brightness-105 active:scale-[.98] disabled:opacity-60">
                {state === "sending" ? "Sending…" : p.button}
              </button>
              {error && <p role="alert" className="text-[13px] text-[#b91c1c]">{error}</p>}
              <p className="text-center text-[11.5px] text-black/40">We&apos;ll only use your details to reply to you.</p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

/** The live website: shows the right popup at the right moment, once, and sends what people enter to Enquiries. */
export function SitePopups({ slug, path, s, primary }: { slug: string; path: string; s: PopupSettings; primary: string }) {
  const p = popupFor(s, path);
  const key = p ? `maxxe-popup-${slug}-${p.id}` : "";
  const [show, setShow] = useState(false);
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!p) return;
    try {
      const seen = localStorage.getItem(key);
      // Sent it: never again. Closed it: not again for a while.
      if (seen === "sent") return;
      if (seen && Date.now() - Number(seen) < p.quiet * 86_400_000) return;
      // Only one popup per visit, across the whole website.
      if (sessionStorage.getItem(`maxxe-popup-${slug}`)) return;
    } catch {}
    const open = () => {
      // Someone already chatting (or shown a popup in another tab) isn't interrupted.
      try { if (sessionStorage.getItem(`maxxe-popup-${slug}`)) { cleanup(); return; } } catch {}
      setShow(true); try { sessionStorage.setItem(`maxxe-popup-${slug}`, "1"); } catch {} cleanup(); };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && (window.scrollY / max) * 100 >= p.scroll) open();
    };
    const onLeave = (e: MouseEvent) => { if (e.clientY <= 0 && !e.relatedTarget) open(); };
    let t: ReturnType<typeof setTimeout> | undefined;
    if (p.trigger === "scroll") window.addEventListener("scroll", onScroll, { passive: true });
    else if (p.trigger === "exit") {
      document.addEventListener("mouseout", onLeave);
      // Phones have no mouse to leave with, so they see it after a while instead.
      if (window.matchMedia("(hover: none)").matches) t = setTimeout(open, 25_000);
    } else t = setTimeout(open, p.delay * 1000);
    function cleanup() {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseout", onLeave);
      if (t) clearTimeout(t);
    }
    return cleanup;
  }, [p, key, slug]);

  if (!p || !show) return null;
  const close = () => {
    try { localStorage.setItem(key, state === "done" ? "sent" : String(Date.now())); } catch {}
    setShow(false);
  };
  async function submit(data: Record<string, string>) {
    setState("sending"); setError("");
    const res = await fetch("/api/apps/popups", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...data, slug, path, popup: p!.id }) });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) { setError(json.error || "Something went wrong."); setState("idle"); return; }
    try { localStorage.setItem(key, "sent"); } catch {}
    setState("done");
  }

  const card = <PopupCard p={p} primary={primary} state={state} error={error} onSubmit={submit} onClose={close} />;
  if (p.layout === "corner") {
    return <div role="dialog" aria-label={p.headline} className="fixed bottom-4 left-4 right-4 z-[68] flex justify-end sm:left-auto motion-safe:animate-[a-pop_.45s_cubic-bezier(.2,1.2,.4,1)_both]">{card}</div>;
  }
  return (
    <div className="fixed inset-0 z-[68] flex items-end justify-center p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={p.headline}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] motion-safe:animate-[a-fade_.25s_both]" onClick={close} />
      <div className="relative flex w-full justify-center motion-safe:animate-[a-pop_.45s_cubic-bezier(.2,1.2,.4,1)_both]">{card}</div>
    </div>
  );
}
