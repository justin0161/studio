"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock, Copy, Handshake, Loader2, Mail, RefreshCw, ShieldCheck, X } from "lucide-react";
import { cn, formatDateTime } from "@/lib/utils";
import { cancelHandover, renewHandover, startHandover } from "@/app/actions/handover";

export type PendingHandover = { id: string; expired: boolean; clientEmail: string; clientName: string | null; keepCopy: boolean; expiresAt: string; createdAt: string };

const btn = "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-[13.5px] font-semibold transition disabled:opacity-50";
const btnDark = cn(btn, "bg-ink text-on-ink hover:bg-ink-hover");
const btnGhost = cn(btn, "border border-line-2 bg-panel text-ink hover:bg-soft");
const field = "h-11 w-full rounded-xl border border-line-2 bg-panel px-3 text-[14px] outline-none focus:border-accent focus:ring-4 focus:ring-accent/10";

const STEPS = [
  { title: "You send a private link", text: "Enter your client's email address. You get a link that only works for that address, once, for 14 days." },
  { title: "Your client signs in to their own account", text: "They create a free account or log in. No one shares a password." },
  { title: "The website becomes theirs", text: "It moves to their account with its photos, apps, enquiries and stats, and stays online at the same address. You lose access." },
];

function LinkBox({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); } };
  return (
    <div className="rounded-xl border border-good/30 bg-good-soft p-4">
      <p className="text-[13.5px] font-semibold text-good">Your private handover link is ready</p>
      <p className="mt-0.5 text-[13px] text-ink-2">Copy it now and send it to your client by email or message. For your security it isn&apos;t shown again. You can always make a new one.</p>
      <div className="mt-3 flex items-center gap-2 rounded-lg bg-panel p-1 ps-3">
        <span className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-ink-2">{link}</span>
        <button type="button" onClick={copy} className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-ink px-3 text-[12.5px] font-medium text-on-ink">
          {copied ? <><Check className="size-3.5" />Copied</> : <><Copy className="size-3.5" />Copy link</>}
        </button>
      </div>
    </div>
  );
}

export function HandoverPanel({ siteId, siteName, pending, canManage, isGuest }: { siteId: string; siteName: string; pending: PendingHandover | null; canManage: boolean; isGuest: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [keepCopy, setKeepCopy] = useState(true);
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  const run = (fn: () => Promise<{ ok: true; link?: string } | { ok: false; error: string }>) => start(async () => {
    setError("");
    const r = await fn();
    if (!r.ok) { setError(r.error); return; }
    setLink(r.link ?? "");
    router.refresh();
  });

  return (
    <div className="space-y-4">
      <section className="rounded-[18px] bg-panel p-6 shadow-card">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-ink"><Handshake className="size-5" /></span>
          <div>
            <h2 className="text-[16px] font-semibold tracking-[-0.01em]">Hand this website over to a client</h2>
            <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink-3">{`Built ${siteName} for someone else? Give it to them properly: it moves into their own account, so they own it and can edit it without you.`}</p>
          </div>
        </div>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-xl bg-soft p-4">
              <span className="flex size-6 items-center justify-center rounded-full bg-ink text-[12px] font-semibold text-on-ink">{i + 1}</span>
              <p className="mt-2.5 text-[13.5px] font-semibold">{s.title}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-3">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {link && <LinkBox link={link} />}

      {isGuest ? (
        <section className="rounded-[18px] bg-panel p-6 shadow-card text-[14px] text-ink-2">Create a free account first, so the handover can come from you.</section>
      ) : !canManage ? (
        <section className="rounded-[18px] bg-panel p-6 shadow-card text-[14px] text-ink-2">Only the owner or an admin of this workspace can hand websites over.</section>
      ) : pending ? (
        <section className="rounded-[18px] bg-panel p-6 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-[15px] font-semibold"><Clock className="size-4 text-warn" />{`Waiting for ${pending.clientName || pending.clientEmail} to accept`}</p>
              <p className="mt-1 flex items-center gap-1.5 text-[13.5px] text-ink-3"><Mail className="size-3.5" />{pending.clientEmail}</p>
              <p className="mt-1 text-[13px] text-ink-3">{`Started ${formatDateTime(pending.createdAt)}`} · {pending.expired ? <span className="font-medium text-bad">The link has expired. Make a new one.</span> : `Link expires ${formatDateTime(pending.expiresAt)}`}{pending.keepCopy && <> · You&apos;ll keep a copy</>}</p>
            </div>
          </div>
          <p className="mt-4 text-[13.5px] leading-relaxed text-ink-2">You keep full access until your client accepts. Lost the link, or it expired? Make a new one and the old link stops working.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button disabled={busy} onClick={() => run(() => renewHandover(pending.id, siteId))} className={btnDark}>{busy ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}Make a new link</button>
            <button disabled={busy} onClick={() => { if (confirm("Cancel this handover? The link will stop working.")) run(() => cancelHandover(pending.id, siteId)); }} className={cn(btnGhost, "text-bad")}><X className="size-4" />Cancel handover</button>
          </div>
        </section>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); run(() => startHandover(siteId, { email, name, message, keepCopy })); }} className="rounded-[18px] bg-panel p-6 shadow-card">
          <h2 className="text-[16px] font-semibold tracking-[-0.01em]">Who are you handing it to?</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-[13.5px] font-medium">Client&apos;s email address
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={cn(field, "mt-1.5")} placeholder="name@theirbusiness.com" autoComplete="off" maxLength={254} />
              <span className="mt-1 block text-[12.5px] font-normal text-ink-3">They must sign in with this address to accept.</span>
            </label>
            <label className="block text-[13.5px] font-medium">Client&apos;s name <span className="font-normal text-ink-3">(optional)</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className={cn(field, "mt-1.5")} maxLength={80} />
            </label>
          </div>
          <label className="mt-4 block text-[13.5px] font-medium">A note for your client <span className="font-normal text-ink-3">(optional)</span>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={600} className="mt-1.5 w-full rounded-xl border border-line-2 bg-panel px-3 py-2.5 text-[14px] outline-none focus:border-accent focus:ring-4 focus:ring-accent/10" placeholder="Here's your new website. Any questions, just ask." />
          </label>
          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-soft p-3.5 text-[13.5px]">
            <input type="checkbox" checked={keepCopy} onChange={(e) => setKeepCopy(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-accent)]" />
            <span><span className="font-medium">Keep a copy of the design for myself</span><span className="mt-0.5 block text-ink-3">An offline draft stays in your account for your portfolio or to reuse. It doesn&apos;t include your client&apos;s enquiries or data.</span></span>
          </label>
          {error && <p role="alert" className="mt-3 text-[13.5px] text-bad">{error}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button disabled={busy || !email.trim()} className={btnDark}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Handshake className="size-4" />}Create handover link</button>
            <span className="flex items-center gap-1.5 text-[12.5px] text-ink-3"><ShieldCheck className="size-3.5" />Nothing moves until your client accepts.</span>
          </div>
        </form>
      )}
      {error && pending && <p role="alert" className="text-[13.5px] text-bad">{error}</p>}
    </div>
  );
}
