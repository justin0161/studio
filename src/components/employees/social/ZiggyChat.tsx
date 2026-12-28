"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUp, Undo2, X } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { FORMAT_LABEL, type BrandKit, type SocialPiece } from "@/lib/employees/social";
import type { CalItem } from "@/lib/employees/social-calendar";
import { POST_HELP, STUDIO_HELP, applyZig, parseDay, parseZig, type ZigIntent } from "@/lib/employees/ziggy-chat";
import type { Employee } from "@/lib/employees/roster";
import { PieceThumb, dayLabel } from "./WeekView";
import { cn } from "@/lib/utils";

type Msg = { from: "ziggy" | "me"; text: string };
type Chip = { label: string; intent: ZigIntent };

/** Ziggy's little face on a post: tap it to chat about that post. */
export function ZiggyFace({ onClick, className, label = "Chat with Ziggy about this post" }: { onClick: () => void; className?: string; label?: string }) {
  return (
    <button type="button" onClick={(ev) => { ev.stopPropagation(); onClick(); }} aria-label={label} title={label}
      className={cn("group/zf flex size-10 shrink-0 items-center justify-center rounded-full bg-[#ffe4f1] shadow-md ring-2 ring-white transition hover:scale-110 active:scale-95", !className?.includes("absolute") && "relative", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/employees/ziggy.webp" alt="" width={40} height={40} className="size-[120%] max-w-none -translate-y-[6%] object-contain" />
      <span aria-hidden className="absolute -end-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-[#db2777] text-[9px] font-bold text-white ring-2 ring-white">…</span>
    </button>
  );
}

const load = (key: string): Msg[] => {
  try { const v = JSON.parse(localStorage.getItem(key) ?? "[]"); return Array.isArray(v) ? v.filter((m) => m && (m.from === "ziggy" || m.from === "me") && typeof m.text === "string").slice(-40) : []; } catch { return []; }
};
const save = (key: string, msgs: Msg[]) => { try { localStorage.setItem(key, JSON.stringify(msgs.slice(-40))); } catch { /* private mode */ } };

type Props = {
  e: Employee;
  siteId: string;
  today: string;
  /** The post being talked about, or null to chat about the whole studio. */
  focus: { item: CalItem; kit: BrandKit } | null;
  photos: number;
  live: boolean;
  canEdit: boolean;
  busy: boolean;
  /** Something the owner already typed (from the box at the top of the studio). */
  first?: string;
  next: CalItem | null;
  onClose: () => void;
  onPiece: (item: CalItem, piece: SocialPiece) => void;
  onMove: (item: CalItem, date: string) => void;
  onRemove: (item: CalItem) => void;
  onRemix: (item: CalItem, ask: string) => Promise<string | null>;
  onOpen: (item: CalItem) => void;
  onWeek: () => void;
  onPost: (topic: string) => void;
  onCalendar: () => void;
};

export function ZiggyChat(p: Props) {
  const item = p.focus?.item ?? null;
  const key = `ziggy-chat:${p.siteId}:${item ? item.piece.id : "studio"}`;
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    const old = load(key);
    return old.length ? old : [{ from: "ziggy", text: item ? `What would you like to change about "${item.piece.headline}"? ${POST_HELP}` : `Hi! ${STUDIO_HELP}` }];
  });
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const history = useRef<SocialPiece[]>([]);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const sentFirst = useRef(false);
  const [undos, setUndos] = useState(0);
  const closeRef = useRef(p.onClose);
  useEffect(() => { closeRef.current = p.onClose; });
  const remember = (piece: SocialPiece) => { history.current.push(piece); setUndos(history.current.length); };

  useEffect(() => { save(key, msgs); list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); }, [key, msgs]);
  useEffect(() => {
    const k = (ev: KeyboardEvent) => { if (ev.key === "Escape") closeRef.current(); };
    document.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (window.matchMedia("(min-width: 640px)").matches) input.current?.focus();
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, []);

  const chips: Chip[] = !p.canEdit ? [] : item
    ? [
        { label: "Shorter", intent: { k: "shorter" } },
        { label: "Another design", intent: { k: "design" } },
        ...(p.photos > 1 && !item.piece.video ? [{ label: "Another photo", intent: { k: "photo" } } as Chip] : []),
        { label: "Move to tomorrow", intent: { k: "move", date: parseDay("tomorrow", p.today)! } },
        ...(p.live ? [{ label: "Fresh angle", intent: { k: "rewrite", ask: "A fresh hook and a new angle" } } as Chip] : []),
        ...(item.piece.status !== "approved" && item.piece.status !== "posted" ? [{ label: "Looks good", intent: { k: "approve" } } as Chip] : []),
      ]
    : [{ label: "Plan my week", intent: { k: "week" } }, { label: "What's next?", intent: { k: "next" } }, { label: "Show the calendar", intent: { k: "calendar" } }];

  const say = (t: string) => setMsgs((m) => [...m, { from: "ziggy", text: t }]);

  async function run(intent: ZigIntent, shown: string) {
    if (typing) return;
    setMsgs((m) => [...m, { from: "me", text: shown }]);
    setTyping(true);
    await new Promise((r) => setTimeout(r, 450));
    try {
      if (!p.canEdit) { say("You can look, but only people who can edit this website can change posts."); return; }
      if (item) {
        const piece = item.piece;
        switch (intent.k) {
          case "help": say(POST_HELP); return;
          case "undo": {
            const prev = history.current.pop();
            setUndos(history.current.length);
            if (!prev) { say("There's nothing to undo yet."); return; }
            p.onPiece(item, prev); say("Put it back how it was."); return;
          }
          case "move":
            if (intent.date < p.today) { say("That day has already gone. Pick today or a day after."); return; }
            remember(piece); p.onMove(item, intent.date); say(`Moved to ${dayLabel(intent.date)}.`); return;
          case "remove": p.onRemove(item); p.onClose(); return;
          case "rewrite": {
            if (piece.status === "posted") { say("This one's already posted, so I'll leave it as it is."); return; }
            if (!p.live) { say("Writing it again from scratch needs live AI, which isn't switched on yet. I can still make it shorter, change any line (\"change the headline to …\"), swap the design or photo, or move it."); return; }
            remember(piece);
            const err = await p.onRemix(item, intent.ask);
            if (err) { history.current.pop(); setUndos(history.current.length); say(err); } else say("Here's my new version. Say \"undo\" if you liked the old one better.");
            return;
          }
          default: {
            const r = applyZig(piece, intent, { photos: p.photos });
            if (r.piece) { remember(piece); p.onPiece(item, r.piece); }
            say(r.reply || POST_HELP);
          }
        }
        return;
      }
      switch (intent.k) {
        case "week": if (p.busy) { say("I'm already working on something. Give me a minute."); return; } p.onWeek(); say("On it! I'm planning your week now. It'll be on your calendar in about a minute."); return;
        case "post": if (p.busy) { say("I'm already working on something. Give me a minute."); return; } p.onPost(intent.topic); say(`Great idea. I'm making a post about "${intent.topic}" now.`); return;
        case "next":
          if (!p.next) { say("Nothing is waiting to be posted. Want me to plan your week?"); return; }
          say(`Next up is "${p.next.piece.headline}" (${FORMAT_LABEL[p.next.piece.format].toLowerCase()}) on ${dayLabel(p.next.date)}. Tap it on your calendar, or tap my face on it to change anything.`); return;
        case "calendar": p.onCalendar(); p.onClose(); return;
        case "unknown": say(`Want me to make a post about "${intent.text.slice(0, 80)}"? Say "make a post about …", or tap my face on any post to change it.`); return;
        default: say(STUDIO_HELP);
      }
    } finally { setTyping(false); }
  }

  const send = (raw: string) => {
    const t = raw.trim();
    if (!t) return;
    setText("");
    void run(parseZig(t, { today: p.today, post: !!item }), t);
  };
  useEffect(() => {
    if (p.first && !sentFirst.current) { sentFirst.current = true; send(p.first); }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only the first message, once
  }, []);

  const title = item ? "Chat about this post" : "Chat with Ziggy";
  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-end justify-center sm:items-stretch sm:justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" onClick={p.onClose} className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" />
      <div className="relative flex h-[88dvh] w-full flex-col overflow-hidden rounded-t-[26px] bg-panel shadow-2xl sm:h-auto sm:max-w-[26rem] sm:rounded-none sm:rounded-s-[26px]">
        <header className="flex items-center gap-3 border-b border-line px-4 py-3" style={{ background: `linear-gradient(90deg, ${p.e.colors.soft}, transparent)` }}>
          <EmployeeAvatar id="ziggy" mood={typing ? "working" : "idle"} className="size-16" />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold leading-tight">Ziggy</p>
            <p className="text-[12px] text-ink-3">{typing ? "Typing…" : "Your social media manager"}</p>
          </div>
          <button type="button" onClick={p.onClose} aria-label="Close" className="flex size-9 items-center justify-center rounded-full text-ink-3 hover:bg-soft hover:text-ink"><X className="size-5" /></button>
        </header>

        {item && p.focus && (
          <button type="button" onClick={() => p.onOpen(item)} className="flex items-center gap-3 border-b border-line px-4 py-2.5 text-start hover:bg-soft/60">
            <PieceThumb kit={p.focus.kit} piece={item.piece} index={item.index} className="w-12 shrink-0 rounded-lg ring-1 ring-line" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-semibold">{item.piece.headline}</span>
              <span className="block truncate text-[12px] text-ink-3">{`${dayLabel(item.date)} · ${FORMAT_LABEL[item.piece.format]}`}</span>
            </span>
            <span className="shrink-0 text-[12px] font-semibold" style={{ color: p.e.colors.rim }}>Open</span>
          </button>
        )}

        <div ref={list} className="flex-1 space-y-2.5 overflow-y-auto px-4 py-4" aria-live="polite">
          {msgs.map((m, i) => (
            <div key={i} className={cn("flex items-end gap-2", m.from === "me" && "justify-end")}>
              {m.from === "ziggy" && <EmployeeAvatar id="ziggy" still className="size-10" />}
              <p className={cn("max-w-[80%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-[14px] leading-snug", m.from === "me" ? "rounded-br-md text-white" : "rounded-bl-md bg-soft text-ink")}
                style={m.from === "me" ? { background: p.e.colors.rim } : undefined}>{m.text}</p>
            </div>
          ))}
          {typing && (
            <div className="flex items-end gap-2">
              <EmployeeAvatar id="ziggy" still className="size-10" />
              <span className="inline-flex gap-1 rounded-2xl rounded-bl-md bg-soft px-3.5 py-3">{[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full" style={{ background: p.e.colors.rim, animationDelay: `${i * 0.15}s` }} />)}</span>
            </div>
          )}
        </div>

        <div className="border-t border-line px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5">
          {chips.length > 0 && (
            <div className="-mx-3 mb-2 flex gap-1.5 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none]">
              {item && undos > 0 && (
                <button type="button" onClick={() => void run({ k: "undo" }, "Undo")} disabled={typing} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-soft px-3 py-1.5 text-[12.5px] font-semibold text-ink-2 hover:bg-line disabled:opacity-50"><Undo2 className="size-3.5" />Undo</button>
              )}
              {chips.map((c) => (
                <button key={c.label} type="button" onClick={() => void run(c.intent, c.label)} disabled={typing}
                  className="shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-semibold ring-1 transition hover:bg-soft disabled:opacity-50" style={{ color: p.e.colors.face, ["--tw-ring-color" as string]: `${p.e.colors.rim}55` }}>{c.label}</button>
              ))}
            </div>
          )}
          <form onSubmit={(ev) => { ev.preventDefault(); send(text); }} className="flex items-center gap-2">
            <input ref={input} value={text} onChange={(ev) => setText(ev.target.value)} maxLength={600} disabled={!p.canEdit}
              placeholder={item ? "Tell Ziggy what to change…" : "Ask Ziggy for anything…"} aria-label="Message Ziggy"
              className="min-w-0 flex-1 rounded-full border border-line bg-soft/60 px-4 py-2.5 text-[15px] outline-none focus:border-accent focus:bg-panel" />
            <button type="submit" disabled={!text.trim() || typing} aria-label="Send" className="flex size-10 shrink-0 items-center justify-center rounded-full text-white transition disabled:opacity-40" style={{ background: p.e.colors.rim }}>
              <ArrowUp className="size-5" />
            </button>
          </form>
        </div>
      </div>
    </div>,
    document.body,
  );
}
