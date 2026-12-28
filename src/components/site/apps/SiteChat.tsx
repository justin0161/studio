"use client";

import { useEffect, useRef, useState } from "react";
import { contrastText } from "@/lib/site/theme";
import type { ChatAnswer, ChatLink, SiteChatSettings } from "@/lib/apps/site-chat";

type Msg = { role: "user" | "assistant"; text: string; links?: ChatLink[]; unknown?: boolean };
type Ask = (question: string, history: Msg[]) => Promise<ChatAnswer | { error: string }>;
type Send = (d: Record<string, string>) => Promise<{ ok: true } | { error: string }>;

const field = "w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-[14px] text-[#111] outline-none transition placeholder:text-black/40 focus:border-[var(--c-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--c-primary)_22%,transparent)]";

function Dots() {
  return (
    <span className="inline-flex items-center gap-1 py-1" aria-label="Typing">
      {[0, 1, 2].map((i) => <span key={i} className="size-1.5 rounded-full bg-black/35 motion-safe:animate-[c-dot_1s_ease-in-out_infinite]" style={{ animationDelay: `${i * 0.15}s` }} />)}
    </span>
  );
}

function ChatIcon({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.1A8 8 0 1 1 20 12Z" />
    </svg>
  );
}

/** A visitor's details, for a question the chat couldn't answer. Goes to the owner's Enquiries. */
function ContactCard({ question, send, onDone }: { question: string; send: Send; onDone: () => void }) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = Object.fromEntries([...new FormData(e.currentTarget).entries()].map(([k, v]) => [k, String(v)]));
    setState("sending"); setError("");
    const r = await send(d);
    if ("error" in r) { setError(r.error); setState("idle"); return; }
    setState("done"); onDone();
  }
  if (state === "done") {
    return <div className="rounded-2xl bg-[color-mix(in_srgb,var(--c-primary)_9%,white)] px-3.5 py-3 text-[13.5px] font-medium text-[#111]">Thanks, we&apos;ve got your message and we&apos;ll get back to you soon.</div>;
  }
  return (
    <form onSubmit={submit} className="space-y-2 rounded-2xl border border-black/[.08] bg-white p-3">
      <p className="text-[13px] font-semibold text-[#111]">Leave your details and we&apos;ll reply</p>
      <input name="name" maxLength={200} autoComplete="name" placeholder="Your name" aria-label="Your name" className={field} />
      <input name="email" type="email" maxLength={254} autoComplete="email" placeholder="Email" aria-label="Email" className={field} />
      <input name="phone" type="tel" maxLength={50} autoComplete="tel" placeholder="Or phone number" aria-label="Phone number" className={field} />
      <textarea name="message" rows={2} maxLength={2000} defaultValue={question} aria-label="Your question" className={`${field} resize-none`} />
      <input name="company_website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <button disabled={state === "sending"} className="h-10 w-full rounded-full bg-[var(--c-primary)] text-[14px] font-semibold text-[var(--c-on-primary)] transition hover:brightness-105 active:scale-[.98] disabled:opacity-60">
        {state === "sending" ? "Sending…" : "Send"}
      </button>
      {error && <p role="alert" className="text-[12.5px] text-[#b91c1c]">{error}</p>}
    </form>
  );
}

/**
 * The chat window. The live website passes `ask` and `send`, which call the server; the owner's
 * screen passes ones that answer on the spot from their draft, so they can test it as they edit.
 */
