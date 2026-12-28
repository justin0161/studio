"use client";

import { useMemo, useState, useTransition } from "react";
import { CalendarCheck, Download, Inbox, Loader2, Mail, Phone, Plus, Search, Star, Tag, Trash2, UserPlus, Users, X } from "lucide-react";
import { Button, Card, Input, Label, Select, Textarea } from "@/components/ui";
import { appById } from "@/lib/apps/catalog";
import { SOURCE_LABEL, STAGES, toCsv, type Stage } from "@/lib/apps/contacts";
import { addContact, deleteContact, updateContact } from "@/app/actions/app-data";
import { cn } from "@/lib/utils";
import { downloadCsv, Empty, fmtDate, Hint, InstalledApp, type TabDef } from "./InstalledApp";

export type ContactRow = { id: string; email: string; name: string | null; phone: string | null; stage: Stage; tags: string[]; sources: string[]; notes: string; last_activity_at: string; created_at: string };
export type Activity = { email: string; kind: "enquiry" | "booking" | "review" | "signup"; text: string; at: string };
type Tab = "all" | Stage;

const KIND_ICON = { enquiry: Inbox, booking: CalendarCheck, review: Star, signup: Mail };

export function ContactsApp(props: {
  siteId: string; siteName: string; enabled: boolean; editable: boolean; published: boolean; installed: string[];
  rows: ContactRow[]; activity: Activity[];
}) {
  const { siteId, editable } = props;
  const [rows, setRows] = useState(props.rows);
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [pending, start] = useTransition();

  const tags = useMemo(() => [...new Set(rows.flatMap((r) => r.tags))].sort(), [rows]);
  const shown = rows.filter((r) => (tab === "all" || r.stage === tab) && (!tag || r.tags.includes(tag))
    && (!q || `${r.email} ${r.name ?? ""} ${r.phone ?? ""} ${r.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase())));
  const open = rows.find((r) => r.id === openId) ?? null;

  const patch = (id: string, p: Partial<ContactRow>) => {
    setRows((x) => x.map((r) => (r.id === id ? { ...r, ...p } : r)));
    start(async () => {
      const r = await updateContact(id, p);
      if (!r.ok) setNotice({ tone: "bad", text: r.error });
    });
  };

  const tabs: TabDef<Tab>[] = [
    { id: "all", label: "Everyone", icon: Users, count: rows.length },
    ...(Object.keys(STAGES) as Stage[]).map((k) => ({ id: k, label: STAGES[k].label, icon: Tag, count: rows.filter((r) => r.stage === k).length })),
  ];
  const exportCsv = () => downloadCsv(`${props.siteName.replace(/[^\w-]+/g, "-").toLowerCase()}-contacts.csv`,
    toCsv([["Email", "Name", "Phone", "Stage", "Tags", "Came from", "Notes", "Last activity", "Added"],
      ...rows.map((r) => [r.email, r.name, r.phone, STAGES[r.stage].label, r.tags.join("; "), r.sources.map((x) => SOURCE_LABEL[x] ?? x).join("; "), r.notes, r.last_activity_at.slice(0, 10), r.created_at.slice(0, 10)])]));

  const missing = ["bookings", "reviews", "signups"].filter((a) => !props.installed.includes(a));

  return (
    <InstalledApp appId="contacts" siteId={siteId} siteName={props.siteName} enabled={props.enabled} editable={editable} published={props.published}
      installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={notice}
      removeText="Your contact list, stages, tags and notes are deleted. Enquiries, bookings and reviews themselves are kept."
      actions={<>
        {rows.length > 0 && <Button variant="secondary" onClick={exportCsv}><Download className="size-4" />CSV</Button>}
        {editable && <Button variant="primary" onClick={() => setAdding(true)}><UserPlus className="size-4" />Add contact</Button>}
      </>}>
      {missing.length > 0 && rows.length < 5 && (
        <div className="mb-5"><Hint href={`/app/apps/${missing[0]}`}>Contacts fills itself from your contact form and from Bookings, Reviews and Email Signups. Add <strong>{appById(missing[0])?.name}</strong> to bring in more people.</Hint></div>
      )}

      {rows.length === 0 ? (
        <Empty icon={Users} title="No contacts yet" text={`Everyone who sends an enquiry${props.installed.includes("bookings") ? ", books" : ""}${props.installed.includes("reviews") ? ", leaves a review" : ""}${props.installed.includes("signups") ? " or joins your email list" : ""} on ${props.siteName} is added here automatically.`}
          action={editable ? <Button variant="secondary" onClick={() => setAdding(true)}><Plus className="size-4" />Add someone yourself</Button> : undefined} />
      ) : (
        <Card>
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
            <div className="relative min-w-[200px] flex-1 sm:max-w-xs"><Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone or tag" className="h-9 ps-9" aria-label="Search contacts" /></div>
            {tags.length > 0 && <div className="w-40 shrink-0"><Select value={tag} onChange={(e) => setTag(e.target.value)} className="h-9" aria-label="Filter by tag"><option value="">All tags</option>{tags.map((t) => <option key={t} value={t}>{t}</option>)}</Select></div>}
            <span className="ms-auto text-[12.5px] text-ink-3">{shown.length} of {rows.length}</span>
          </div>
          <ul className="divide-y divide-line">
            {shown.map((r) => (
              <li key={r.id}>
                <button onClick={() => setOpenId(r.id)} className="flex w-full items-center gap-3 px-4 py-3 text-start transition hover:bg-soft/60">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold uppercase text-white" style={{ background: STAGES[r.stage].dot }}>{(r.name || r.email).charAt(0)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold">{r.name || r.email}</span>
                    <span className="block truncate text-[12.5px] text-ink-3">{r.name ? r.email : ""}{r.name && r.sources.length ? " · " : ""}{r.sources.map((x) => SOURCE_LABEL[x] ?? x).join(", ")}</span>
                  </span>
                  <span className="hidden max-w-[40%] flex-wrap justify-end gap-1 md:flex">{r.tags.slice(0, 3).map((t) => <span key={t} className="rounded-md bg-soft px-1.5 py-0.5 text-[11.5px] font-medium text-ink-2">{t}</span>)}</span>
                  <span className={cn("rounded-full px-2 py-0.5 text-[11.5px] font-semibold", STAGES[r.stage].tone)}>{STAGES[r.stage].label}</span>
                  <span className="hidden w-24 text-end text-[12px] text-ink-3 sm:block">{fmtDate(r.last_activity_at, { day: "numeric", month: "short" })}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {open && <Detail c={open} activity={props.activity.filter((a) => a.email === open.email)} editable={editable} pending={pending} onClose={() => setOpenId(null)} onPatch={(p) => patch(open.id, p)}
        onDelete={() => confirm(`Delete ${open.name || open.email} from your contacts?`) && start(async () => {
          const r = await deleteContact(open.id);
          if (!r.ok) return setNotice({ tone: "bad", text: r.error });
          setRows((x) => x.filter((y) => y.id !== open.id)); setOpenId(null);
        })} />}
      {adding && <AddContact siteId={siteId} onClose={() => setAdding(false)} onAdded={(c) => { setRows((x) => [c, ...x]); setAdding(false); setOpenId(c.id); }} />}
    </InstalledApp>
  );
}

function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div className="absolute inset-y-0 end-0 w-full max-w-[440px] overflow-y-auto bg-panel shadow-2xl animate-[slide-in-right_.28s_cubic-bezier(.2,.8,.2,1)_both]">
        <button autoFocus onClick={onClose} aria-label="Close" className="absolute end-3 top-3 rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-ink"><X className="size-5" /></button>
        {children}
      </div>
    </div>
  );
}

function Detail({ c, activity, editable, pending, onClose, onPatch, onDelete }: {
  c: ContactRow; activity: Activity[]; editable: boolean; pending: boolean; onClose: () => void; onPatch: (p: Partial<ContactRow>) => void; onDelete: () => void;
}) {
  const [newTag, setNewTag] = useState("");
  const [notes, setNotes] = useState(c.notes);
  const addTag = () => { const t = newTag.trim().slice(0, 40); if (t && !c.tags.includes(t)) onPatch({ tags: [...c.tags, t] }); setNewTag(""); };
  return (
    <Drawer title={c.name || c.email} onClose={onClose}>
      <div className="p-6">
        <span className="flex size-14 items-center justify-center rounded-full text-[20px] font-semibold uppercase text-white" style={{ background: STAGES[c.stage].dot }}>{(c.name || c.email).charAt(0)}</span>
        <p className="mt-3 text-[20px] font-semibold tracking-tight">{c.name || c.email}</p>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-3">
          <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1.5 hover:text-accent"><Mail className="size-3.5" />{c.email}</a>
          {c.phone && <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1.5 hover:text-accent"><Phone className="size-3.5" />{c.phone}</a>}
        </div>

        <fieldset disabled={!editable} className="mt-6 space-y-5">
          <div>
            <Label>Stage</Label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(STAGES) as Stage[]).map((k) => (
                <button key={k} type="button" onClick={() => onPatch({ stage: k })} aria-pressed={c.stage === k}
                  className={cn("rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition", c.stage === k ? STAGES[k].tone + " ring-1 ring-inset ring-current" : "bg-soft text-ink-3 hover:text-ink")}>{STAGES[k].label}</button>
              ))}
            </div>
          </div>
          <div>
            <Label>Tags</Label>
            <div className="flex flex-wrap gap-1.5">
              {c.tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-md bg-soft py-1 ps-2 pe-1 text-[12.5px] font-medium text-ink-2">
                  {t}{editable && <button type="button" aria-label={`Remove tag ${t}`} onClick={() => onPatch({ tags: c.tags.filter((x) => x !== t) })} className="rounded p-0.5 hover:bg-ink/10"><X className="size-3" /></button>}
                </span>
              ))}
              {editable && c.tags.length < 20 && (
                <form onSubmit={(e) => { e.preventDefault(); addTag(); }} className="inline-flex">
                  <Input value={newTag} onChange={(e) => setNewTag(e.target.value)} maxLength={40} placeholder="Add tag" aria-label="Add tag" className="h-7 w-28 text-[12.5px]" />
                </form>
              )}
            </div>
          </div>
          <div>
            <Label>Private notes</Label>
            <Textarea rows={4} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== c.notes && onPatch({ notes })} placeholder="Only your team sees these." />
            <p className="mt-1 text-[11.5px] text-ink-3">{pending ? <span className="inline-flex items-center gap-1"><Loader2 className="size-3 animate-spin" />Saving…</span> : "Saved automatically."}</p>
          </div>
        </fieldset>

        <p className="mb-3 mt-7 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-3">Timeline</p>
        {activity.length === 0 ? <p className="text-[13px] text-ink-3">{c.sources.includes("manual") ? "Added by you." : "No activity found on this website."}</p> : (
          <ol className="relative space-y-4 border-s border-line ps-5">
            {activity.map((a, i) => {
              const I = KIND_ICON[a.kind];
              return (
                <li key={i} className="relative">
                  <span className="absolute -start-[31px] flex size-[21px] items-center justify-center rounded-full bg-panel text-ink-3 ring-1 ring-line"><I className="size-3" /></span>
                  <p className="text-[12px] text-ink-3">{SOURCE_LABEL[a.kind]} · {fmtDate(a.at, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
                  <p className="mt-0.5 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-2">{a.text}</p>
                </li>
              );
            })}
          </ol>
        )}
        {editable && <Button variant="ghost" size="sm" className="mt-8 text-bad" onClick={onDelete}><Trash2 className="size-3.5" />Delete contact</Button>}
      </div>
    </Drawer>
  );
}

function AddContact({ siteId, onClose, onAdded }: { siteId: string; onClose: () => void; onAdded: (c: ContactRow) => void }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <Drawer title="Add a contact" onClose={onClose}>
      <form className="space-y-4 p-6" onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
        start(async () => {
          const r = await addContact(siteId, { email: f.email ?? "", name: f.name ?? "", phone: f.phone ?? "" });
          if (!r.ok) return setError(r.error);
          const now = new Date().toISOString();
          onAdded({ id: r.id, email: f.email.trim().toLowerCase(), name: f.name.trim() || null, phone: f.phone.trim() || null, stage: "new", tags: [], sources: ["manual"], notes: "", last_activity_at: now, created_at: now });
        });
      }}>
        <p className="text-[20px] font-semibold tracking-tight">Add a contact</p>
        <div><Label htmlFor="c-email">Email</Label><Input id="c-email" name="email" type="email" required maxLength={254} autoFocus /></div>
        <div><Label htmlFor="c-name">Name</Label><Input id="c-name" name="name" maxLength={200} /></div>
        <div><Label htmlFor="c-phone">Phone</Label><Input id="c-phone" name="phone" type="tel" maxLength={50} /></div>
        {error && <p role="alert" className="text-[13px] text-bad">{error}</p>}
        <Button variant="primary" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}Add contact</Button>
      </form>
    </Drawer>
  );
}
