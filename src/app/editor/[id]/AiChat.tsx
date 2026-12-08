"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Check, ImageIcon, Layers, Loader2, Palette, Plus, Sparkles, SquarePen, Square, Type, Undo2, Wand2, X, FileText } from "lucide-react";
import { GhostCharacter } from "@/components/helper/CaspaHelper";
import type { SectionType, SiteDoc } from "@/lib/site/schema";
import { cn } from "@/lib/utils";

export type ChatStatus = "pending" | "kept" | "discarded" | "reverted";
export type ChatMsg = {
  id: string; role: "user" | "ai"; text: string;
  changes?: string[]; error?: boolean; stopped?: boolean; target?: string; status?: ChatStatus; secs?: number;
};
export type Proposal = { doc: SiteDoc; changes: string[]; msgId: string };
export type ChatTarget = { id: string; type: SectionType; label: string } | null;

const uid = () => Math.random().toString(36).slice(2, 10);

/**
 * The conversation with the AI editor. It lives in the Editor (not the panel) so switching layouts or tabs keeps it,
 * and it is kept for this browser tab so a refresh doesn't lose it.
 */
export function useAiChat(siteId: string) {
  const key = `caspa-ai-chat:${siteId}`;
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(key);
      // A preview that was never kept is gone after a refresh, so it reads as discarded.
      if (raw) setMessages((JSON.parse(raw) as ChatMsg[]).map((m) => (m.status === "pending" ? { ...m, status: "discarded" } : m)));
    } catch { /* storage can be unavailable; the chat still works */ }
    loaded.current = true;
  }, [key]);
  useEffect(() => {
    if (!loaded.current) return;
    try { sessionStorage.setItem(key, JSON.stringify(messages.slice(-40))); } catch { /* ignore */ }
  }, [key, messages]);

  const mark = useCallback((id: string, status: ChatStatus) => setMessages((ms) => ms.map((m) => (m.id === id ? { ...m, status } : m))), []);
  const stop = useCallback(() => abort.current?.abort(), []);
  const clear = useCallback(() => { abort.current?.abort(); setMessages([]); }, []);

  const send = useCallback(async (instruction: string, opts: { doc: SiteDoc; pageId: string; target: ChatTarget; live: boolean; onProposal: (p: Proposal) => void }) => {
    const text = instruction.trim();
    if (!text || abort.current) return;
    const history = messages.filter((m) => !m.error && !m.stopped).slice(-6)
      .map((m) => ({ role: m.role, text: (m.changes?.length ? `${m.text} Changes: ${m.changes.join("; ")}` : m.text).slice(0, 500) }));
    setMessages((ms) => [...ms, { id: uid(), role: "user", text, target: opts.target?.label }]);
    const ctrl = new AbortController();
    abort.current = ctrl;
    setBusy(true);
    const t0 = Date.now();
    setStartedAt(t0);
    try {
      const res = await fetch("/api/ai/edit", {
        method: "POST", headers: { "content-type": "application/json" }, signal: ctrl.signal,
        body: JSON.stringify({ siteId, doc: opts.doc, instruction: text, pageId: opts.pageId, sectionId: opts.target?.id, history }),
      });
      const json = await res.json().catch(() => ({ error: "Unexpected response" }));
      if (!res.ok) throw new Error(json.error || "Something went wrong.");
      const secs = Math.max(1, Math.round((Date.now() - t0) / 1000));
      if (!json.changes?.length) {
        setMessages((ms) => [...ms, { id: uid(), role: "ai", secs, text: opts.live ? "I didn't find anything to change for that. Could you say a little more about what you'd like?" : "In demo mode I couldn't match that to a change. Try one of the suggestions, or add a Claude API key to unlock free-form editing." }]);
      } else {
        const id = uid();
        setMessages((ms) => [...ms, { id, role: "ai", secs, status: "pending", changes: json.changes, text: json.changes.length === 1 ? "Here's the change. It's showing on the page now." : `Here are ${json.changes.length} changes. They're showing on the page now.` }]);
        opts.onProposal({ doc: json.doc, changes: json.changes, msgId: id });
      }
    } catch (e) {
      if (ctrl.signal.aborted) setMessages((ms) => [...ms, { id: uid(), role: "ai", stopped: true, text: "Stopped. Nothing was changed." }]);
      else setMessages((ms) => [...ms, { id: uid(), role: "ai", error: true, text: e instanceof Error ? e.message : "Something went wrong." }]);
    } finally {
      abort.current = null;
      setBusy(false);
    }
  }, [messages, siteId]);

  return { messages, busy, startedAt, send, stop, clear, mark };
}
export type AiChatState = ReturnType<typeof useAiChat>;