export function ChatPanel({ s, brand, logo, primary, suggestions, ask, send, onClose, storeKey, base = "", className = "" }: {
  s: SiteChatSettings; brand: string; logo?: string; primary: string; suggestions: string[];
  ask: Ask; send: Send; onClose?: () => void; storeKey?: string; base?: string; className?: string;
}) {
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    if (!storeKey || typeof window === "undefined") return [];
    try { return (JSON.parse(sessionStorage.getItem(storeKey) ?? "[]") as Msg[]).slice(-30); } catch { return []; }
  });
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [contactFor, setContactFor] = useState<number | null>(null);
  const [sent, setSent] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, busy, contactFor]);
  useEffect(() => { if (storeKey) try { sessionStorage.setItem(storeKey, JSON.stringify(msgs.slice(-30))); } catch {} }, [msgs, storeKey]);

  async function go(q: string) {
    const question = q.trim().slice(0, 500);
    if (!question || busy) return;
    const history = msgs;
    const next = [...msgs, { role: "user" as const, text: question }];
    setMsgs(next); setDraft(""); setBusy(true); if (!sent) setContactFor(null);
    const r = await ask(question, history).catch(() => ({ error: "Something went wrong. Please try again." }));
    setBusy(false);
    if ("error" in r) { setMsgs([...next, { role: "assistant", text: r.error }]); return; }
    const m: Msg = { role: "assistant", text: r.answer, links: r.links, unknown: !r.known };
    setMsgs([...next, m]);
    if (!r.known && !sent) setContactFor(next.length + 1);
  }

  const lastQuestion = [...msgs].reverse().find((m) => m.role === "user")?.text ?? "";
  const style = { "--c-primary": primary, "--c-on-primary": contrastText(primary) } as React.CSSProperties;
  const initial = (brand.trim()[0] ?? "?").toUpperCase();
  return (
    <div style={style} className={`flex flex-col overflow-hidden bg-white text-[#111] ${className}`}>
      {/* header */}
      <div className="flex shrink-0 items-center gap-3 border-b border-black/[.06] px-4 py-3">
        <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--c-primary)] text-[15px] font-bold text-[var(--c-on-primary)]">
          {logo ? <img src={logo} alt="" className="size-full bg-white object-contain p-1" /> : initial}
          <span className="absolute bottom-0 right-0 size-2.5 rounded-full bg-[#22c55e] ring-2 ring-white" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold leading-tight">{s.name}</p>
          <p className="truncate text-[12px] text-black/50">Replies straight away</p>
        </div>
        {!sent && contactFor === null && msgs.length > 0 && (
          <button type="button" onClick={() => setContactFor(msgs.length)} className="h-8 shrink-0 rounded-full px-3 text-[12.5px] font-semibold text-black/60 ring-1 ring-black/10 transition hover:bg-black/[.04] hover:text-black">Contact us</button>
        )}
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close chat" className="grid size-8 shrink-0 place-items-center rounded-full text-black/50 transition hover:bg-black/5 hover:text-black">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        )}
      </div>

      {/* conversation */}
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain bg-[#fafafa] px-3.5 py-4" aria-live="polite">
        <div className="max-w-[86%] rounded-[18px] rounded-bl-md bg-white px-3.5 py-2.5 text-[14px] leading-relaxed shadow-[0_1px_2px_rgba(0,0,0,.06)] ring-1 ring-black/[.05]">{s.greeting}</div>
        {msgs.length === 0 && suggestions.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {suggestions.map((q) => (
              <button key={q} type="button" onClick={() => go(q)} className="rounded-full bg-white px-3 py-1.5 text-start text-[13px] font-medium text-[#111] ring-1 ring-black/10 transition hover:ring-[var(--c-primary)]">{q}</button>
            ))}
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i}>
            {m.role === "user" ? (
              <div className="ms-auto w-fit max-w-[86%] whitespace-pre-wrap break-words rounded-[18px] rounded-br-md bg-[var(--c-primary)] px-3.5 py-2.5 text-[14px] leading-relaxed text-[var(--c-on-primary)]">{m.text}</div>
            ) : (
              <div className="max-w-[86%]">
                <div className="whitespace-pre-wrap break-words rounded-[18px] rounded-bl-md bg-white px-3.5 py-2.5 text-[14px] leading-relaxed shadow-[0_1px_2px_rgba(0,0,0,.06)] ring-1 ring-black/[.05]">{m.text}</div>
                {!!m.links?.length && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.links.map((l) => (
                      <a key={l.href} href={base + (l.href === "/" ? "" : l.href) || "/"} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[12.5px] font-semibold text-[#111] ring-1 ring-black/10 transition hover:ring-[var(--c-primary)]">
                        {l.label}<svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 17 17 7M8 7h9v9" /></svg>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
            {contactFor === i + 1 && <div className="mt-2.5 max-w-[92%]"><ContactCard question={lastQuestion} send={send} onDone={() => setSent(true)} /></div>}
          </div>
        ))}
        {contactFor === 0 && <ContactCard question="" send={send} onDone={() => setSent(true)} />}
        {busy && <div className="w-fit rounded-[18px] rounded-bl-md bg-white px-3.5 py-2 shadow-[0_1px_2px_rgba(0,0,0,.06)] ring-1 ring-black/[.05]"><Dots /></div>}
        <div ref={end} />
      </div>

      {/* composer */}
      <form onSubmit={(e) => { e.preventDefault(); go(draft); }} className="shrink-0 border-t border-black/[.06] bg-white p-2.5">
        <div className="flex items-end gap-2 rounded-[22px] bg-black/[.04] p-1.5 ps-3.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-[color-mix(in_srgb,var(--c-primary)_35%,transparent)]">
          <textarea ref={input} rows={1} value={draft} maxLength={500} onChange={(e) => setDraft(e.target.value)} placeholder="Ask a question…" aria-label="Ask a question"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(draft); } }}
            className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent py-2 text-[14.5px] outline-none placeholder:text-black/40" />
          <button disabled={!draft.trim() || busy} aria-label="Send" className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--c-primary)] text-[var(--c-on-primary)] transition active:scale-95 disabled:opacity-35">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19V5M5 12l7-7 7 7" /></svg>
          </button>
        </div>
        <p className="mt-1.5 text-center text-[10.5px] text-black/40">Answers come from this website. Please check anything important with us.</p>
      </form>
    </div>
  );
}

