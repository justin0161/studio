"use client";
import { TEAM_ON } from "@/lib/features";

import { createContext, Fragment, use, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUp, CalendarRange, Check, ChevronDown, ChevronUp, Crown, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { AdsOut } from "@/components/employees/ads/AdsOut";
import { EmailOut } from "@/components/employees/email/EmailOut";
import { CompetitorsOut, ReceptionOut, EnquiryOut, ReviewOut, SeoOut } from "@/components/employees/Results";
import { AI_TEAM_PLAN, employeeById, isAlwaysOn, type AdsResult, type CompetitorsResult, type ReceptionResult, type EmailResult, type EnquiryResult, type MemberId, type ReviewResult, type SeoResult } from "@/lib/employees/roster";
import { CHIPS, INTRO, NEW_SITE_CHIP, NEW_SITE_START, memberOf, websiteWant, type ChatCard, type ChatMessage } from "@/lib/employees/chat";
import { BuildCard, SiteCard, ThemesCard, WorkingCard, type ChatAct } from "./SiteCards";
import { FORMAT_LABEL } from "@/lib/employees/social";
import { staffById } from "@/lib/employees/staff";
import { CustomGhost } from "@/components/employees/CustomGhost";
import { COLORS, type CustomLook } from "@/lib/employees/custom";
import { cn } from "@/lib/utils";
import { POINTS_ON } from "@/lib/features";

type Props = {
  /** Who you're chatting with. */
  member: MemberId;
  messages: ChatMessage[];
  unlocked: boolean; canEdit: boolean; guest: boolean;
  siteId: string | null;
  /** "desk": a compact chat at the top of a teammate's page, which can be folded away. */
  variant?: "page" | "desk";
  className?: string;
  /** Words already typed in the box, ready to finish and send (the New website button uses this). */
  start?: string;
  /** Send the start words straight away (a request made on the homepage). */
  autoSend?: boolean;
  /** The chat that makes a new website: kept apart from every website's own chat until it's built. */
  draft?: boolean;
  /** An employee the owner made: who they are and how they look (member is then ignored). */
  custom?: CustomFace;
};
export type CustomFace = { key: string; name: string; job: string; look: CustomLook; lead: string; intro: string; chips: string[]; placeholder: string; editHref?: string };
type FaceColors = { soft: string; from: string; to: string; rim: string; body: string; face: string };
/** The face shown in the chat: a custom employee's drawn ghost, or one of the 3D team. */
const FaceCtx = createContext<{ look: CustomLook; name?: string; colors: FaceColors } | null>(null);
function Face({ id, mood, className, still }: { id: MemberId; mood?: "idle" | "working" | "happy"; className?: string; still?: boolean }) {
  const f = use(FaceCtx);
  return f ? <CustomGhost look={f.look} name={f.name} still={still} className={className} /> : <EmployeeAvatar id={id} mood={mood} still={still} className={className} />;
}
const customColors = (look: CustomLook): FaceColors => { const c = COLORS[look.color]; return { soft: c.soft, from: c.from, to: c.to, rim: c.rim, body: c.body, face: c.line }; };

const ME = "#f23c57";
const FOLD_KEY = "ghozio-chat-folded";
let tempSeq = 0;

/* ------------------------------------------------------------------ folded chats, per device */

const foldListeners = new Set<() => void>();
function readFolded(): string {
  try { return localStorage.getItem(FOLD_KEY) ?? ""; } catch { return ""; }
}
function setFolded(member: MemberId, folded: boolean) {
  try {
    const all = new Set(readFolded().split(",").filter(Boolean));
    if (folded) all.add(member); else all.delete(member);
    localStorage.setItem(FOLD_KEY, [...all].join(","));
  } catch { /* storage blocked */ }
  foldListeners.forEach((f) => f());
}
const subscribeFolded = (f: () => void) => { foldListeners.add(f); return () => { foldListeners.delete(f); }; };

/* ------------------------------------------------------------------ helpers */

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

/** A chat with one teammate. On their own page it sits at the top, above everything else. */
/** A photo's address in a message, e.g. one sent from the Media suite. */
const PHOTO_URL = /https:\/\/\S+?\.(?:jpe?g|png|webp|gif|avif)(?=[\s)"'.,!?]|$)/i;

/** Lets a card in the chat answer for the owner (like "Choose a name for me"); only the newest message's card may. */
const SayCtx = createContext<{ say: (t: string) => void; lastId?: string }>({ say: () => {} });

/** The soft, rounded-square tile each mascot sits on: a gentle gradient in their own colour. */
function faceTile(c: { soft: string; from: string; to: string }, big = false): React.CSSProperties {
  return {
    background: `radial-gradient(120% 90% at 30% 15%, #ffffff 0%, ${c.soft} 55%, ${c.from}40 100%)`,
    boxShadow: big ? `inset 0 0 0 1px ${c.from}38, 0 18px 40px -18px ${c.to}88` : `inset 0 0 0 1px ${c.from}38, 0 6px 14px -8px ${c.to}70`,
  };
}

export function TeamChat(props: Props) {
  return <FaceCtx value={props.custom ? { look: props.custom.look, name: props.custom.name, colors: customColors(props.custom.look) } : null}><TeamChatInner {...props} /></FaceCtx>;
}

function TeamChatInner(props: Props) {
  const router = useRouter();
  const open = (props.custom?.key ?? props.member) as MemberId;
  const desk = props.variant === "desk";
  const [messages, setMessages] = useState(() => props.messages.filter((m) => m.member === open));
  const [text, setText] = useState(props.autoSend ? "" : (props.start ?? ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  // Started with words in the box: put the cursor at the end, ready to type.
  useEffect(() => {
    const el = input.current;
    if (!props.start || !el || props.autoSend) return;
    el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  }, [props.start]);
  const foldedRaw = useSyncExternalStore(subscribeFolded, readFolded, () => "");
  const folded = desk && foldedRaw.split(",").includes(open);

  const thread = messages;
  const lastId = thread.at(-1)?.id;

  // Keep the newest message in view (inside the chat only, never the whole page).
  useEffect(() => {
    const el = scroller.current;
    // An empty chat starts at the top, so you see who you're talking to.
    if (el) el.scrollTop = lastId || busy ? el.scrollHeight : 0;
  }, [lastId, busy, folded]);
  // Cards grow after they load (a website preview, photos): stay at the newest message unless you've scrolled up.
  useEffect(() => {
    const el = scroller.current, inner = content.current;
    if (!el || !inner || typeof ResizeObserver === "undefined") return;
    let atEnd = true;
    const onScroll = () => { atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 120; };
    const ro = new ResizeObserver(() => { if (atEnd && lastId) el.scrollTop = el.scrollHeight; });
    el.addEventListener("scroll", onScroll, { passive: true });
    ro.observe(inner);
    return () => { ro.disconnect(); el.removeEventListener("scroll", onScroll); };
  }, [lastId]);

  async function send(raw: string) {
    const body = raw.trim();
    if (!body || busy || !props.canEdit) return;
    if (folded) setFolded(open, false);
    const temp: ChatMessage = { id: `tmp${++tempSeq}`, member: open, role: "user", body, card: null, created_at: new Date().toISOString() };
    setMessages((m) => [...m, temp]); setText(""); setBusy(true); setError("");
    try {
      const res = await fetch("/api/employees/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ member: open, text: body, draft: props.draft || undefined }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setError(j.error || "Something went wrong. Please try again."); setMessages((m) => m.filter((x) => x.id !== temp.id)); setText(body); return; }
      setMessages((m) => [...m.filter((x) => x.id !== temp.id), ...(j.user ? [j.user] : [temp]), ...(j.replies ?? [])]);
      // What they did can change the page below the chat (a new draft, what Morgan knows): keep it up to date.
      router.refresh();
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
      setMessages((m) => m.filter((x) => x.id !== temp.id)); setText(body);
    } finally { setBusy(false); }
  }

  // A request made on the homepage: send it once, then tidy the address so a refresh doesn't send it again.
  const autoSent = useRef(false);
  useEffect(() => {
    if (!props.autoSend || !props.start || autoSent.current) return;
    autoSent.current = true;
    window.history.replaceState(null, "", props.draft ? "/app?new=1" : "/app");
    void send(props.start);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  async function clear() {
    if (!window.confirm("Clear this chat? The work they did stays in their history.")) return;
    const res = await fetch("/api/employees/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ member: open, action: "clear" }) });
    if (res.ok) setMessages([]);
  }

  // Maxxe's card buttons (build, try a theme, undo, publish): the answer goes straight into the chat.
  const act: ChatAct = useCallback(async (action, body) => {
    setError("");
    const started = Date.now();
    try {
      const res = await fetch("/api/employees/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ member: open, action, ...body, draft: props.draft || undefined }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setError(j.error || "Something went wrong. Please try again."); return false; }
      const update = (ms: ChatMessage[]) => ms.map((x) => (j.message && x.id === j.message.id ? { ...x, card: j.message.card } : x));
      const add = (ms: ChatMessage[]) => [...ms, ...((j.replies ?? []) as ChatMessage[]).filter((r) => !ms.some((x) => x.id === r.id))];
      if (action === "build") {
        // Let the build play out (at least a few seconds, even when it's instant), then reveal it, then say so.
        await new Promise((r) => setTimeout(r, Math.max(0, started + 6500 - Date.now())));
        setMessages(update);
        setTimeout(() => setMessages(add), 2300);
        // The new website's chat now lives with the website: carry on there.
        if (props.draft && j.message?.card?.state === "done") window.history.replaceState(null, "", "/app");
      } else setMessages((ms) => add(update(ms)));
      // A new website, a new look or going live changes the rest of the dashboard too.
      router.refresh();
      return true;
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
      return false;
    }
  }, [open, router, props.draft]);
  const lastMine = [...thread].reverse().find((x) => x.role === "user");
  const working = busy && open === "maxxe" && lastMine ? websiteWant(lastMine.body.toLowerCase()) : null;

  const cu = props.custom;
  const lockedChat = !cu && !isAlwaysOn(open) && !props.unlocked && !staffById(open);
  const m = cu ? { ...memberOf("scout"), name: cu.name, title: cu.job, colors: customColors(cu.look) } : memberOf(open);
  const grad = `linear-gradient(135deg, ${m.colors.from}, ${m.colors.to})`;
  const iconBtn = "flex size-9 shrink-0 items-center justify-center rounded-full text-ink-3 transition hover:bg-soft hover:text-ink";
  // With the team off, the full-page chat is just you and one helper: Maxxe, or an AI employee.
  const simple = !desk && !TEAM_ON;
  const st = staffById(open);
  const face = cu
    ? { job: cu.job, lead: cu.lead, intro: cu.intro, chips: cu.chips, placeholder: cu.placeholder, checks: ["Made by you", "Free on every plan"] }
    : st
    ? { job: st.job, lead: st.lead, intro: st.intro, chips: st.chips, placeholder: st.placeholder, checks: st.apps.length ? ["Free on every plan", "Set up from your website"] : ["Knows your website", "Free on every plan"] }
    : { job: "Web Designer", lead: "I create your website.", intro: "I'm Maxxe. Ask me any time to make an edit.", chips: CHIPS[open].slice(0, 3), placeholder: "A website for my bakery in Leeds…", checks: ["No coding needed", "Free to start"] };
  const pick = (c: string) => {
    // "Create a new website" starts the sentence; the owner adds what the business is.
    if (c === NEW_SITE_CHIP) { setText(NEW_SITE_START); requestAnimationFrame(() => { const el = input.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }); return; }
    void send(c);
  };

  // The full-page chat: a slim header with who you're talking to, the conversation filling the
  // screen in a centred column, and the message box at the foot.
  if (simple) {
    const status = busy ? (working ? "Working on it…" : "Typing…") : "Online";
    return (
      <SayCtx value={{ say: (t) => void send(t), lastId }}>
      <section aria-label={`Chat with ${m.name}`} id="chat" className={cn("relative flex flex-col overflow-hidden", props.className)}>
        {/* Who you're talking to: always in view */}
        <header className="relative z-10 shrink-0 border-b border-line/70 bg-panel/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-2.5 sm:px-6">
            <span className="relative grid size-[3.25rem] shrink-0 place-items-center rounded-[16px]" style={faceTile(m.colors)}>
              <Face id={open} mood={busy ? "working" : "idle"} className="size-12 translate-y-0.5" />
              <span aria-hidden className={cn("absolute -bottom-0.5 -end-0.5 size-3.5 rounded-full ring-[2.5px] ring-panel", busy ? "animate-pulse bg-accent" : "bg-good")} />
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[15.5px] font-semibold tracking-[-0.01em]">{m.name}</span>
              <span className="block truncate text-[12.5px] text-ink-3">{face.job}<span aria-hidden> · </span><span className={busy ? "font-medium text-accent" : ""}>{status}</span></span>
            </span>
            {cu?.editHref && props.canEdit && (
              <Link href={cu.editHref} aria-label={`Change ${cu.name}`} title={`Change ${cu.name}`} className={iconBtn}><Pencil className="size-4" /></Link>
            )}
            {thread.length > 0 && props.canEdit && (
              <button type="button" onClick={clear} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-ink-2 ring-1 ring-line transition hover:bg-soft hover:text-ink">
                <Plus className="size-4" />New chat
              </button>
            )}
          </div>
        </header>

        {/* The conversation: everything else on the screen */}
        <div id={`chat-log-${open}`} ref={scroller} aria-live="polite" className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
          <div ref={content} className="mx-auto max-w-3xl px-4 pb-6 pt-5 sm:px-6 sm:pt-8">
            {!thread.length && (
              <div className="chat-rise">
                {/* A friendly hello at the top */}
                <div className="flex items-center gap-4">
                  <span className="relative grid size-20 shrink-0 place-items-center rounded-[24px] sm:size-24 sm:rounded-[28px]" style={faceTile(m.colors, true)}>
                    <Face id={open} mood="happy" className="size-[4.5rem] translate-y-1 sm:size-[5.5rem]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[1.6rem] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[2rem]">{`Hi, I'm ${m.name}`}</span>
                    <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-ink-3">
                      {face.checks.map((c) => <span key={c} className="inline-flex items-center gap-1"><Check className="size-3.5 text-good" strokeWidth={2.6} />{c}</span>)}
                    </span>
                  </span>
                </div>
                <p className="mt-5 text-[17px] leading-relaxed text-ink-2 sm:text-[18px]">
                  <strong className="font-semibold text-ink">{face.lead}</strong> {face.intro.replace(/^I'm \w+\.\s*/, "")}
                </p>
                {props.canEdit && (
                  <div className="mt-6 grid gap-2 sm:grid-cols-2">
                    {face.chips.map((c) => (
                      <button key={c} type="button" onClick={() => pick(c)} disabled={busy}
                        className="group flex items-center justify-between gap-3 rounded-2xl bg-panel px-4 py-3.5 text-start text-[14.5px] font-medium text-ink ring-1 ring-line transition hover:-translate-y-px hover:shadow-card hover:ring-black/10 active:scale-[.99] disabled:opacity-50">
                        <span className="inline-flex items-center gap-2.5"><Sparkles className="size-4 shrink-0" style={{ color: m.colors.rim }} />{c}</span>
                        <ArrowRight className="size-4 shrink-0 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <Bubbles member={open} items={thread} props={props} act={act} />
            {working && (working === "edit" || working === "look" || working === "show" || working === "create") ? <div className="mt-3"><WorkingCard what={working} /></div> : busy && (
              <div className="mt-4 flex items-center gap-2.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-[13px]" style={faceTile(m.colors)}><Face id={open} mood="working" className="size-9 translate-y-0.5" /></span>
                <span className="inline-flex gap-1 rounded-full bg-soft px-3.5 py-3">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full bg-ink-3" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>
              </div>
            )}
          </div>
        </div>

        {/* The message box */}
        <div className="shrink-0 px-3 pb-3 pt-1 sm:px-6 lg:pb-5">
          <div className="mx-auto max-w-3xl">
            {error && <p role="alert" className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-800 ring-1 ring-red-200">{error}</p>}
            <form onSubmit={(ev) => { ev.preventDefault(); send(text); }}
              className="flex items-end gap-2 rounded-[26px] bg-panel p-2 shadow-[0_1px_2px_rgba(15,23,42,.04),0_12px_32px_-12px_rgba(15,23,42,.18)] ring-1 ring-line transition focus-within:ring-2 focus-within:ring-accent/35">
              <label htmlFor={`chat-text-${open}`} className="sr-only">{`Message ${m.name}`}</label>
              <textarea id={`chat-text-${open}`} ref={input} value={text} rows={1} maxLength={4000}
                onChange={(ev) => { setText(ev.target.value); const el = ev.target; el.style.height = "auto"; el.style.height = `${Math.min(el.scrollHeight, 160)}px`; }}
                onKeyDown={(ev) => { if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); send(text); } }}
                disabled={!props.canEdit} placeholder={!props.canEdit ? "You have view-only access" : thread.length ? `Message ${m.name}…` : face.placeholder}
                className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-[16px] leading-snug outline-none placeholder:text-ink-3" />
              <button type="submit" disabled={!text.trim() || busy || !props.canEdit} aria-label="Send"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-white shadow-[0_6px_16px_-6px_rgba(108,71,255,.7)] transition hover:bg-accent-strong active:scale-95 disabled:bg-ink/15 disabled:shadow-none">
                <ArrowUp className="size-5" strokeWidth={2.4} />
              </button>
            </form>
            <p className="mt-2 text-center text-[11.5px] text-ink-3">{`${m.name} is AI and can make mistakes, so check anything important.`}</p>
          </div>
        </div>
      </section>
      </SayCtx>
    );
  }

  return (
    <SayCtx value={{ say: (t) => void send(t), lastId }}>
    <section aria-label={`Chat with ${m.name}`} id="chat"
      className={cn("flex scroll-mt-20 flex-col overflow-hidden", simple ? (thread.length ? "" : "lg:justify-center") : "rounded-[24px] bg-panel shadow-card ring-1 ring-line", desk ? "mb-6" : "", props.className ?? (desk ? "" : "h-[calc(100dvh-13.5rem)] min-h-[480px]"))}
      style={desk ? { background: `linear-gradient(180deg, ${m.colors.soft}, var(--color-panel, #fff) 120px)` } : undefined}>
      {/* Header */}
      <header className={cn("flex items-center gap-3 px-3 py-2.5 sm:px-4", !folded && "border-b border-line")}>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full p-[2.5px]" style={{ background: grad }}>
          <span className="flex size-full items-center justify-center overflow-hidden rounded-full" style={{ background: m.colors.soft }}>
            <Face id={open} still className="size-9 translate-y-0.5" />
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-bold">{desk ? `Chat with ${m.name}` : m.name}</span>
          <span className="block truncate text-[12.5px]" style={{ color: busy ? m.colors.rim : undefined }}>{busy ? "Typing…" : <span className="text-ink-3">{desk ? `${m.title} · ask anything, or give ${m.name} a job` : TEAM_ON ? m.title : "Online · here to help"}</span>}</span>
        </span>
        {thread.length > 0 && props.canEdit && !folded && <button type="button" onClick={clear} title="Clear chat" aria-label="Clear chat" className={cn(iconBtn, "hover:text-red-600")}><Trash2 className="size-[18px]" /></button>}
        {desk && (
          <button type="button" onClick={() => setFolded(open, !folded)} aria-expanded={!folded} aria-controls={`chat-log-${open}`}
            title={folded ? "Show the chat" : "Fold the chat away"} aria-label={folded ? "Show the chat" : "Fold the chat away"} className={iconBtn}>
            {folded ? <ChevronDown className="size-5" /> : <ChevronUp className="size-5" />}
          </button>
        )}
      </header>

      {/* Messages */}
      {!folded && (
        <div id={`chat-log-${open}`} ref={scroller} aria-live="polite"
          className={cn("min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6", desk ? "max-h-[min(380px,50dvh)]" : simple && !thread.length ? "flex-1 lg:flex-none" : "flex-1", simple && "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden")}>
          {!desk && (
            <div className="flex flex-col items-center pb-4 pt-2 text-center">
              <Face id={open} mood={busy ? "working" : "idle"} className="size-24" />
              <p className="mt-1 text-[15px] font-bold">{m.name}</p>
              <p className="text-[12.5px] text-ink-3">{TEAM_ON ? `${m.title} · ${m.nickname}` : "Your website helper. Ask me anything."}</p>
            </div>
          )}
          {<Runs act={act} member={open} items={[{ id: "intro", member: open, role: "employee", body: INTRO[open], card: null, created_at: thread[0]?.created_at ?? new Date().toISOString() }, ...thread]} props={props} />}
          {working && (working === "edit" || working === "look" || working === "show" || working === "create") ? <WorkingCard what={working} /> : busy && simple && (
            <div className="mt-3 flex items-end gap-2">
              <span className="inline-flex gap-1 rounded-[20px] rounded-bl-md bg-soft px-4 py-3.5">{[0, 1, 2].map((i) => <span key={i} className="size-2 animate-bounce rounded-full bg-ink-3" style={{ animationDelay: `${i * 0.15}s` }} />)}</span>
            </div>
          )}
          {busy && !simple && !working && (
            <div className="mt-4">
              <p className="text-[11.5px] font-bold uppercase tracking-wide" style={{ color: m.colors.rim }}>{m.name}</p>
              <div className="mt-1 flex items-center gap-2 border-s-[3px] ps-3" style={{ borderColor: m.colors.rim }}>
                <Face id={open} mood="working" className="size-10" />
                <span className="inline-flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="size-2 animate-bounce rounded-full" style={{ background: m.colors.rim, animationDelay: `${i * 0.15}s` }} />)}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Writing */}
      {lockedChat ? (
        <div className={cn("p-4 text-center", !folded && "border-t border-line")}>
          <p className="text-[14px] font-semibold">{`${m.name} works on the ${AI_TEAM_PLAN} plan.`}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Link href="/app/billing#plans" className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13.5px] font-semibold text-white" style={{ background: grad }}><Crown className="size-4" />{`See the ${AI_TEAM_PLAN} plan`}</Link>
            <Link href="/app/morgan" className="rounded-full bg-soft px-4 py-2 text-[13.5px] font-semibold">Chat with Morgan</Link>
          </div>
        </div>
      ) : (
        <div className={cn("px-3 pt-2 sm:px-4", simple ? "pb-3 lg:pb-5" : "pb-3", !folded && !simple && "border-t border-line")}>
          {error && <p role="alert" className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-800 ring-1 ring-red-200">{error}</p>}
          {(!simple || !thread.length) && <div className={cn(simple ? "mb-3 flex flex-wrap justify-center gap-2 max-lg:hidden" : "-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]")}>
            {(cu ? cu.chips : simple ? (st ? st.chips : CHIPS[open].slice(0, 6)) : CHIPS[open]).map((c) => (
              <button key={c} type="button" onClick={() => pick(c)} disabled={busy || !props.canEdit}
                className={cn("shrink-0 rounded-full font-semibold transition disabled:opacity-50", simple ? "bg-panel px-3.5 py-2 text-[13.5px] text-ink-2 shadow-card hover:text-accent" : "bg-soft px-3 py-1.5 text-[12.5px] text-ink-2 ring-1 ring-inset ring-line/60 hover:text-ink")}>{c}</button>
            ))}
          </div>}
          <form onSubmit={(ev) => { ev.preventDefault(); send(text); }} className={cn("flex items-end gap-2", simple && "rounded-[28px] bg-panel p-1.5 shadow-lift ring-1 ring-line focus-within:ring-accent/40")}>
            <label htmlFor={`chat-text-${open}`} className="sr-only">{`Message ${m.name}`}</label>
            <textarea id={`chat-text-${open}`} ref={input} value={text} onChange={(ev) => setText(ev.target.value)} rows={1} maxLength={4000}
              onKeyDown={(ev) => { if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); send(text); } }}
              disabled={!props.canEdit} placeholder={!props.canEdit ? "You have view-only access" : simple && !thread.length ? face.placeholder : `Message ${m.name}`}
              className={cn("max-h-36 min-h-11 flex-1 resize-none px-4 py-2.5 text-[15px] outline-none transition placeholder:text-ink-3", simple ? "bg-transparent" : "rounded-[22px] bg-soft focus:ring-2 focus:ring-accent/30")} />
            <button type="submit" disabled={!text.trim() || busy || !props.canEdit} aria-label="Send"
              className={cn("flex size-11 shrink-0 items-center justify-center rounded-full text-white shadow transition disabled:opacity-40", simple && "bg-accent hover:bg-accent-strong")} style={simple ? undefined : { background: grad }}>
              <ArrowUp className="size-5" />
            </button>
          </form>
          {simple && <p className="mt-2 text-center text-[12px] leading-snug text-ink-3 lg:hidden">{`${m.name} is an AI ${st || cu ? "employee" : "web designer"} and can make mistakes, so check anything important.`}</p>}
        </div>
      )}
    </section>
    </SayCtx>
  );
}

/* ------------------------------------------------------------------ messages, Snapchat style: a name, a coloured line */

/** Simple chat bubbles: yours on the right in the brand colour, Maxxe's on the left. */
const WIDE = new Set(["build", "site", "themes"]);

function Bubbles({ member, items, props, act }: { member: MemberId; items: ChatMessage[]; props: Props; act: ChatAct }) {
  const fc = use(FaceCtx);
  return (
    <div>
      {items.map((msg, i) => {
        const mine = msg.role === "user";
        // Their face starts each run of their messages.
        const first = !mine && items[i - 1]?.role !== "employee";
        const gap = i === 0 ? "" : items[i - 1]?.role === msg.role ? "mt-1.5" : "mt-5";
        return (
          <div key={msg.id} className={cn("chat-rise flex flex-wrap", gap, mine ? "justify-end" : "justify-start")}>
            {!mine && <span className="me-2.5 mt-0.5 w-10 shrink-0">{first && <span className="grid size-10 place-items-center rounded-[13px]" style={faceTile(fc?.colors ?? memberOf(member).colors)}><Face id={member} still className="size-9 translate-y-0.5" /></span>}</span>}
            <div className={cn("max-w-[85%] sm:max-w-[80%]", mine ? "items-end" : "min-w-0 flex-1 items-start")}>
              {msg.body && (() => {
                // A photo sent from the Media suite shows as the photo, not its long address.
                const pic = mine ? msg.body.match(PHOTO_URL)?.[0] : undefined;
                const words = pic ? msg.body.replace(pic, "").replace(/[\s:]+$/, "") : msg.body;
                return (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element -- the owner's own photo */}
                    {pic && <img src={pic} alt="" className="mb-1.5 ms-auto block max-h-48 max-w-[16rem] rounded-[18px] object-cover shadow-card ring-1 ring-line" />}
                    {words && (
                      <p className={cn("whitespace-pre-line break-words text-[15.5px] leading-relaxed", mine ? "rounded-[22px] rounded-br-lg bg-accent px-4 py-2.5 text-white shadow-[0_6px_18px_-10px_rgba(108,71,255,.6)]" : "w-fit max-w-full rounded-[22px] rounded-tl-lg bg-soft px-4 py-3 text-ink")}>
                        <Rich text={words} />
                      </p>
                    )}
                  </>
                );
              })()}
              {msg.card && !WIDE.has(msg.card.type) && <div className="mt-2"><Card card={msg.card} msgId={msg.id} props={props} act={act} /></div>}
            </div>
            {msg.card && WIDE.has(msg.card.type) && <div className="mt-2 w-full sm:ps-[3.125rem]"><Card card={msg.card} msgId={msg.id} props={props} act={act} /></div>}
          </div>
        );
      })}
    </div>
  );
}

function Runs({ member, items, props, act }: { member: MemberId; items: ChatMessage[]; props: Props; act: ChatAct }) {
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
          {msg.card && <div className="mt-2 max-w-2xl"><Card card={msg.card} msgId={msg.id} props={props} act={act} /></div>}
        </div>
      </div>,
    );
  });
  return <>{out}</>;
}

function Card({ card, msgId, props, act }: { card: ChatCard; msgId: string; props: Props; act: ChatAct }) {
  if (card.type === "name") return <NameCard msgId={msgId} />;
  if (card.type === "build") return <BuildCard card={card} msgId={msgId} act={act} />;
  if (card.type === "site") return <SiteCard card={card} msgId={msgId} act={act} />;
  if (card.type === "themes") return <ThemesCard card={card} act={act} />;
  if (card.type === "upgrade") return (
    <div className="flex flex-wrap gap-2">
      <Link href="/app/billing#plans" className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13.5px] font-semibold text-white"><Crown className="size-4" />{`See the ${AI_TEAM_PLAN} plan`}</Link>
      {POINTS_ON && !props.guest && <Link href="/app/rewards" className="rounded-full bg-soft px-4 py-2 text-[13.5px] font-semibold">Upgrade with Maxxe Points</Link>}
    </div>
  );
  if (card.type === "links") return (
    <div className="flex flex-wrap gap-2">
      {card.links.map((l) => {
        const cls = "inline-flex items-center gap-1 rounded-full bg-soft px-3.5 py-1.5 text-[13px] font-semibold transition hover:bg-black/[.06]";
        return <Link key={l.href} href={l.href} className={cls}>{l.label}<ArrowRight className="size-3.5" /></Link>;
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
  if (card.type !== "work") return null;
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

function NameCard({ msgId }: { msgId: string }) {
  const { say, lastId } = use(SayCtx);
  if (lastId !== msgId) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[13px] text-ink-3">Type it below, or</span>
      <button type="button" onClick={() => say("Choose a name for me")} className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3.5 py-1.5 text-[13px] font-semibold transition hover:bg-black/[.06]">
        <Sparkles className="size-3.5 text-accent" />Choose a name for me
      </button>
    </div>
  );
}
