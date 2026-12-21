"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Check, GripHorizontal, Loader2, Lock, MessageCircle, Plus, Trash2, Undo2, X } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { askCaspa } from "@/components/helper/CaspaHelper";
import { addNote, deleteNote, orderNotes, updateNote } from "@/app/actions/notes";
import { NOTE_BODY_MAX, NOTE_COLORS, moveId, noteTilt, searchNotes, type NoteColor, type NoteMatch, type PersonalNote } from "@/lib/notes";
import { cn } from "@/lib/utils";

const COLORS = Object.keys(NOTE_COLORS) as NoteColor[];
type Saving = "saving" | "saved" | "error";

const day = (iso: string) => {
  try { return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" }); } catch { return ""; }
};

/**
 * Your own sticky notes, stuck on the page side by side. Write on one and it saves by itself;
 * drag one by its tape (or press the arrow keys on the tape) to move it. Only you can see them.
 */
export function NotesBoard({ initial, hand }: { initial: PersonalNote[]; hand: string }) {
  const [notes, setNotes] = useState(initial);
  const [saving, setSaving] = useState<Record<string, Saving>>({});
  const [fresh, setFresh] = useState<string | null>(null);
  const [peeling, setPeeling] = useState<string | null>(null);
  const [removed, setRemoved] = useState<PersonalNote | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  // What Morgan found for the last question: those notes light up on the board.
  const [found, setFound] = useState<string[] | null>(null);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const pending = useRef(new Map<string, string>());
  const boxes = useRef(new Map<string, HTMLTextAreaElement>());
  /** Notes still being stuck on: saves wait for them, so nothing typed straight away is lost. */
  const creating = useRef(new Map<string, Promise<boolean>>());

  const mark = (id: string, s: Saving | null) => setSaving((m) => { const n = { ...m }; if (s) n[id] = s; else delete n[id]; return n; });

  const flush = useCallback(async (id: string) => {
    const t = timers.current.get(id);
    if (t) clearTimeout(t);
    timers.current.delete(id);
    if (!pending.current.has(id)) return;
    if (creating.current.has(id) && !(await creating.current.get(id))) return;
    const body = pending.current.get(id);
    if (body === undefined) return;
    pending.current.delete(id);
    const r = await updateNote(id, { body });
    mark(id, r.ok ? "saved" : "error");
    if (!r.ok) setError(r.error);
    else setTimeout(() => setSaving((m) => { if (m[id] !== "saved") return m; const next = { ...m }; delete next[id]; return next; }), 1600);
  }, []);

  // Anything still waiting is saved before the page closes.
  useEffect(() => {
    const all = timers.current;
    const save = () => { for (const id of [...pending.current.keys()]) void flush(id); };
    window.addEventListener("beforeunload", save);
    return () => { window.removeEventListener("beforeunload", save); save(); all.clear(); };
  }, [flush]);

  // Focus a note that has just been stuck on.
  useEffect(() => {
    if (!fresh) return;
    const t = setTimeout(() => boxes.current.get(fresh)?.focus(), 0);
    const done = setTimeout(() => setFresh(null), 700);
    return () => { clearTimeout(t); clearTimeout(done); };
  }, [fresh]);

  const write = (id: string, body: string) => {
    setNotes((list) => list.map((n) => (n.id === id ? { ...n, body } : n)));
    pending.current.set(id, body);
    mark(id, "saving");
    const t = timers.current.get(id);
    if (t) clearTimeout(t);
    timers.current.set(id, setTimeout(() => void flush(id), 700));
  };

  const add = (color: NoteColor, body = "") => {
    setError("");
    const now = new Date().toISOString();
    const note: PersonalNote = { id: crypto.randomUUID(), body, color, sort: (notes[0]?.sort ?? 1) - 1, created_at: now, updated_at: now };
    // Stick it on at once; the server catches up in the background.
    setNotes((list) => [note, ...list]);
    setFresh(note.id);
    setAdding(true);
    const made = addNote(note.id, color, body).then((r) => {
      creating.current.delete(note.id);
      if (!r.ok) {
        setError(r.error);
        setNotes((list) => list.filter((n) => n.id !== note.id));
        pending.current.delete(note.id);
        return false;
      }
      return true;
    }).finally(() => setAdding(false));
    creating.current.set(note.id, made);
  };

  const recolor = async (n: PersonalNote, color: NoteColor) => {
    if (n.color === color) return;
    setNotes((list) => list.map((x) => (x.id === n.id ? { ...x, color } : x)));
    if (creating.current.has(n.id) && !(await creating.current.get(n.id))) return;
    const r = await updateNote(n.id, { color });
    if (!r.ok) { setError(r.error); setNotes((list) => list.map((x) => (x.id === n.id ? { ...x, color: n.color } : x))); }
  };

  const remove = async (n: PersonalNote) => {
    const latest = boxes.current.get(n.id)?.value ?? n.body;
    if (creating.current.has(n.id)) await creating.current.get(n.id);
    await flush(n.id);
    setPeeling(n.id);
    setTimeout(async () => {
      setNotes((list) => list.filter((x) => x.id !== n.id));
      setPeeling(null);
      boxes.current.delete(n.id);
      const r = await deleteNote(n.id);
      if (!r.ok) { setError(r.error); setNotes((list) => [n, ...list]); return; }
      setRemoved(latest.trim() ? { ...n, body: latest } : null);
    }, 260);
  };

  // The "Undo" bar goes away after a few seconds.
  useEffect(() => {
    if (!removed) return;
    const t = setTimeout(() => setRemoved(null), 6000);
    return () => clearTimeout(t);
  }, [removed]);

  const undo = async () => {
    if (!removed) return;
    const n = removed;
    setRemoved(null);
    add(n.color, n.body);
  };

  const reorder = async (next: PersonalNote[]) => {
    const before = notes;
    setNotes(next);
    const r = await orderNotes(next.map((n) => n.id));
    if (!r.ok) { setError(r.error); setNotes(before); }
  };

  const drop = (target: string) => {
    if (dragId && dragId !== target) {
      const ids = moveId(notes.map((n) => n.id), dragId, target);
      void reorder(ids.map((id) => notes.find((n) => n.id === id)!));
    }
    setDragId(null);
    setOverId(null);
  };

  const nudge = (id: string, by: -1 | 1) => {
    const i = notes.findIndex((n) => n.id === id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= notes.length) return;
    void reorder(moveId(notes.map((n) => n.id), id, notes[j].id).map((x) => notes.find((n) => n.id === x)!));
    setTimeout(() => document.querySelector<HTMLElement>(`[data-grip="${id}"]`)?.focus(), 30);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="inline-flex items-center gap-1.5 text-[13px] text-ink-3"><Lock className="size-3.5" />Only you can see these. Morgan reads them for you; the rest of your AI team never does.</p>
        <p className="text-[13px] tabular-nums text-ink-3">{notes.length === 1 ? "1 note" : `${notes.length} notes`}</p>
      </div>
      <AskMorgan notes={notes} onFound={setFound} />
      {error && <p role="alert" className="mb-4 rounded-xl bg-bad-soft px-3.5 py-2.5 text-[13.5px] text-bad">{error}</p>}

      <div className="notes-board rounded-[28px] p-4 ring-1 ring-inset ring-line sm:p-8">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-7 sm:gap-y-9 lg:grid-cols-4 2xl:grid-cols-5">
          {/* A fresh pad to tear the next note from */}
          <li>
            <div className="group relative flex aspect-square w-full flex-col items-center justify-center rounded-[6px] border-2 border-dashed border-line-2 bg-panel/60 p-3 text-center transition hover:border-[#facc15] hover:bg-[#fffbe0]/60">
              <button type="button" onClick={() => add("yellow")}
                className="flex flex-col items-center gap-2 rounded-xl p-2 text-ink-2 outline-none transition focus-visible:ring-2 focus-visible:ring-accent/40 group-hover:text-ink">
                <span className="flex size-12 items-center justify-center rounded-full bg-[#ffe873] text-[#4a3b00] shadow-[0_6px_16px_-6px_rgba(180,140,0,.6)] transition group-hover:scale-105">
                  <Plus className={cn("size-6", adding && "animate-pulse")} strokeWidth={2.5} />
                </span>
                <span className="text-[14px] font-semibold">New note</span>
              </button>
              <div className="mt-2 flex items-center gap-1.5" role="group" aria-label="New note in a colour">
                {COLORS.map((c) => (
                  <button key={c} type="button" onClick={() => add(c)} aria-label={`New ${NOTE_COLORS[c].label.toLowerCase()} note`} data-tip={`New ${NOTE_COLORS[c].label.toLowerCase()} note`} data-tip-side="bottom"
                    className="size-4 rounded-full ring-2 ring-panel transition hover:scale-125 focus-visible:outline-2 focus-visible:outline-accent" style={{ background: NOTE_COLORS[c].dot }} />
                ))}
              </div>
            </div>
          </li>

          {notes.map((n, i) => {
            const c = NOTE_COLORS[n.color] ?? NOTE_COLORS.yellow;
            const s = saving[n.id];
            return (
              <li key={n.id} onDragOver={(e) => { if (dragId) { e.preventDefault(); setOverId(n.id); } }} onDragLeave={() => setOverId((o) => (o === n.id ? null : o))} onDrop={(e) => { e.preventDefault(); drop(n.id); }}
                className={cn("relative", overId === n.id && dragId !== n.id && "before:absolute before:-inset-2 before:rounded-xl before:border-2 before:border-dashed before:border-accent/50")}>
                <article data-note={n.id}
                  className={cn("sticky-note group/note relative flex aspect-square w-full flex-col rounded-[3px] transition duration-200 focus-within:z-10",
                    fresh === n.id && "animate-note-stick", peeling === n.id && "animate-note-peel", dragId === n.id && "opacity-40",
                    found && (found.includes(n.id) ? "note-found z-10" : "opacity-35 saturate-50"))}
                  style={{ "--tilt": `${noteTilt(n.id)}deg`, background: `linear-gradient(172deg, ${c.top} 0%, ${c.bottom} 100%)`, color: c.ink } as React.CSSProperties}>
                  {/* the tape that holds it on: also the handle to move it */}
                  <span data-grip={n.id} role="button" tabIndex={0} draggable
                    aria-label={`Move note ${i + 1} of ${notes.length}. Drag it, or use the left and right arrow keys`}
                    onDragStart={(e) => { setDragId(n.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", n.id); const card = e.currentTarget.parentElement; if (card) e.dataTransfer.setDragImage(card, card.clientWidth / 2, 12); }}
                    onDragEnd={() => { setDragId(null); setOverId(null); }}
                    onKeyDown={(e) => { if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); nudge(n.id, -1); } if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); nudge(n.id, 1); } }}
                    className="note-tape absolute -top-3 start-1/2 z-10 flex h-6 w-[38%] -translate-x-1/2 cursor-grab items-center justify-center outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-accent/60 rtl:translate-x-1/2">
                    <GripHorizontal className="size-3.5 opacity-0 transition group-hover/note:opacity-40" />
                  </span>
                  <label className="sr-only" htmlFor={`note-${n.id}`}>{`Note ${i + 1}`}</label>
                  <textarea id={`note-${n.id}`} ref={(el) => { if (el) boxes.current.set(n.id, el); }}
                    value={n.body} maxLength={NOTE_BODY_MAX} placeholder="Write something…" spellCheck
                    onChange={(e) => write(n.id, e.target.value)} onBlur={() => void flush(n.id)}
                    className={cn(hand, "min-h-0 flex-1 resize-none bg-transparent px-4 pb-1 pt-6 text-[21px] leading-[1.2] outline-none placeholder:text-current placeholder:opacity-35 sm:text-[23px] [scrollbar-width:thin]")} />
                  <footer className="flex h-9 shrink-0 items-center gap-1.5 px-3 text-[11.5px]">
                    <span className="min-w-0 truncate opacity-55">
                      {s === "saving" ? <span className="inline-flex items-center gap-1"><Loader2 className="size-3 animate-spin" />Saving</span>
                        : s === "saved" ? <span className="inline-flex items-center gap-1"><Check className="size-3" strokeWidth={3} />Saved</span>
                        : s === "error" ? "Not saved" : day(n.updated_at)}
                    </span>
                    <span className="ms-auto flex items-center gap-1 opacity-0 transition group-focus-within/note:opacity-100 group-hover/note:opacity-100 [@media(hover:none)]:opacity-100">
                      {COLORS.map((k) => (
                        <button key={k} type="button" onClick={() => void recolor(n, k)} aria-label={`Make it ${NOTE_COLORS[k].label.toLowerCase()}`} aria-pressed={n.color === k}
                          className={cn("size-3.5 rounded-full ring-1 ring-black/15 transition hover:scale-125 focus-visible:outline-2 focus-visible:outline-current", n.color === k && "ring-2 ring-black/45")}
                          style={{ background: NOTE_COLORS[k].dot }} />
                      ))}
                      <button type="button" onClick={() => void remove(n)} aria-label="Remove this note" data-tip="Remove note" data-tip-side="bottom"
                        className="ms-0.5 flex size-7 items-center justify-center rounded-lg transition hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-current">
                        <Trash2 className="size-3.5" />
                      </button>
                    </span>
                  </footer>
                </article>
              </li>
            );
          })}
        </ul>
        {notes.length === 0 && <p className="mt-8 text-center text-[14px] text-ink-3">Ideas, reminders, to-dos, phone numbers: stick anything here for yourself.</p>}
      </div>

      {removed && (
        <div role="status" className="fixed bottom-5 start-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-ink py-2 pe-2 ps-4 text-[13.5px] text-on-ink shadow-pop animate-fade-up rtl:translate-x-1/2">
          Note removed
          <button type="button" onClick={() => void undo()} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/15 px-3 font-semibold transition hover:bg-white/25"><Undo2 className="size-3.5" />Undo</button>
        </div>
      )}
    </div>
  );
}

