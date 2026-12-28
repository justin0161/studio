"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Check, ImageIcon, Layers, Loader2, Palette, Plus, Sparkles, SquarePen, Square, Type, Undo2, Wand2, X } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { SiteFrame } from "@/components/employees/chat/SiteCards";
import type { ChatCard } from "@/lib/employees/chat";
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
  // Everything said to Maxxe about this website before (dashboard, side panel, earlier edits): one thread.
  const [earlier, setEarlier] = useState<{ id: string; role: "user" | "ai"; text: string; frame?: { siteId: string; slug: string; rev?: number; title: string } }[]>([]);
  useEffect(() => {
    let off = false;
    fetch(`/api/employees/chat?member=maxxe&site=${encodeURIComponent(siteId)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { messages?: { id: string; role: string; body: string; card?: ChatCard | null }[] } | null) => {
        if (off || !j?.messages) return;
        const list = j.messages.slice(-30).map((m) => {
          const c = m.card;
          // The website previews from the thread: the build that made it, and each change shown.
          const frame = c?.type === "build" && c.state === "done" && c.siteId ? { siteId: c.siteId, slug: c.slug ?? "", title: c.name ? `${c.name} is ready` : "Your website is ready" }
            : c?.type === "site" && c.siteId ? { siteId: c.siteId, slug: c.slug ?? "", rev: c.rev, title: c.name || "Your website" } : undefined;
          return { id: m.id, role: (m.role === "user" ? "user" : "ai") as "user" | "ai", text: m.body ?? "", frame };
        }).filter((m) => m.text.trim() || m.frame);
        // Only the newest change preview loads (each is a live page); the build preview always shows.
        const lastSite = list.map((m) => !!m.frame?.rev).lastIndexOf(true);
        setEarlier(list.map((m, i) => (m.frame?.rev !== undefined && i !== lastSite ? { ...m, frame: undefined } : m)).filter((m) => m.text.trim() || m.frame));
      })
      .catch(() => { /* the editor chat still works without the history */ });
    return () => { off = true; };
  }, [siteId]);
  /** Keeps an editor exchange in the website's Maxxe thread. */
  const log = useCallback((user: string, reply: string) => {
    fetch("/api/employees/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ member: "maxxe", action: "log", site: siteId, user, reply }) }).catch(() => {});
  }, [siteId]);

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
      if (json.changes?.length) log(text, `Made ${json.changes.length === 1 ? "a change" : `${json.changes.length} changes`} in the editor: ${json.changes.join("; ")}`);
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
  }, [messages, siteId, log]);

  return { messages, earlier, busy, startedAt, send, stop, clear, mark };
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

const PAGE_IDEAS: { text: string; icon: typeof Sparkles }[] = [
  { text: "Make it more premium", icon: Wand2 },
  { text: "Change the colours to black and gold", icon: Palette },
  { text: "Rewrite the headline", icon: Type },
  { text: "Add customer testimonials", icon: Plus },
];

function Avatar({ busy, size = "md" }: { busy?: boolean; size?: "sm" | "md" }) {
  return (
    // Maxxe, the web designer, makes the changes.
    <span className={cn("relative flex shrink-0 items-center justify-center bg-gradient-to-br from-[#eff5ff] to-[#e6dfff] ring-1 ring-inset ring-[#6c47ff]/20", size === "md" ? "size-14 rounded-[18px]" : "size-8 rounded-[11px]")}>
      <EmployeeAvatar id="maxxe" mood={busy ? "happy" : "idle"} still={size === "sm"} className={size === "md" ? "size-[3.25rem]" : "size-[28px]"} />
    </span>
  );
}

export function AiChat({ chat, live, canEdit, doc, pageId, target, onClearTarget, proposal, onProposal, onKeep, onDiscard, onRevert, canRevert, composerRef, className }: {
  chat: AiChatState; live: boolean; canEdit: boolean; doc: SiteDoc; pageId: string;
  target: ChatTarget; onClearTarget: () => void;
  proposal: Proposal | null; onProposal: (p: Proposal) => void;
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

  const suggestions = ideas ?? PAGE_IDEAS;
  return (
    <div className={cn("flex h-full min-h-0 flex-col bg-panel", className)}>
      <div ref={scroller} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5">
        {chat.earlier.length > 0 && (
          <div className="space-y-2.5">
            <p className="flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[.08em] text-ink-3"><span className="h-px flex-1 bg-line" />Earlier with Maxxe<span className="h-px flex-1 bg-line" /></p>
            {chat.earlier.map((m) => m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <p className="max-w-[88%] whitespace-pre-wrap rounded-[18px] rounded-br-md bg-ink/85 px-3.5 py-2 text-[13.5px] leading-relaxed text-white">{m.text}</p>
              </div>
            ) : (
              <div key={m.id} className="flex gap-2.5">
                <Avatar size="sm" />
                <div className="min-w-0 max-w-[88%] flex-1 space-y-2">
                  {m.text.trim() && <p className="w-fit whitespace-pre-wrap rounded-[18px] rounded-tl-md bg-soft px-3.5 py-2 text-[13.5px] leading-relaxed text-ink-2">{m.text}</p>}
                  {m.frame && (
                    <div>
                      <p className="mb-1.5 flex items-center gap-1.5 text-[13px] font-semibold"><Sparkles className="size-3.5 text-amber-500" />{m.frame.title}</p>
                      <SiteFrame siteId={m.frame.siteId} slug={m.frame.slug} rev={m.frame.rev} />
                    </div>
                  )}
                </div>
              </div>
            ))}
            <p className="flex items-center gap-2 pt-1 text-[11.5px] font-semibold uppercase tracking-[.08em] text-ink-3"><span className="h-px flex-1 bg-line" />Now, in the editor<span className="h-px flex-1 bg-line" /></p>
          </div>
        )}
        {messages.length === 0 ? (
          <div className="animate-fade-up">
            <div className="flex flex-col items-center px-2 pt-4 text-center">
              <Avatar busy={busy} />
              <p className="mt-2 text-[12px] font-semibold text-[#6c47ff]">Maxxe, your web designer</p>
              <p className="mt-1 text-[18px] font-semibold tracking-tight">{target ? `Change the ${target.label} section` : "What would you like to change?"}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-3">Type it below in your own words. You&apos;ll see it first, and nothing changes until you press Keep.</p>
            </div>
            <p className="mb-2 mt-6 px-1 text-[12px] font-medium text-ink-3">Try one of these</p>
            <div className="space-y-1.5">
              {suggestions.map((idea) => (
                <button key={idea.text} disabled={locked} onClick={() => send(idea.text)}
                  className="group flex w-full items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5 text-start text-[13.5px] font-medium text-ink-2 transition hover:border-accent/40 hover:text-ink disabled:opacity-50">
                  <idea.icon className="size-4 shrink-0 text-ink-3 group-hover:text-accent" />
                  <span className="flex-1">{idea.text}</span>
                  <ArrowUp className="size-3.5 rotate-45 text-ink-3 opacity-0 transition group-hover:opacity-100" />
                </button>
              ))}
            </div>
            {!live && <p className="mt-4 px-1 text-[12px] leading-snug text-ink-3">Demo mode: it understands simple requests like these.</p>}
          </div>
        ) : (
          <div className="flex justify-end">
            <button onClick={chat.clear} disabled={busy} className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-3 hover:text-ink disabled:opacity-40"><SquarePen className="size-3" />New chat</button>
          </div>
        )}

        {messages.map((m) => m.role === "user" ? (
          <div key={m.id} className="flex justify-end animate-fade-up">
            <p className="max-w-[88%] whitespace-pre-wrap rounded-[18px] rounded-br-md bg-ink px-3.5 py-2.5 text-[14px] leading-relaxed text-white">{m.text}</p>
          </div>
        ) : (
          <div key={m.id} className="flex gap-2.5 animate-fade-up">
            <Avatar size="sm" />
            <div className={cn("min-w-0 flex-1 rounded-[18px] rounded-tl-md px-3.5 py-3 text-[14px] leading-relaxed", m.error ? "bg-bad-soft text-bad" : "bg-soft text-ink-2")}>
              {m.changes ? (
                <>
                  <ul className="space-y-1">
                    {m.changes.map((c, j) => (
                      <li key={j} className={cn("flex gap-2", m.status === "discarded" || m.status === "reverted" ? "text-ink-3 line-through decoration-ink/20" : "text-ink")}>
                        <Check className={cn("mt-1 size-3.5 shrink-0", m.status === "discarded" || m.status === "reverted" ? "text-ink-3" : "text-good")} strokeWidth={3} />{c}
                      </li>
                    ))}
                  </ul>
                  {m.status === "pending" && proposal?.msgId === m.id ? (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button onClick={onDiscard} className="h-10 rounded-xl border border-line-2 bg-white text-[13.5px] font-medium text-ink-2 transition hover:text-ink">Discard</button>
                      <button onClick={onKeep} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-ink text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover"><Check className="size-4" />Keep</button>
                    </div>
                  ) : m.status === "kept" ? (
                    <p className="mt-2 flex items-center gap-2 text-[12.5px]">
                      <span className="font-medium text-good">Kept</span>
                      {canRevert(m.id) && <button onClick={() => onRevert(m.id)} disabled={busy || !!proposal} className="inline-flex items-center gap-1 font-medium text-ink-3 hover:text-ink disabled:opacity-40"><Undo2 className="size-3" />Undo</button>}
                    </p>
                  ) : (
                    <p className="mt-2 text-[12.5px] text-ink-3">{m.status === "reverted" ? "Undone" : "Not kept"}</p>
                  )}
                </>
              ) : (
                <p>{m.text}</p>
              )}
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex items-center gap-2.5 animate-fade-up">
            <Avatar size="sm" busy />
            <div className="flex flex-1 items-center gap-2 rounded-[18px] rounded-tl-md bg-soft px-3.5 py-2.5 text-[13.5px] text-ink-2">
              <Loader2 className="size-4 animate-spin text-accent" />Working on it…
              <span className="tabular-nums text-[12px] text-ink-3">{elapsed}s</span>
              <button onClick={chat.stop} className="ms-auto text-[12.5px] font-medium text-ink-3 hover:text-ink">Stop</button>
            </div>
          </div>
        )}
      </div>

      <div className="p-3">
        <form onSubmit={(e) => { e.preventDefault(); send(text); }}
          className="rounded-[18px] border border-line-2 bg-white p-1.5 shadow-[0_8px_24px_-16px_rgba(21,17,51,.35)] transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/10">
          {target && (
            <span className="ms-1 mt-0.5 inline-flex max-w-full items-center gap-1 rounded-full bg-accent-soft py-0.5 ps-2 pe-1 text-[12px] font-medium text-accent">
              <Layers className="size-3 shrink-0" /><span className="truncate">{target.label}</span>
              <button type="button" onClick={onClearTarget} className="rounded-full p-0.5 hover:bg-accent/15" aria-label="Change the whole page instead" title="Change the whole page instead"><X className="size-3" /></button>
            </span>
          )}
          <div className="flex items-end gap-1.5">
            <textarea ref={input} value={text} onChange={(e) => setText(e.target.value)} disabled={locked} rows={1} maxLength={2000} aria-label="Tell the AI what to change"
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text); } }}
              placeholder={proposal ? "Keep or discard first" : "Describe a change…"}
              className="block max-h-[168px] min-h-[40px] flex-1 resize-none bg-transparent px-2.5 py-2 text-[14.5px] leading-relaxed outline-none placeholder:text-ink-3 disabled:cursor-not-allowed" />
            {busy ? (
              <button type="button" onClick={chat.stop} className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white hover:bg-black" aria-label="Stop"><Square className="size-3.5 fill-current" /></button>
            ) : (
              <button type="submit" disabled={locked || !text.trim()} className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink text-on-ink transition hover:bg-ink-hover disabled:bg-ink/15" aria-label="Send"><ArrowUp className="size-4" /></button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