/** The live website: a chat button in the corner that opens the chat window. */
export function SiteChat({ slug, path, s, brand, logo, primary, suggestions, base, raise = 0 }: {
  slug: string; path: string; s: SiteChatSettings; brand: string; logo?: string; primary: string; suggestions: string[]; base: string;
  /** How many other corner buttons (WhatsApp, bookings) sit below it on the same side. */
  raise?: number;
}) {
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(false);
  const key = `maxxe-chat-${slug}`;
  useEffect(() => {
    // A gentle "ask us" label beside the button once per visit, after a moment.
    try { if (sessionStorage.getItem(`${key}-hint`)) return; } catch {}
    const t = setTimeout(() => { setHint(true); try { sessionStorage.setItem(`${key}-hint`, "1"); } catch {} }, 6000);
    const off = setTimeout(() => setHint(false), 16000);
    return () => { clearTimeout(t); clearTimeout(off); };
  }, [key]);
  useEffect(() => {
    if (!open) return;
    // No popups for the rest of the visit once someone opens the chat.
    try { sessionStorage.setItem(`maxxe-popup-${slug}`, "chat"); } catch {}
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const ask: Ask = async (question, history) => {
    const res = await fetch("/api/apps/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "ask", slug, path, question, history: history.slice(-8).map((m) => ({ role: m.role, text: m.text })) }) });
    const j = (await res.json().catch(() => ({}))) as ChatAnswer & { error?: string };
    return res.ok && typeof j.answer === "string" ? j : { error: j.error || "Something went wrong. Please try again." };
  };
  const send: Send = async (d) => {
    const res = await fetch("/api/apps/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...d, kind: "contact", slug, path }) });
    const j = (await res.json().catch(() => ({}))) as { error?: string };
    return res.ok ? { ok: true } : { error: j.error || "Couldn't send that." };
  };

  const left = s.side === "left";
  const bottom = ["bottom-5", "bottom-[5.25rem]", "bottom-[9.5rem]"][Math.min(raise, 2)];
  const panelBottom = ["sm:bottom-[5.5rem]", "sm:bottom-[9.75rem]", "sm:bottom-[14rem]"][Math.min(raise, 2)];
  const on = contrastText(primary);
  return (
    <>
      {open && (
        <div role="dialog" aria-label={s.name}
          className={`fixed inset-x-2 bottom-2 top-14 z-[67] flex sm:inset-x-auto sm:top-auto sm:h-[min(620px,calc(100dvh-7rem))] sm:w-[380px] ${left ? "sm:left-5" : "sm:right-5"} ${panelBottom} motion-safe:animate-[c-in_.3s_cubic-bezier(.2,1,.3,1)_both]`}>
          <ChatPanel s={s} brand={brand} logo={logo} primary={primary} suggestions={suggestions} ask={ask} send={send} onClose={() => setOpen(false)} storeKey={key} base={base}
            className="w-full rounded-[24px] shadow-[0_30px_80px_-20px_rgba(0,0,0,.4),0_0_0_1px_rgba(0,0,0,.06)]" />
        </div>
      )}
      <div className={`fixed z-[66] flex items-center gap-2.5 ${left ? "left-5 flex-row-reverse" : "right-5"} ${bottom} ${open ? "max-sm:hidden" : ""}`}>
        {hint && !open && (
          <button type="button" onClick={() => { setOpen(true); setHint(false); }} className="rounded-full bg-white px-3.5 py-2 text-[13.5px] font-semibold text-[#111] shadow-[0_10px_30px_-10px_rgba(0,0,0,.35),0_0_0_1px_rgba(0,0,0,.06)] motion-safe:animate-[c-in_.35s_both]">
            Questions? Ask us
          </button>
        )}
        <button type="button" onClick={() => { setOpen((o) => !o); setHint(false); }} aria-expanded={open} aria-label={open ? "Close chat" : s.name}
          style={{ background: primary, color: on }}
          className="grid size-14 place-items-center rounded-full shadow-[0_14px_34px_-10px_rgba(0,0,0,.45)] transition hover:-translate-y-0.5 active:scale-95">
          {open
            ? <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
            : <ChatIcon />}
        </button>
      </div>
    </>
  );
}
