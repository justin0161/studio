"use client";
// "My business brain": everything the owner wants their AI team to know. Add notes, upload text files,
// see what the team knows, and try a question to see which notes they'd read for it.
import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Brain, Check, FileUp, MessageCircle, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { Alert, Badge, Button, Card, Input, Label, Select, Textarea } from "@/components/ui";
import { cn, formatDate } from "@/lib/utils";
import { BRAIN_BODY_MAX, BRAIN_KINDS, BRAIN_MAX_ENTRIES, brainAnswer, brainText, coverage, kindLabel, type BrainEntry, type BrainKind } from "@/lib/brain";
import { deleteBrainNote, importBrainFile, saveBrainNote } from "@/app/actions/brain";
import { WebsiteScanner } from "./WebsiteScanner";

type Site = { id: string; name: string };
type Draft = { id?: string; kind: BrainKind; title: string; body: string; siteId: string | null };
const FILE_MAX = 1_000_000;
const ACCEPT = ".txt,.md,.markdown,.csv,.tsv,.json,text/plain,text/markdown,text/csv";

export function BrainBoard({ initial, sites, currentSiteId, editable, teamUnlocked, scanUrl = "", autoScan }: { initial: BrainEntry[]; sites: Site[]; currentSiteId: string | null; editable: boolean; teamUnlocked: boolean; scanUrl?: string; autoScan?: string }) {
  const [notes, setNotes] = useState(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [filter, setFilter] = useState<BrainKind | "all">("all");
  const [query, setQuery] = useState("");
  const [ask, setAsk] = useState("");
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const notesRef = useRef<HTMLDivElement>(null);

  const siteName = (id: string | null) => (id ? sites.find((s) => s.id === id)?.name ?? "One website" : "All my websites");
  const words = notes.reduce((n, e) => n + (e.body.match(/\S+/g)?.length ?? 0), 0);
  const cov = coverage(notes);
  const known = cov.filter((c) => c.count > 0).length;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((e) => (filter === "all" || e.kind === filter) && (!q || `${e.title}\n${e.body}`.toLowerCase().includes(q)));
  }, [notes, filter, query]);

  // What the team would read for a question about the current website.
  const test = useMemo(() => {
    if (ask.trim().length < 3) return null;
    const pool = notes.filter((e) => !e.site_id || e.site_id === currentSiteId);
    const picked = brainText(pool, ask);
    return { used: picked.used.map((id) => pool.find((e) => e.id === id)!).filter(Boolean), answer: brainAnswer(pool, ask) };
  }, [ask, notes, currentSiteId]);

  const edit = (d: Draft) => {
    setDraft(d); setError(""); setNotice("");
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };
  const add = (kind: BrainKind = filter === "all" ? "about" : filter) => edit({ kind, title: "", body: "", siteId: null });

  const save = () => {
    if (!draft) return;
    start(async () => {
      const r = await saveBrainNote(draft);
      if (!r.ok) { setError(r.error); return; }
      setNotes((n) => [r.note, ...n.filter((e) => e.id !== r.note.id)]);
      setDraft(null); setError(""); setNotice("Saved. Your team will use this from their next job.");
    });
  };
  const remove = (e: BrainEntry) => {
    if (!window.confirm(`Delete "${e.title}"? Your team will stop using it.`)) return;
    start(async () => {
      const r = await deleteBrainNote(e.id);
      if (!r.ok) { setError(r.error); return; }
      setNotes((n) => n.filter((x) => x.id !== e.id));
      if (draft?.id === e.id) setDraft(null);
    });
  };
  const upload = async (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    setError(""); setNotice("");
    if (file.size > FILE_MAX) { setError("That file is too big. Upload text files up to 1 MB."); return; }
    if (!/\.(txt|md|markdown|csv|tsv|json)$/i.test(file.name) && !file.type.startsWith("text/")) {
      setError("Upload a text file (.txt, .md or .csv). For a PDF or Word document, copy the text and paste it into a note."); return;
    }
    const text = await file.text();
    start(async () => {
      const r = await importBrainFile({ name: file.name, text, kind: filter === "all" ? "" : filter, siteId: null });
      if (!r.ok) { setError(r.error); return; }
      setNotes((n) => [...r.notes, ...n]);
      setNotice(r.notes.length > 1 ? `Added ${file.name} as ${r.notes.length} notes.` : `Added ${file.name}.`);
    });
  };
  const scanned = (fresh: BrainEntry[], replaced: string[]) => setNotes((n) => [...fresh, ...n.filter((e) => !replaced.includes(e.id))]);
  const seeWebsite = () => { setFilter("website"); setQuery(""); notesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const toScanner = () => document.getElementById("scan")?.scrollIntoView({ behavior: "smooth", block: "start" });
  const toggle = (id: string) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <div className="space-y-6">
      {/* Ghozio reads the website */}
      {editable && <WebsiteScanner siteId={currentSiteId} defaultUrl={scanUrl} autoUrl={autoScan} onSaved={scanned} onSee={seeWebsite} />}

      {/* What it is, and how full it is */}
      <Card className="overflow-hidden p-0">
        <div className="grid gap-6 p-6 md:grid-cols-[1.3fr_1fr] md:p-7">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white shadow-sm"><Brain className="size-6" /></span>
              <div>
                <p className="text-[17px] font-semibold">Teach your team your business</p>
                <p className="text-[13px] text-ink-3">{notes.length} notes · {words.toLocaleString("en-GB")} words</p>
              </div>
            </div>
            <p className="mt-4 text-[14.5px] leading-relaxed text-ink-2">
              Add anything your AI team should know: prices, answers to common questions, policies, how you like to sound. They read it before every job, so replies, posts and emails use your real details.
            </p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-ink-3">
              You can add as much as you like. For each job they read the notes that matter most for it, about 3,000 words at a time.{" "}
              Tip: in any chat, start a message with &quot;Remember that&quot; and it&apos;s saved here.
            </p>
            {!teamUnlocked && <p className="mt-3 text-[13px] text-ink-3">Ghozio uses your business brain on every plan. The rest of the team comes with the Business plan.</p>}
            {editable && (
              <div className="mt-5 flex flex-wrap gap-2">
                <Button onClick={() => add()}><Plus className="size-4" />Add a note</Button>
                <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={pending}><FileUp className="size-4" />Upload a text file</Button>
                <Link href="/app/employees?view=chat&with=caspa" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13.5px] font-medium text-ink-2 hover:text-ink"><MessageCircle className="size-4" />Tell Ghozio in chat</Link>
                <input ref={fileRef} type="file" accept={ACCEPT} className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
              </div>
            )}
          </div>
          <div className="rounded-2xl bg-soft p-4">
            <p className="text-[13px] font-semibold">What your team knows</p>
            <p className="mb-3 text-[12.5px] text-ink-3">{known} of {cov.length} topics covered</p>
            <ul className="space-y-1">
              {cov.map((c) => {
                const k = BRAIN_KINDS.find((x) => x.id === c.kind)!;
                return (
                  <li key={c.kind}>
                    <button type="button" disabled={!editable && !c.count} onClick={() => (c.count ? setFilter(c.kind) : c.kind === "website" ? toScanner() : add(c.kind))}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-start text-[13.5px] transition hover:bg-panel disabled:hover:bg-transparent">
                      <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", c.count ? "bg-emerald-500 text-white" : "border border-dashed border-ink-3/50")}>{c.count > 0 && <Check className="size-3" />}</span>
                      <span className="flex-1">{k.label}</span>
                      <span className="text-[12px] text-ink-3">{c.count ? c.count : editable ? "Add" : ""}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </Card>

      {error && <Alert tone="bad">{error}</Alert>}
      {notice && <Alert tone="good">{notice}</Alert>}

      {draft && (
        <div ref={formRef}>
          <Card className="p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-semibold">{draft.id ? "Edit note" : "New note"}</p>
              <button type="button" onClick={() => setDraft(null)} className="rounded-full p-1.5 text-ink-3 hover:bg-soft hover:text-ink" aria-label="Close"><X className="size-4" /></button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="brain-kind">Topic</Label>
                <Select id="brain-kind" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as BrainKind })}>
                  {BRAIN_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
                </Select>
                <p className="mt-1 text-[12.5px] text-ink-3">{BRAIN_KINDS.find((k) => k.id === draft.kind)?.hint}</p>
              </div>
              <div>
                <Label htmlFor="brain-site">Which website</Label>
                <Select id="brain-site" value={draft.siteId ?? ""} onChange={(e) => setDraft({ ...draft, siteId: e.target.value || null })}>
                  <option value="">All my websites</option>
                  {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </div>
            </div>
            <div className="mt-4">
              <Label htmlFor="brain-title">Title</Label>
              <Input id="brain-title" value={draft.title} maxLength={120} placeholder="For example: Prices for 2027" onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </div>
            <div className="mt-4">
              <Label htmlFor="brain-body">What should your team know?</Label>
              <Textarea id="brain-body" value={draft.body} rows={10} maxLength={BRAIN_BODY_MAX} autoFocus
                placeholder={BRAIN_KINDS.find((k) => k.id === draft.kind)?.ask}
                onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
              <p className="mt-1 text-end text-[12px] text-ink-3">{draft.body.length.toLocaleString("en-GB")} / {BRAIN_BODY_MAX.toLocaleString("en-GB")}</p>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button onClick={save} disabled={pending || !draft.body.trim()}>{pending ? "Saving…" : "Save note"}</Button>
              <Button variant="secondary" onClick={() => setDraft(null)}>Cancel</Button>
            </div>
          </Card>
        </div>
      )}

      {/* Try it */}
      {notes.length > 0 && (
        <Card className="p-5 md:p-6">
          <p className="font-semibold">Try a question</p>
          <p className="mt-0.5 text-[13.5px] text-ink-3">See which notes your team would read for a job or a customer&apos;s question.</p>
          <Input className="mt-3" value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="For example: How much is a haircut and can I cancel?" />
          {test && (
            <div className="mt-4 space-y-3">
              {test.answer && (
                <div className="rounded-xl bg-accent-soft/40 p-4 text-[14px] leading-relaxed">
                  <p className="mb-1 text-[12px] font-semibold uppercase tracking-wide text-accent">Best match · {test.answer.entry.title}</p>
                  <p className="whitespace-pre-line">{test.answer.snippet}</p>
                </div>
              )}
              <div>
                <p className="mb-1.5 text-[12.5px] font-medium text-ink-3">{test.used.length ? `Notes they'd read, most important first (${test.used.length})` : "No notes would be read for this yet."}</p>
                <div className="flex flex-wrap gap-1.5">
                  {test.used.slice(0, 12).map((e) => <Badge key={e.id}>{e.title}</Badge>)}
                  {test.used.length > 12 && <Badge>+{test.used.length - 12}</Badge>}
                </div>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Notes */}
      <div ref={notesRef} className="scroll-mt-24">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(["all", ...BRAIN_KINDS.map((k) => k.id)] as const).map((k) => {
              const n = k === "all" ? notes.length : notes.filter((e) => e.kind === k).length;
              if (k !== "all" && !n) return null;
              return (
                <button key={k} type="button" onClick={() => setFilter(k)}
                  className={cn("rounded-full px-3 py-1.5 text-[13px] transition", filter === k ? "bg-ink text-canvas font-medium" : "bg-soft text-ink-2 hover:text-ink")}>
                  {k === "all" ? "All" : kindLabel(k)} <span className="opacity-60">{n}</span>
                </button>
              );
            })}
          </div>
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your notes" className="ps-9" />
          </div>
        </div>

        {notes.length === 0 ? (
          <Card className="p-6 md:p-8">
            <p className="text-[16px] font-semibold">Start with the questions below</p>
            <p className="mt-1 text-[14px] text-ink-3">A few lines each is plenty. You can add more any time.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {BRAIN_KINDS.filter((k) => k.id !== "other").map((k) => (
                <button key={k.id} type="button" disabled={!editable} onClick={() => add(k.id)}
                  className="rounded-2xl border border-line p-4 text-start transition hover:border-accent/40 hover:bg-accent-soft/20 disabled:hover:border-line disabled:hover:bg-transparent">
                  <p className="text-[14px] font-semibold">{k.label}</p>
                  <p className="mt-1 text-[13px] leading-snug text-ink-3">{k.ask}</p>
                </button>
              ))}
            </div>
          </Card>
        ) : shown.length === 0 ? (
          <Card className="p-6 text-center text-[14px] text-ink-3">No notes match that.</Card>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {shown.map((e) => {
              const long = e.body.length > 280 || e.body.split("\n").length > 5;
              const isOpen = open.has(e.id);
              return (
                <Card key={e.id} className="flex flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge tone="accent">{kindLabel(e.kind)}</Badge>
                        {sites.length > 1 && <span className="text-[12px] text-ink-3">{siteName(e.site_id)}</span>}
                      </div>
                      <p className="font-semibold leading-snug">{e.title}</p>
                    </div>
                    {editable && (
                      <div className="flex shrink-0 gap-0.5">
                        <button type="button" onClick={() => edit({ id: e.id, kind: e.kind, title: e.title, body: e.body, siteId: e.site_id })} className="rounded-full p-2 text-ink-3 hover:bg-soft hover:text-ink" aria-label="Edit"><Pencil className="size-4" /></button>
                        <button type="button" onClick={() => remove(e)} disabled={pending} className="rounded-full p-2 text-ink-3 hover:bg-soft hover:text-red-600" aria-label="Delete"><Trash2 className="size-4" /></button>
                      </div>
                    )}
                  </div>
                  <p className={cn("mt-2 whitespace-pre-line text-[14px] leading-relaxed text-ink-2", long && !isOpen && "line-clamp-5")}>{e.body}</p>
                  <div className="mt-auto flex items-center justify-between pt-3 text-[12px] text-ink-3">
                    <span>Updated {formatDate(e.updated_at)}</span>
                    {long && <button type="button" onClick={() => toggle(e.id)} className="font-medium text-accent hover:underline">{isOpen ? "Show less" : "Show all"}</button>}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
        {notes.length >= BRAIN_MAX_ENTRIES - 20 && <p className="mt-3 text-[13px] text-ink-3">Your business brain holds up to {BRAIN_MAX_ENTRIES} notes. You can join small notes together to make room.</p>}
      </div>
    </div>
  );
}
