"use client";

import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUp, Briefcase, CalendarRange, Crown, MessageCircle, Send, Square, Trash2 } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { AdsOut } from "@/components/employees/ads/AdsOut";
import { EmailOut } from "@/components/employees/email/EmailOut";
import { CompetitorsOut, ReceptionOut, EnquiryOut, ReviewOut, SeoOut } from "@/components/employees/Results";
import { AI_TEAM_PLAN, employeeById, isAlwaysOn, type AdsResult, type CompetitorsResult, type ReceptionResult, type EmailResult, type EnquiryResult, type MemberId, type ReviewResult, type SeoResult } from "@/lib/employees/roster";
import { CHAT_MEMBERS, CHIPS, INTRO, memberOf, type ChatCard, type ChatMessage } from "@/lib/employees/chat";
import { FORMAT_LABEL } from "@/lib/employees/social";
import { deskFor } from "@/lib/employees/desks";
import { cn } from "@/lib/utils";
import { POINTS_ON } from "@/lib/features";

type Props = {
  messages: ChatMessage[];
  initial: MemberId | null;
  /** A short status for each teammate, like "1 enquiry waiting". */
  statuses: Record<string, string>;
  unlocked: boolean; canEdit: boolean; guest: boolean;
  siteId: string | null;
  /** Just one conversation, with no list of chats (Ghozio's own page). */
  solo?: MemberId;
  className?: string;
};

const ME = "#f23c57";
const SEEN_KEY = "ghozio-chat-seen";
let tempSeq = 0;
const CHAT_LINK = /^\/app\/employees\?view=chat&with=([a-z]+)$/;

/* ------------------------------------------------------------------ "seen" markers, per device */

const seenListeners = new Set<() => void>();
function readSeen(): string {
  try { return localStorage.getItem(SEEN_KEY) ?? "{}"; } catch { return "{}"; }
}
function markSeen(member: MemberId) {
  try {
    const all = JSON.parse(readSeen()) as Record<string, string>;
    all[member] = new Date().toISOString();
    localStorage.setItem(SEEN_KEY, JSON.stringify(all));
  } catch { /* storage blocked */ }
  seenListeners.forEach((f) => f());
}
const subscribeSeen = (f: () => void) => { seenListeners.add(f); return () => { seenListeners.delete(f); }; };

/* ------------------------------------------------------------------ helpers */