/**
 * Morgan, at the top of the board: he has read every note, so you can ask him about
 * them. Answers come straight from what you wrote (no AI needed); the notes he used
 * light up on the board. He can also be asked from his button anywhere in the app.
 */
function AskMorgan({ notes, onFound }: { notes: PersonalNote[]; onFound: (ids: string[] | null) => void }) {
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState<{ q: string; hits: NoteMatch[] } | null>(null);
  const written = notes.filter((n) => n.body.trim()).length;

  const ask = (e: React.FormEvent) => {
    e.preventDefault();
    const question = q.trim();
    if (!question) return;
    const hits = searchNotes(notes, question, { limit: 3 });
    setAnswer({ q: question, hits });
    onFound(hits.length ? hits.map((h) => h.note.id) : null);
    if (hits[0]) setTimeout(() => document.querySelector(`[data-note="${hits[0].note.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  };
  const clear = () => { setAnswer(null); setQ(""); onFound(null); };
  const show = (id: string) => {
    const el = document.querySelector<HTMLElement>(`[data-note="${id}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => document.getElementById(`note-${id}`)?.focus({ preventScroll: true }), 350);
  };

  return (
    <section aria-label="Ask Morgan about your notes" className="relative mb-5 overflow-hidden rounded-[22px] bg-panel p-4 shadow-card ring-1 ring-inset ring-accent/10 sm:p-5">
      <div aria-hidden className="pointer-events-none absolute -end-16 -top-20 size-56 rounded-full bg-[radial-gradient(circle,rgba(155,107,255,.16),transparent_65%)]" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex items-center gap-3 sm:block">
          <EmployeeAvatar id="caspa" mood={answer?.hits.length ? "happy" : "idle"} className="size-14 shrink-0 sm:size-20" />
          <p className="text-[12.5px] font-medium text-ink-3 sm:hidden">Morgan, your manager</p>
        </div>
        <div className="min-w-0 flex-1">
          <p className="hidden text-[12.5px] font-medium text-ink-3 sm:block">Morgan, your manager</p>
          <p className="mt-0.5 text-[15.5px] font-semibold leading-snug tracking-[-0.01em]">
            {written === 0
              ? "Write anything on a note and I'll remember it. Later, just ask me."
              : written === 1 ? "I've read your note. Ask me about it any time, here or from my button at the top." : `I've read all ${written} of your notes. Ask me about any of them, any time, here or from my button at the top.`}
          </p>
          <form onSubmit={ask} className="mt-3 flex items-center gap-2 rounded-2xl bg-soft p-1.5 ring-1 ring-inset ring-line transition focus-within:bg-panel focus-within:ring-2 focus-within:ring-accent">
            <MessageCircle className="ms-2 size-4 shrink-0 text-accent" />
            <label htmlFor="ask-notes" className="sr-only">Ask Morgan about your notes</label>
            <input id="ask-notes" value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} autoComplete="off" disabled={written === 0}
              placeholder={written === 0 ? "Add a note first" : "e.g. what was the supplier's number?"}
              className="min-w-0 flex-1 bg-transparent py-1.5 text-[14.5px] outline-none placeholder:text-ink-3 disabled:cursor-not-allowed" />
            <button disabled={!q.trim()} aria-label="Ask" className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-ink text-on-ink transition hover:bg-ink-hover disabled:opacity-40"><ArrowUp className="size-4" /></button>
          </form>

          {answer && (
            <div role="status" className="mt-3 animate-fade-up rounded-2xl bg-accent-soft/60 p-3 dark:bg-accent/10">
              <div className="flex items-start justify-between gap-2">
                <p className="text-[14px] font-medium">
                  {answer.hits.length === 0 ? "I couldn't find that in your notes." : answer.hits.length === 1 ? "Found it! It's in this note:" : `Found ${answer.hits.length} notes that match:`}
                </p>
                <button onClick={clear} aria-label="Close the answer" className="-me-1 -mt-1 rounded-lg p-1 text-ink-3 transition hover:bg-panel hover:text-ink"><X className="size-4" /></button>
              </div>
              {answer.hits.length > 0 ? (
                <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {answer.hits.map(({ note, words }) => {
                    const c = NOTE_COLORS[note.color] ?? NOTE_COLORS.yellow;
                    return (
                      <li key={note.id}>
                        <button type="button" onClick={() => show(note.id)} className="group block w-full rounded-lg p-2.5 text-start shadow-sm transition hover:-translate-y-0.5 hover:shadow-md" style={{ background: c.top, color: c.ink }}>
                          <span className="line-clamp-3 whitespace-pre-line text-[13.5px] leading-snug"><Highlight text={note.body.trim()} words={words} /></span>
                          <span className="mt-1.5 block text-[11.5px] font-semibold opacity-70">Show me on the board</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-ink-3">
                  <span>Try another word from the note.</span>
                  <button onClick={() => askCaspa(answer.q)} className="inline-flex items-center gap-1 font-semibold text-accent hover:underline">Ask me in the chat instead</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** The words Work Office App matched, marked in the note. */
function Highlight({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return <>{text.split(re).map((part, i) => (i % 2 ? <mark key={i} className="rounded-sm bg-white/70 px-0.5 text-inherit">{part}</mark> : part))}</>;
}