/** Suggestions for the selected section. Every one of these works in demo mode too. */
function sectionIdeas(type: SectionType): { text: string; icon: typeof Sparkles }[] {
  const look = [
    { text: "Give it a dark background", icon: Palette },
    { text: "Give it more space", icon: Layers },
  ];
  if (type === "hero") return [{ text: "Rewrite the headline", icon: Type }, { text: "Replace the photo", icon: ImageIcon }, ...look, { text: "Centre the text", icon: Wand2 }];
  if (type === "textImage") return [{ text: "Rewrite the text", icon: Type }, { text: "Replace the photo", icon: ImageIcon }, { text: "Give it a soft background", icon: Palette }, { text: "Move it up", icon: ArrowUp }];
  return [...look, { text: "Move it up", icon: ArrowUp }, { text: "Duplicate it", icon: Plus }];
}

const PAGE_IDEAS: { group: string; items: { text: string; icon: typeof Sparkles }[] }[] = [
  { group: "Style", items: [{ text: "Make it more premium", icon: Wand2 }, { text: "Change the colours to black and gold", icon: Palette }, { text: "Use rounder corners", icon: Square }] },
  { group: "Words & photos", items: [{ text: "Rewrite the headline", icon: Type }, { text: "Replace the hero image", icon: ImageIcon }] },
  { group: "Add", items: [{ text: "Add a pricing section", icon: Plus }, { text: "Add customer testimonials", icon: Plus }, { text: "Add an FAQ page", icon: FileText }] },
];

function Avatar({ busy, size = "md" }: { busy?: boolean; size?: "sm" | "md" }) {
  return (
    <span className={cn("relative flex shrink-0 items-center justify-center bg-gradient-to-br from-[#efedff] to-[#dcd8fb] ring-1 ring-inset ring-accent/15", size === "md" ? "size-10 rounded-[14px]" : "size-7 rounded-[10px]")}>
      <GhostCharacter mood={busy ? "think" : "idle"} look={{ x: 0, y: 0 }} className={cn("-translate-x-[2px]", size === "md" ? "size-8" : "size-[22px]")} />
    </span>
  );
}