function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
function dayLabel(iso: string) {
  const d = new Date(iso), today = new Date();
  const y = new Date(); y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
}
/** **bold** only; everything else is plain text. */
function Rich({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") && p.endsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>))}</>;
}

/* ------------------------------------------------------------------ the chat */

export function TeamChat(props: Props) {
  const router = useRouter();
  const [messages, setMessages] = useState(props.messages);
  const [open, setOpen] = useState<MemberId | null>(props.solo ?? props.initial);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<MemberId | null>(null);
  const [error, setError] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const seenRaw = useSyncExternalStore(subscribeSeen, readSeen, () => "{}");
  const seen = useMemo(() => { try { return JSON.parse(seenRaw) as Record<string, string>; } catch { return {}; } }, [seenRaw]);

  const byMember = useMemo(() => {
    const map = new Map<MemberId, ChatMessage[]>();
    for (const m of messages) map.set(m.member, [...(map.get(m.member) ?? []), m]);
    return map;
  }, [messages]);

  // Newest conversations first; teammates you haven't chatted to keep the team order.
  const order = useMemo(() => {
    const last = (id: MemberId) => byMember.get(id)?.at(-1)?.created_at ?? "";
    return [...CHAT_MEMBERS].sort((a, b) => last(b).localeCompare(last(a)) || CHAT_MEMBERS.indexOf(a) - CHAT_MEMBERS.indexOf(b));
  }, [byMember]);

  const thread = open ? byMember.get(open) ?? [] : [];
  const lastId = thread.at(-1)?.id;

  // Keep the newest message in view, and remember what's been read.
  useEffect(() => {
    if (!open) return;
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
    markSeen(open);
  }, [open, lastId, busy]);

  function choose(id: MemberId | null) {
    // On a single chat, another teammate's chat opens in the team chat.
    if (props.solo) { if (id && id !== props.solo) window.location.assign(`/app/employees?view=chat&with=${id}`); return; }
    setOpen(id); setError(""); setText("");
    const url = id ? `/app/employees?view=chat&with=${id}` : "/app/employees?view=chat";
    try { window.history.replaceState(null, "", url); } catch { /* ignore */ }
    if (id) setTimeout(() => input.current?.focus({ preventScroll: true }), 50);
  }

  async function send(raw: string) {
    const body = raw.trim();
    if (!open || !body || busy || !props.canEdit) return;
    const member = open;
    const temp: ChatMessage = { id: `tmp${++tempSeq}`, member, role: "user", body, card: null, created_at: new Date().toISOString() };
    setMessages((m) => [...m, temp]); setText(""); setBusy(member); setError("");
    try {
      const res = await fetch("/api/employees/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ member, text: body }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setError(j.error || "Something went wrong. Please try again."); setMessages((m) => m.filter((x) => x.id !== temp.id)); setText(body); return; }
      setMessages((m) => [...m.filter((x) => x.id !== temp.id), ...(j.user ? [j.user] : [temp]), ...(j.replies ?? [])]);
      // On Ghozio's page, what he knows is shown above the chat: keep it up to date.
      if (props.solo) router.refresh();
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
      setMessages((m) => m.filter((x) => x.id !== temp.id)); setText(body);
    } finally { setBusy(null); }
  }

  async function clear() {
    if (!open || !window.confirm("Clear this chat? The work they did stays in their history.")) return;
    const member = open;
    const res = await fetch("/api/employees/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ member, action: "clear" }) });
    if (res.ok) setMessages((m) => m.filter((x) => x.member !== member));
  }

  const lockedChat = !!open && !isAlwaysOn(open) && !props.unlocked;

  return (
    <div className={cn("flex overflow-hidden rounded-[26px] bg-panel shadow-card ring-1 ring-line", props.className ?? "h-[calc(100dvh-13.5rem)] min-h-[480px] lg:h-[calc(100dvh-12.5rem)]")}>
      {/* Conversations */}
      {!props.solo && <aside className={cn("w-full shrink-0 flex-col border-line md:flex md:w-[320px] md:border-e", open ? "hidden" : "flex")} aria-label="Chats">
        <div className="flex items-center justify-between px-5 pb-2 pt-5">
          <h2 className="text-[22px] font-bold tracking-tight">Chat</h2>
          <MessageCircle className="size-5 text-ink-3" />
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {order.map((id) => {
            const m = memberOf(id);
            const msgs = byMember.get(id) ?? [];
            const last = msgs.at(-1);
            const fresh = !!last && last.role === "employee" && (!seen[id] || seen[id] < last.created_at);
            return (
              <li key={id}>
                <button type="button" onClick={() => choose(id)} aria-current={open === id ? "true" : undefined}
                  className={cn("flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-start transition", open === id ? "bg-soft" : "hover:bg-soft/70")}>
                  <span className="relative flex size-14 shrink-0 items-center justify-center rounded-full p-[3px]" style={{ background: `linear-gradient(135deg, ${m.colors.from}, ${m.colors.to})` }}>
                    <span className="flex size-full items-center justify-center overflow-hidden rounded-full" style={{ background: m.colors.soft }}>
                      <EmployeeAvatar id={id} still className="size-[46px] translate-y-1" />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{m.name}</span>
                    <span className={cn("mt-0.5 flex items-center gap-1.5 truncate text-[12.5px]", fresh ? "font-semibold" : "text-ink-3")} style={fresh ? { color: m.colors.rim } : undefined}>
                      {fresh ? <Square className="size-3 shrink-0" style={{ fill: m.colors.rim, color: m.colors.rim }} />
                        : last?.role === "user" ? <Send className="size-3 shrink-0" /> : <MessageCircle className="size-3 shrink-0" />}
                      <span className="truncate">
                        {busy === id ? "Typing…" : fresh ? `New chat · ${ago(last!.created_at)}` : last ? `${last.role === "user" ? "Delivered" : "Opened"} · ${ago(last.created_at)}` : props.statuses[id] || "Tap to chat"}
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="border-t border-line px-5 py-3 text-[12px] leading-snug text-ink-3">Nothing is sent or posted without you. Drafts written by AI can make mistakes, so check them first.</p>
      </aside>}

      {/* The conversation */}
      <section className={cn("min-w-0 flex-1 flex-col", open ? "flex" : "hidden md:flex")} aria-label={open ? `Chat with ${memberOf(open).name}` : "Chat"}>
        {!open ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="flex -space-x-4">{CHAT_MEMBERS.slice(0, 5).map((id) => <EmployeeAvatar key={id} id={id} still className="size-16" />)}</div>
            <p className="mt-4 text-[17px] font-semibold">Chat with your team</p>
            <p className="mt-1 max-w-sm text-[14px] text-ink-3">Pick someone on the left. Ask them anything, or give them a job, like you would in a message.</p>
          </div>
        ) : (() => {
          const m = memberOf(open);
          const grad = `linear-gradient(135deg, ${m.colors.from}, ${m.colors.to})`;
          const desk = props.solo ? null : open === "caspa" ? null : deskFor(open);
          return (
            <>
              {/* Header */}
              <header className="flex items-center gap-3 border-b border-line px-3 py-2.5 sm:px-4">
                <button type="button" onClick={() => choose(null)} aria-label="Back to chats" className={cn("flex size-9 items-center justify-center rounded-full hover:bg-soft md:hidden", props.solo && "hidden")}><ArrowLeft className="size-5" /></button>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full p-[2.5px]" style={{ background: grad }}>
                  <span className="flex size-full items-center justify-center overflow-hidden rounded-full" style={{ background: m.colors.soft }}>
                    <EmployeeAvatar id={open} still className="size-9 translate-y-0.5" />
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-bold">{m.name}</span>
                  <span className="block truncate text-[12.5px]" style={{ color: busy === open ? m.colors.rim : undefined }}>{busy === open ? "Typing…" : <span className="text-ink-3">{m.title}</span>}</span>
                </span>
                {desk && <Link href={desk} title="Open their desk" aria-label="Open their desk" className="flex size-9 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-ink"><Briefcase className="size-[18px]" /></Link>}
                {thread.length > 0 && props.canEdit && <button type="button" onClick={clear} title="Clear chat" aria-label="Clear chat" className="flex size-9 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-red-600"><Trash2 className="size-[18px]" /></button>}
              </header>

              {/* Messages */}
              <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6" aria-live="polite">
                <div className="flex flex-col items-center pb-4 pt-2 text-center">
                  <EmployeeAvatar id={open} mood={busy === open ? "working" : "idle"} className="size-24" />
                  <p className="mt-1 text-[15px] font-bold">{m.name}</p>
                  <p className="text-[12.5px] text-ink-3">{m.title} · {m.nickname}</p>
                </div>
                <Runs member={open} items={[{ id: "intro", member: open, role: "employee", body: INTRO[open], card: null, created_at: thread[0]?.created_at ?? new Date().toISOString() }, ...thread]}
                  onChat={(id) => choose(id)} props={props} />
                {busy === open && (
                  <div className="mt-4">
                    <p className="text-[11.5px] font-bold uppercase tracking-wide" style={{ color: m.colors.rim }}>{m.name}</p>
                    <div className="mt-1 flex items-center gap-2 border-s-[3px] ps-3" style={{ borderColor: m.colors.rim }}>
                      <EmployeeAvatar id={open} mood="working" className="size-10" />
                      <span className="inline-flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="size-2 animate-bounce rounded-full" style={{ background: m.colors.rim, animationDelay: `${i * 0.15}s` }} />)}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Writing */}
              {lockedChat ? (
                <div className="border-t border-line p-4 text-center">
                  <p className="text-[14px] font-semibold">{`${m.name} works on the ${AI_TEAM_PLAN} plan.`}</p>
                  <div className="mt-2 flex flex-wrap justify-center gap-2">
                    <Link href="/app/billing#plans" className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13.5px] font-semibold text-white" style={{ background: grad }}><Crown className="size-4" />{`See the ${AI_TEAM_PLAN} plan`}</Link>
                    <button type="button" onClick={() => choose("caspa")} className="rounded-full bg-soft px-4 py-2 text-[13.5px] font-semibold">Chat with Ghozio</button>
                  </div>
                </div>
              ) : (
                <div className="border-t border-line px-3 pb-3 pt-2 sm:px-4">
                  {error && <p role="alert" className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-800 ring-1 ring-red-200">{error}</p>}
                  <div className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
                    {CHIPS[open].map((c) => (
                      <button key={c} type="button" onClick={() => send(c)} disabled={!!busy || !props.canEdit}
                        className="shrink-0 rounded-full bg-soft px-3 py-1.5 text-[12.5px] font-semibold text-ink-2 transition hover:text-ink disabled:opacity-50">{c}</button>
                    ))}
                  </div>
                  <form onSubmit={(ev) => { ev.preventDefault(); send(text); }} className="flex items-end gap-2">
                    <label htmlFor="chat-text" className="sr-only">{`Message ${m.name}`}</label>
                    <textarea id="chat-text" ref={input} value={text} onChange={(ev) => setText(ev.target.value)} rows={1} maxLength={4000}
                      onKeyDown={(ev) => { if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); send(text); } }}
                      disabled={!props.canEdit} placeholder={props.canEdit ? "Send a chat" : "You have view-only access"}
                      className="max-h-36 min-h-11 flex-1 resize-none rounded-[22px] bg-soft px-4 py-2.5 text-[15px] outline-none transition placeholder:text-ink-3 focus:ring-2 focus:ring-accent/30" />
                    <button type="submit" disabled={!text.trim() || !!busy || !props.canEdit} aria-label="Send"
                      className="flex size-11 shrink-0 items-center justify-center rounded-full text-white shadow transition disabled:opacity-40" style={{ background: grad }}>
                      <ArrowUp className="size-5" />
                    </button>
                  </form>
                </div>
              )}
            </>
          );
        })()}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ messages, Snapchat style: a name, a coloured line */

function Runs({ member, items, onChat, props }: { member: MemberId; items: ChatMessage[]; onChat: (id: MemberId) => void; props: Props }) {
  const m = memberOf(member);
  const out: ReactNode[] = [];
  let lastDay = "", lastRole = "";
  items.forEach((msg, i) => {
    const day = dayLabel(msg.created_at);
    if (i > 0 && day !== lastDay) {
      out.push(<p key={`d${msg.id}`} className="my-4 text-center text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">{day}</p>);
      lastRole = "";
    }
    if (i === 0) lastDay = day;
    lastDay = day;
    const mine = msg.role === "user";
    const color = mine ? ME : m.colors.rim;
    const head = msg.role !== lastRole;
    lastRole = msg.role;
    out.push(
      <div key={msg.id} className={cn(head ? "mt-4" : "mt-1")}>
        {head && <p className="text-[11.5px] font-bold uppercase tracking-wide" style={{ color }}>{mine ? "Me" : m.name}</p>}
        <div className="border-s-[3px] ps-3" style={{ borderColor: color }}>
          {msg.body && <p className="whitespace-pre-line break-words text-[15px] leading-relaxed"><Rich text={msg.body} /></p>}
          {msg.card && <div className="mt-2 max-w-2xl"><Card card={msg.card} onChat={onChat} props={props} /></div>}
        </div>
      </div>,
    );
  });
  return <>{out}</>;
}

function Card({ card, onChat, props }: { card: ChatCard; onChat: (id: MemberId) => void; props: Props }) {
  if (card.type === "upgrade") return (
    <div className="flex flex-wrap gap-2">
      <Link href="/app/billing#plans" className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13.5px] font-semibold text-white"><Crown className="size-4" />{`See the ${AI_TEAM_PLAN} plan`}</Link>
      {POINTS_ON && !props.guest && <Link href="/app/rewards" className="rounded-full bg-soft px-4 py-2 text-[13.5px] font-semibold">Upgrade with Ghozio Points</Link>}
    </div>
  );
  if (card.type === "links") return (
    <div className="flex flex-wrap gap-2">
      {card.links.map((l) => {
        const chat = l.href.match(CHAT_LINK);
        const cls = "inline-flex items-center gap-1 rounded-full bg-soft px-3.5 py-1.5 text-[13px] font-semibold transition hover:bg-black/[.06]";
        return chat && CHAT_MEMBERS.includes(chat[1] as MemberId)
          ? <button key={l.href} type="button" onClick={() => onChat(chat[1] as MemberId)} className={cls}>{l.label}<ArrowRight className="size-3.5" /></button>
          : <Link key={l.href} href={l.href} className={cls}>{l.label}<ArrowRight className="size-3.5" /></Link>;
      })}
    </div>
  );
  if (card.type === "plan") {
    const z = memberOf("ziggy");
    return (
      <div className="overflow-hidden rounded-[20px] ring-1 ring-line" style={{ background: `linear-gradient(150deg, ${z.colors.soft}, var(--color-panel, #fff) 70%)` }}>
        <div className="p-4">
          <p className="flex items-center gap-2 text-[15px] font-semibold"><CalendarRange className="size-4" style={{ color: z.colors.rim }} />{card.title}</p>
          {card.summary && <p className="mt-1 text-[13.5px] text-ink-2">{card.summary}</p>}
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {Object.entries(card.formats).map(([f, n]) => (
              <span key={f} className="rounded-full bg-panel px-2.5 py-1 text-[12px] font-semibold ring-1 ring-line">{n} × {FORMAT_LABEL[f as keyof typeof FORMAT_LABEL] ?? f}</span>
            ))}
          </div>
          <Link href="/app/employees/social" className="mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13.5px] font-semibold text-white" style={{ background: `linear-gradient(135deg, ${z.colors.from}, ${z.colors.to})` }}>
            Open Ziggy&apos;s studio<ArrowRight className="size-4" />
          </Link>
          {!card.live && <p className="mt-2 text-[12px] text-ink-3">Made from your website (template).</p>}
        </div>
      </div>
    );
  }
  // A draft or a check from one of the team
  const e = employeeById(card.employee);
  if (!e) return null;
  const data = card.result;
  switch (card.employee) {
    case "enquiry": return <EnquiryOut e={e} data={data as EnquiryResult} to={card.to} workId={card.workId} canEdit={props.canEdit} />;
    case "review": return <ReviewOut e={e} data={data as ReviewResult} reviewId={card.reviewId} canEdit={props.canEdit} workId={card.workId} />;
    case "email": return <EmailOut e={e} data={data as EmailResult} />;
    case "seo": return props.siteId ? <SeoOut e={e} data={data as SeoResult} siteId={props.siteId} canEdit={props.canEdit} workId={card.workId} /> : null;
    case "competitors": return <CompetitorsOut e={e} data={data as CompetitorsResult} />;
    case "reception": return <ReceptionOut e={e} data={data as ReceptionResult} workId={card.workId} canEdit={props.canEdit} />;
    case "ads": return <AdsOut e={e} data={data as AdsResult} />;
    default: return <Link href={`/app/employees/${card.employee}`} className="text-[13.5px] font-semibold underline">Open their desk</Link>;
  }
}
