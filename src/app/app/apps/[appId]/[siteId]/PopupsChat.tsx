"use client";

import { useMemo, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Card, Input, Label, Select, Textarea } from "@/components/ui";
import { ChatPanel } from "@/components/site/apps/SiteChat";
import { MAX_FACTS, MAX_SUGGESTIONS, answerLocally, contactFrom, knowledge, suggestedQuestions, type SiteChatSettings } from "@/lib/apps/site-chat";
import type { SiteDoc } from "@/lib/site/schema";
import { cn } from "@/lib/utils";
import { Switch } from "./InstalledApp";

export type ChatQuestion = { id: string; question: string; answered: boolean; created_at: string };

const when = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

/** Poppy's website chat: switch it on, teach it, test it, and see what visitors asked. */
export function PopupsChat({ chat, onChange, doc, primary, brand, questions, editable, published }: {
  chat: SiteChatSettings; onChange: (c: SiteChatSettings) => void; doc: SiteDoc; primary: string; brand: string;
  questions: ChatQuestion[]; editable: boolean; published: boolean;
}) {
  const set = (patch: Partial<SiteChatSettings>) => onChange({ ...chat, ...patch });
  const [filter, setFilter] = useState<"all" | "unanswered">("unanswered");
  const factsEnd = useRef<HTMLDivElement>(null);
  const chunks = useMemo(() => knowledge(doc, chat), [doc, chat]);
  const contact = useMemo(() => contactFrom(doc), [doc]);
  const read = doc.pages.filter((p) => p.sections.length > 0);
  const unanswered = questions.filter((q) => !q.answered);
  const shown = filter === "unanswered" ? unanswered : questions;
  // The test box changes when what it knows changes, so a fresh conversation starts.
  const testKey = useMemo(() => JSON.stringify([chat.facts, chat.about, chat.greeting, chat.name, chat.unknown]).length + ":" + chunks.length, [chat, chunks]);

  const teach = (q: string) => {
    if (chat.facts.length >= MAX_FACTS) return;
    set({ facts: [...chat.facts, { q, a: "" }] });
    setTimeout(() => {
      factsEnd.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      factsEnd.current?.parentElement?.querySelectorAll("textarea")?.[chat.facts.length]?.focus();
    }, 50);
  };
  const editFact = (i: number, patch: Partial<{ q: string; a: string }>) => set({ facts: chat.facts.map((f, j) => (j === i ? { ...f, ...patch } : f)) });

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
      <fieldset disabled={!editable} className="min-w-0 space-y-4">
        <Card className="p-5">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold">Chat on your website</p>
              <p className="mt-0.5 text-[13px] text-ink-3">A chat button in the corner of every page. It answers visitors&apos; questions from your website and what you teach it below, and passes on anything it can&apos;t answer.</p>
            </div>
            <Switch checked={chat.on} disabled={!editable} label="Website chat on or off" onChange={() => set({ on: !chat.on })} />
          </div>
          {chat.on && !published && <p className="mt-3 rounded-xl bg-soft px-3.5 py-2.5 text-[12.5px] text-ink-2">It shows up once your website is published.</p>}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="ch-name">Name at the top of the chat</Label><Input id="ch-name" maxLength={40} value={chat.name} onChange={(e) => set({ name: e.target.value })} /></div>
            <div><Label htmlFor="ch-side">Button position</Label>
              <Select id="ch-side" value={chat.side} onChange={(e) => set({ side: e.target.value === "left" ? "left" : "right" })}>
                <option value="right">Bottom right</option><option value="left">Bottom left</option>
              </Select></div>
          </div>
          <div className="mt-4"><Label htmlFor="ch-hi">First message</Label><Textarea id="ch-hi" rows={2} maxLength={300} value={chat.greeting} onChange={(e) => set({ greeting: e.target.value })} /></div>
        </Card>

        <Card className="p-5">
          <p className="text-[15px] font-semibold">What it knows</p>
          <p className="mt-0.5 text-[13px] text-ink-3">It reads your whole website by itself and keeps up when you publish changes. It never quotes your sample reviews or makes up numbers.</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {read.map((p) => <span key={p.id} className="rounded-full bg-soft px-2.5 py-1 text-[12px] font-medium text-ink-2">{p.title || "Home"}</span>)}
            <span className="px-1 py-1 text-[12px] text-ink-3">{chunks.length} things it can answer from</span>
          </div>

          <div className="mt-5 border-t border-line pt-4">
            <p className="text-[13.5px] font-semibold">Questions and answers</p>
            <p className="mt-0.5 text-[12.5px] text-ink-3">For things your website doesn&apos;t say. These come first if anything disagrees.</p>
            <div className="mt-3 space-y-2.5">
              {chat.facts.map((f, i) => (
                <div key={i} className="rounded-xl bg-soft/60 p-3 ring-1 ring-inset ring-line">
                  <div className="flex items-center gap-2">
                    <Input aria-label="Question" maxLength={200} value={f.q} placeholder="Do you have parking?" onChange={(e) => editFact(i, { q: e.target.value })} className="flex-1 bg-panel" />
                    <button type="button" onClick={() => set({ facts: chat.facts.filter((_, j) => j !== i) })} aria-label="Remove" className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-3 transition hover:bg-bad/5 hover:text-bad"><Trash2 className="size-4" /></button>
                  </div>
                  <Textarea aria-label="Answer" rows={2} maxLength={1200} value={f.a} placeholder="Yes, there's free parking right behind the shop." onChange={(e) => editFact(i, { a: e.target.value })} className="mt-2 bg-panel" />
                  {!f.a.trim() && <p className="mt-1 text-[12px] text-warn">Add the answer, or it won&apos;t be used.</p>}
                </div>
              ))}
              <div ref={factsEnd} />
              {chat.facts.length < MAX_FACTS && (
                <button type="button" onClick={() => teach("")} className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-ink-2 ring-1 ring-line transition hover:bg-soft hover:text-ink"><Plus className="size-4" />Add a question</button>
              )}
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-4">
            <Label htmlFor="ch-about">Anything else it should know</Label>
            <Textarea id="ch-about" rows={5} maxLength={6000} value={chat.about} onChange={(e) => set({ about: e.target.value })}
              placeholder={"Write it how you'd tell a new member of staff, for example:\nWe cover Bristol and Bath.\nWe take card, cash and Apple Pay.\nWe're closed on bank holidays."} />
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-[15px] font-semibold">When it doesn&apos;t know</p>
          <p className="mt-0.5 text-[13px] text-ink-3">It says this instead of guessing, then lets the visitor leave their details. Their question lands in Enquiries so you can reply.</p>
          <Textarea aria-label="What it says when it doesn't know" className="mt-3" rows={2} maxLength={300} value={chat.unknown} onChange={(e) => set({ unknown: e.target.value })} />
        </Card>

        <Card className="p-5">
          <p className="text-[15px] font-semibold">Suggested questions</p>
          <p className="mt-0.5 text-[13px] text-ink-3">Buttons visitors can tap when the chat opens. Leave these empty and it picks ones your website can answer.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {Array.from({ length: MAX_SUGGESTIONS }, (_, i) => (
              <Input key={i} aria-label={`Suggested question ${i + 1}`} maxLength={80} value={chat.suggestions[i] ?? ""}
                placeholder={chat.suggestions.some((x) => x.trim()) ? "" : suggestedQuestions(doc, { ...chat, suggestions: [] })[i] ?? ""}
                onChange={(e) => { const next = [...chat.suggestions]; next[i] = e.target.value; set({ suggestions: next.map((x) => x ?? "").slice(0, MAX_SUGGESTIONS) }); }} />
            ))}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 px-5 pb-3 pt-5">
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold">What visitors asked</p>
              <p className="mt-0.5 text-[13px] text-ink-3">Only the question is kept, never who asked it.</p>
            </div>
            <div className="flex rounded-xl bg-soft p-0.5 text-[12.5px] font-medium">
              {([["unanswered", `Couldn't answer · ${unanswered.length}`], ["all", `All · ${questions.length}`]] as const).map(([id, label]) => (
                <button key={id} type="button" onClick={() => setFilter(id)} className={cn("rounded-[9px] px-2.5 py-1.5 transition", filter === id ? "bg-panel text-ink shadow-card" : "text-ink-3 hover:text-ink")}>{label}</button>
              ))}
            </div>
          </div>
          {shown.length === 0 ? (
            <p className="border-t border-line px-5 py-8 text-center text-[13.5px] text-ink-3">{questions.length === 0 ? "No questions yet. They show up here once visitors start chatting." : "Nothing it couldn't answer. Nice."}</p>
          ) : (
            <ul className="divide-y divide-line border-t border-line">
              {shown.slice(0, 50).map((q) => (
                <li key={q.id} className="flex items-center gap-3 px-5 py-3">
                  <span aria-hidden className={cn("size-2 shrink-0 rounded-full", q.answered ? "bg-good" : "bg-warn")} />
                  <p className="min-w-0 flex-1 truncate text-[13.5px]">{q.question}</p>
                  <span className="hidden shrink-0 text-[12px] text-ink-3 sm:inline">{when(q.created_at)}</span>
                  {!q.answered && editable && !chat.facts.some((f) => f.q === q.question) && (
                    <button type="button" onClick={() => teach(q.question)} className="h-8 shrink-0 rounded-lg px-2.5 text-[12.5px] font-semibold text-ink ring-1 ring-line transition hover:bg-soft">Teach it</button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </fieldset>

      {/* Try it: answers from your draft, as you type */}
      <div className="lg:sticky lg:top-20 lg:self-start">
        <p className="mb-2 flex items-center justify-between text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-3"><span>Try it</span><span className="font-medium normal-case tracking-normal">Uses your latest changes</span></p>
        <ChatPanel key={testKey} s={chat} brand={brand} logo={doc.brand.logoUrl || undefined} primary={primary} suggestions={suggestedQuestions(doc, chat)}
          ask={async (q) => answerLocally(q, chunks, contact, chat)}
          send={async () => ({ ok: true })}
          className="h-[600px] rounded-[24px] ring-1 ring-line shadow-[0_24px_60px_-28px_rgba(0,0,0,.3)]" />
        <p className="mt-2 text-[12px] text-ink-3">Messages you send here are only a test: nothing is saved or sent.</p>
      </div>
    </div>
  );
}