export function AiChat({ chat, live, canEdit, doc, pageId, pageTitle, target, onClearTarget, proposal, compare, onCompare, onProposal, onKeep, onDiscard, onRevert, canRevert, composerRef, className }: {
  chat: AiChatState; live: boolean; canEdit: boolean; doc: SiteDoc; pageId: string; pageTitle: string;
  target: ChatTarget; onClearTarget: () => void;
  proposal: Proposal | null; compare: boolean; onCompare: (v: boolean) => void; onProposal: (p: Proposal) => void;
  onKeep: () => void; onDiscard: () => void; onRevert: (msgId: string) => void; canRevert: (msgId: string) => boolean;
  composerRef?: React.RefObject<HTMLTextAreaElement | null>; className?: string;
}) {
  const { messages, busy, startedAt } = chat;
  const [text, setText] = useState("");
  const [now, setNow] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const input = composerRef ?? ownRef;

  useEffect(() => { if (messages.length || busy) scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" }); }, [messages.length, busy, proposal]);
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [busy]);
  // Grow the composer with its text, up to a few lines.
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 168) + "px";
  }, [text, input]);

  const locked = !canEdit || busy || !!proposal;
  const send = (instruction: string) => {
    if (locked || !instruction.trim()) return;
    setText("");
    chat.send(instruction, { doc, pageId, target, live, onProposal });
  };
  const ideas = target ? sectionIdeas(target.type) : null;
  const elapsed = busy ? Math.max(0, Math.round(((now || startedAt) - startedAt) / 1000)) : 0;

  return (
    <div className={cn("flex h-full min-h-0 flex-col bg-panel", className)}>
      {/* header */}
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Avatar busy={busy} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold leading-tight tracking-tight">Caspa AI</p>
          <p className="flex items-center gap-1.5 text-[12px] text-ink-3">
            <span className={cn("size-1.5 rounded-full", busy ? "animate-pulse bg-accent" : live ? "bg-good" : "bg-warn")} />
            {busy ? "Working on your site…" : live ? "Can change anything on your site" : "Demo mode"}
          </p>
        </div>
        {messages.length > 0 && (
          <button onClick={chat.clear} disabled={busy} title="Start a new conversation" className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-ink-3 transition hover:bg-soft hover:text-ink disabled:opacity-40">
            <SquarePen className="size-3.5" />New chat
          </button>
        )}
      </div>

      {/* conversation */}
      <div ref={scroller} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="animate-fade-up">
            <div className="rounded-[20px] bg-gradient-to-br from-[#f4f2ff] via-white to-white p-4 ring-1 ring-inset ring-accent/10">
              <p className="text-[17px] font-semibold tracking-tight">{target ? `What should change in the ${target.label} section?` : "What would you like to change?"}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-3">
                Ask in plain words. You&apos;ll see it on the <strong className="font-medium text-ink-2">{pageTitle}</strong> page first, and nothing is kept until you say so.
              </p>
            </div>
            {ideas ? (
              <IdeaGrid ideas={ideas} disabled={locked} onPick={send} />
            ) : PAGE_IDEAS.map((g, gi) => (
              <div key={g.group} className="mt-4">
                <p className="mb-2 px-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-3">{g.group}</p>
                <div className="flex flex-wrap gap-1.5">
                  {g.items.map((idea, i) => (
                    <button key={idea.text} disabled={locked} onClick={() => send(idea.text)} style={{ animationDelay: `${(gi * 3 + i) * 40}ms` }}
                      className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-white py-1.5 ps-2 pe-3 text-[12.5px] font-medium text-ink-2 transition hover:-translate-y-px hover:border-accent/30 hover:text-ink hover:shadow-[0_8px_18px_-10px_rgba(80,67,192,.5)] disabled:opacity-50 animate-build-in">
                      <span className="flex size-5 items-center justify-center rounded-full bg-soft text-ink-3 transition group-hover:bg-accent-soft group-hover:text-accent"><idea.icon className="size-3" /></span>{idea.text}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {!live && <p className="mt-5 rounded-xl bg-warn-soft px-3 py-2.5 text-[12px] leading-snug text-warn">Demo mode understands common requests: colours, style, sections, pages, headlines and photos. Add a Claude API key and it can do anything you describe.</p>}
          </div>
        )}

        {messages.map((m) => m.role === "user" ? (
          <div key={m.id} className="flex flex-col items-end gap-1 animate-fade-up">
            {m.target && <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent"><Layers className="size-3" />{m.target}</span>}
            <p className="max-w-[88%] whitespace-pre-wrap rounded-[18px] rounded-br-md bg-ink px-3.5 py-2.5 text-[13.5px] leading-relaxed text-white">{m.text}</p>
          </div>
        ) : (
          <div key={m.id} className="flex gap-2.5 animate-fade-up">
            <Avatar size="sm" />
            <div className={cn("min-w-0 flex-1 rounded-[18px] rounded-tl-md text-[13.5px] leading-relaxed",
              m.error ? "bg-bad-soft px-3.5 py-2.5 text-bad" : m.changes ? "border border-line bg-white shadow-[0_10px_30px_-18px_rgba(21,17,51,.35)]" : "bg-soft px-3.5 py-2.5 text-ink-2")}>
              {m.changes ? (
                <>
                  <div className="px-3.5 pt-3">
                    <p className="text-ink-2">{m.text}</p>
                    <ul className="mt-2.5 space-y-1.5">
                      {m.changes.map((c, j) => (
                        <li key={j} className="flex gap-2 text-[13px]">
                          <span className={cn("mt-[3px] flex size-4 shrink-0 items-center justify-center rounded-full", m.status === "discarded" || m.status === "reverted" ? "bg-soft text-ink-3" : "bg-good-soft text-good")}><Check className="size-2.5" strokeWidth={3} /></span>
                          <span className={cn(m.status === "discarded" || m.status === "reverted" ? "text-ink-3 line-through decoration-ink/20" : "text-ink")}>{c}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-3 border-t border-line px-2 py-2">
                    {m.status === "pending" && proposal?.msgId === m.id ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <div className="flex items-center rounded-[10px] bg-soft p-0.5 text-[12px] font-medium" role="group" aria-label="Compare">
                          <button onClick={() => onCompare(true)} aria-pressed={compare} className={cn("rounded-lg px-2.5 py-1 transition", compare ? "bg-white text-ink shadow-sm" : "text-ink-3 hover:text-ink")}>Before</button>
                          <button onClick={() => onCompare(false)} aria-pressed={!compare} className={cn("rounded-lg px-2.5 py-1 transition", !compare ? "bg-white text-ink shadow-sm" : "text-ink-3 hover:text-ink")}>After</button>
                        </div>
                        <span className="flex-1" />
                        <button onClick={onDiscard} className="h-8 rounded-[10px] px-3 text-[12.5px] font-medium text-ink-2 transition hover:bg-soft hover:text-ink">Discard</button>
                        <button onClick={onKeep} className="inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-accent px-3 text-[12.5px] font-semibold text-white shadow-[0_6px_14px_-6px_rgba(80,67,192,.8)] transition hover:bg-accent-ink"><Check className="size-3.5" />Keep</button>
                      </div>
                    ) : m.status === "kept" ? (
                      <div className="flex items-center gap-2 px-1.5 text-[12.5px]">
                        <span className="inline-flex items-center gap-1 font-medium text-good"><Check className="size-3.5" />Kept</span>
                        <span className="flex-1" />
                        {canRevert(m.id) && <button onClick={() => onRevert(m.id)} disabled={busy || !!proposal} className="inline-flex h-7 items-center gap-1 rounded-lg px-2 font-medium text-ink-3 transition hover:bg-soft hover:text-ink disabled:opacity-40"><Undo2 className="size-3.5" />Undo this</button>}
                      </div>
                    ) : (
                      <p className="px-1.5 text-[12.5px] text-ink-3">{m.status === "reverted" ? "Undone" : "Not kept"}</p>
                    )}
                  </div>
                </>
              ) : (
                <p>{m.text}</p>
              )}
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex gap-2.5 animate-fade-up">
            <Avatar size="sm" busy />
            <div className="flex-1 overflow-hidden rounded-[18px] rounded-tl-md border border-accent/15 bg-gradient-to-r from-[#f6f5ff] to-white px-3.5 py-3">
              <div className="flex items-center gap-2 text-[13px] font-medium text-ink-2">
                <Loader2 className="size-3.5 animate-spin text-accent" />
                {elapsed < 4 ? "Reading your page…" : elapsed < 12 ? "Making the changes…" : "Checking everything looks right…"}
                <span className="ms-auto tabular-nums text-[12px] font-normal text-ink-3">{elapsed}s</span>
              </div>
              <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-accent/10"><div className="ai-progress h-full w-1/3 rounded-full bg-gradient-to-r from-accent to-[#8c84d6]" /></div>
              <button onClick={chat.stop} className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-line-2 bg-white px-2.5 py-1 text-[12px] font-medium text-ink-2 hover:text-ink"><Square className="size-3 fill-current" />Stop</button>
            </div>
          </div>
        )}

        {messages.length > 0 && !busy && !proposal && ideas && (
          <div className="ps-[38px]"><IdeaGrid ideas={ideas} disabled={locked} onPick={send} compact /></div>
        )}
      </div>

      {/* composer */}
      <div className="border-t border-line bg-panel p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[12px]">
          <span className="text-ink-3">Changing</span>
          {target ? (
            <span className="inline-flex min-w-0 items-center gap-1 rounded-full bg-accent-soft py-0.5 ps-2 pe-1 font-medium text-accent">
              <Layers className="size-3 shrink-0" /><span className="truncate">{target.label} section</span>
              <button onClick={onClearTarget} className="rounded-full p-0.5 hover:bg-accent/15" aria-label="Change the whole page instead" title="Change the whole page instead"><X className="size-3" /></button>
            </span>
          ) : (
            <span className="inline-flex min-w-0 items-center gap-1 rounded-full bg-soft px-2 py-0.5 font-medium text-ink-2"><FileText className="size-3 shrink-0" /><span className="truncate">{pageTitle} page</span></span>
          )}
          {!target && <span className="truncate text-ink-3">· click a section to focus on it</span>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(text); }}
          className={cn("rounded-[18px] border bg-white p-1.5 transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/10", proposal ? "border-line" : "border-line-2")}>
          <textarea ref={input} value={text} onChange={(e) => setText(e.target.value)} disabled={locked} rows={1} maxLength={2000} aria-label="Tell the AI what to change"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text); } }}
            placeholder={proposal ? "Keep or discard the preview first" : target ? `e.g. “Make this section feel warmer”` : "Describe a change…"}
            className="block max-h-[168px] min-h-[44px] w-full resize-none bg-transparent px-2.5 py-2 text-[14px] leading-relaxed outline-none placeholder:text-ink-3 disabled:cursor-not-allowed" />
          <div className="flex items-center justify-between ps-2.5">
            <span className="text-[11px] text-ink-3"><kbd className="font-sans">Enter</kbd> to send · <kbd className="font-sans">Shift+Enter</kbd> new line</span>
            {busy ? (
              <button type="button" onClick={chat.stop} className="flex size-9 items-center justify-center rounded-xl bg-ink text-white transition hover:bg-black" aria-label="Stop"><Square className="size-3.5 fill-current" /></button>
            ) : (
              <button type="submit" disabled={locked || !text.trim()} className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-[#8c84d6] text-white shadow-[0_6px_14px_-6px_rgba(80,67,192,.8)] transition hover:opacity-90 disabled:from-ink/15 disabled:to-ink/15 disabled:shadow-none" aria-label="Send"><ArrowUp className="size-4" /></button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function IdeaGrid({ ideas, disabled, onPick, compact }: { ideas: { text: string; icon: typeof Sparkles }[]; disabled: boolean; onPick: (t: string) => void; compact?: boolean }) {
  if (compact) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {ideas.map((i) => <button key={i.text} disabled={disabled} onClick={() => onPick(i.text)} className="rounded-full border border-line bg-white px-2.5 py-1 text-[11.5px] font-medium text-ink-2 transition hover:border-accent/40 hover:text-accent disabled:opacity-50">{i.text}</button>)}
      </div>
    );
  }
  return (
    <div className="mt-4 grid grid-cols-2 gap-2">
      {ideas.map((idea, i) => (
        <button key={idea.text} disabled={disabled} onClick={() => onPick(idea.text)} style={{ animationDelay: `${i * 50}ms` }}
          className="group flex flex-col items-start gap-2 rounded-2xl border border-line bg-white p-3 text-start text-[12.5px] font-medium leading-snug text-ink-2 transition hover:-translate-y-0.5 hover:border-accent/30 hover:text-ink hover:shadow-[0_10px_24px_-12px_rgba(80,67,192,.45)] disabled:opacity-50 animate-build-in">
          <span className="flex size-7 items-center justify-center rounded-lg bg-soft text-ink-3 transition group-hover:bg-accent-soft group-hover:text-accent"><idea.icon className="size-3.5" /></span>
          {idea.text}
        </button>
      ))}
    </div>
  );
}
