"use client";

// One editor for every kind of thing the site-builder apps manage: products, listings,
// properties, roadmap ideas, changelog posts, events and jobs. The fields come from KINDS,
// so the editor, the server-side cleaning and the public pages always agree.
import { useMemo, useState, useTransition, type ReactNode } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUp, Check, Copy, ExternalLink, Eye, EyeOff, ImagePlus, Loader2, Pencil, Plus, Search, Star, Trash2, X,
} from "lucide-react";
import { Badge, Button, Card, Input, Label, Select, Textarea } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import {
  KINDS, formatMoney, missing, toLocalInput, type Field, type Item, type ItemStatus, type Kind,
} from "@/lib/apps/collections";
import { deleteItem, duplicateItem, moveItem, saveItem, setItemFeatured, setItemStatus } from "@/app/actions/collections";
import { Empty, fmtDate, Switch, type Notice } from "./InstalledApp";

export type ItemsCtx = {
  siteId: string; workspaceId: string; editable: boolean; liveBase: string; published: boolean;
  timezone?: string; categories?: string[]; currency?: string; areaUnit?: "sqft" | "sqm";
};

const STATUS: Record<ItemStatus, { label: string; tone: "good" | "neutral" | "warn" | "accent" }> = {
  published: { label: "Live", tone: "good" }, draft: { label: "Draft", tone: "neutral" }, pending: { label: "Waiting for approval", tone: "warn" }, hidden: { label: "Hidden", tone: "neutral" },
};

/** A short line under each item's name in the list. */
function subline(item: Item, ctx: ItemsCtx): string {
  const d = item.data;
  const s = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : "");
  const money = (k: string) => (typeof d[k] === "number" ? formatMoney(d[k] as number, ctx.currency ?? "GBP") : "");
  switch (item.kind) {
    case "product": return [money("price"), item.stock === null ? "" : item.stock === 0 ? "Sold out" : `${item.stock} in stock`, s("category")].filter(Boolean).join(" · ");
    case "listing": return [s("category"), s("area")].filter(Boolean).join(" · ");
    case "property": return [money("price"), s("listing") === "rent" ? "To rent" : "For sale", s("location")].filter(Boolean).join(" · ");
    case "roadmap": return `${item.votes} ${item.votes === 1 ? "vote" : "votes"}`;
    case "changelog": return s("date") ? fmtDate(`${s("date")}T12:00:00Z`) : "";
    case "event": return [s("starts") ? fmtDate(s("starts"), { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }, ctx.timezone) : "",
      item.capacity !== null ? `${item.taken} of ${item.capacity} places taken` : item.taken ? `${item.taken} going` : ""].filter(Boolean).join(" · ");
    case "job": return [s("location"), s("closes") ? `Closes ${fmtDate(`${s("closes")}T12:00:00Z`)}` : ""].filter(Boolean).join(" · ");
    case "post": return [s("date") ? fmtDate(`${s("date")}T12:00:00Z`) : "", s("category")].filter(Boolean).join(" · ");
  }
}

/** The editable form of an item: numbers as text, event times in the website's time zone. */
function toForm(item: Item | null, kind: Kind, tz?: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of KINDS[kind].fields) {
    const v = f.column ? item?.[f.column] : item?.data[f.key];
    if (f.type === "datetime") out[f.key] = toLocalInput(v, tz);
    else if (f.type === "money" || f.type === "int") out[f.key] = typeof v === "number" ? String(v) : "";
    else if (f.type === "images" || f.type === "list") out[f.key] = Array.isArray(v) ? v : [];
    else if (f.type === "toggle") out[f.key] = typeof v === "boolean" ? v : f.key === "rsvp";
    else if (f.type === "rich") out[f.key] = v && typeof v === "object" ? v : null;
    else out[f.key] = typeof v === "string" ? v : "";
  }
  if (kind === "property" && !out.listing) out.listing = "sale";
  if (kind === "property" && !out.propertyStatus) out.propertyStatus = "available";
  if (kind === "roadmap" && !out.stage) out.stage = "planned";
  if (kind === "changelog" && !out.date) out.date = new Date().toISOString().slice(0, 10);
  if (kind === "changelog" && !out.tag) out.tag = "new";
  return out;
}

export function ItemsManager({ kind, ctx, items, setItems, onNotice, addLabel, renderEditor, startNew }: {
  kind: Kind; ctx: ItemsCtx; items: Item[]; setItems: (fn: (x: Item[]) => Item[]) => void; onNotice: (n: Notice) => void; addLabel?: string;
  /** Open straight on a new item (the first post, right after starting a blog). */
  startNew?: boolean;
  /** A kind's own editor in place of the standard form (the Blog's writing screen). */
  renderEditor?: (p: { item: Item | null; onClose: () => void; onSaved: (i: Item) => void }) => ReactNode;
}) {
  const def = KINDS[kind];
  const [editing, setEditing] = useState<Item | "new" | null>(startNew && ctx.editable ? "new" : null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | ItemStatus>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const mine = useMemo(() => items.filter((i) => i.kind === kind), [items, kind]);
  const pending = mine.filter((i) => i.status === "pending").length;
  const shown = mine.filter((i) => (filter === "all" || i.status === filter) && (!q || JSON.stringify(i.data).toLowerCase().includes(q.toLowerCase())));
  const reorderable = filter === "all" && !q && kind !== "changelog" && kind !== "event" && kind !== "post";

  const run = (id: string, fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => {
    setBusy(id);
    start(async () => {
      const r = await fn();
      setBusy(null);
      if (!r.ok) return onNotice({ tone: "bad", text: r.error ?? "Something went wrong." });
      onNotice(null);
      after?.();
    });
  };
  const status = (i: Item, s: ItemStatus) => run(i.id, () => setItemStatus(ctx.siteId, i.id, s), () => setItems((x) => x.map((y) => (y.id === i.id ? { ...y, status: s } : y))));
  const feature = (i: Item) => run(i.id, () => setItemFeatured(ctx.siteId, i.id, !i.featured), () => setItems((x) => x.map((y) => (y.id === i.id ? { ...y, featured: !i.featured } : y))));
  const remove = (i: Item, why = "Delete") => confirm(`${why} “${String(i.data.title ?? "")}”? This can't be undone.`) &&
    run(i.id, () => deleteItem(ctx.siteId, i.id), () => setItems((x) => x.filter((y) => y.id !== i.id)));
  const duplicate = (i: Item) => {
    setBusy(i.id);
    start(async () => {
      const r = await duplicateItem(ctx.siteId, i.id);
      setBusy(null);
      if (!r.ok) return onNotice({ tone: "bad", text: r.error });
      setItems((x) => [r.item, ...x]);
      setEditing(r.item);
    });
  };
  const move = (i: Item, d: -1 | 1) => {
    const list = [...mine];
    const at = list.findIndex((x) => x.id === i.id), to = at + d;
    if (to < 0 || to >= list.length) return;
    [list[at], list[to]] = [list[to], list[at]];
    const ids = list.map((x) => x.id);
    setItems((x) => [...x.filter((y) => y.kind !== kind), ...list.map((y, n) => ({ ...y, sort: n }))]);
    run(i.id, () => moveItem(ctx.siteId, ids));
  };

  if (editing && renderEditor) {
    return renderEditor({
      item: editing === "new" ? null : editing, onClose: () => setEditing(null),
      onSaved: (it) => setItems((x) => (x.some((y) => y.id === it.id) ? x.map((y) => (y.id === it.id ? it : y)) : [it, ...x])),
    });
  }
  if (editing) {
    return <ItemEditor kind={kind} ctx={ctx} item={editing === "new" ? null : editing} onClose={() => setEditing(null)}
      onSaved={(it, close) => { setItems((x) => (x.some((y) => y.id === it.id) ? x.map((y) => (y.id === it.id ? it : y)) : [it, ...x])); if (close) setEditing(null); else setEditing(it); }} />;
  }

  const filters: { id: "all" | ItemStatus; label: string; n: number }[] = [
    { id: "all", label: "All", n: mine.length }, { id: "published", label: "Live", n: mine.filter((i) => i.status === "published").length },
    { id: "draft", label: "Drafts", n: mine.filter((i) => i.status === "draft").length },
    ...(pending ? [{ id: "pending" as const, label: "Waiting for approval", n: pending }] : []),
    ...(mine.some((i) => i.status === "hidden") ? [{ id: "hidden" as const, label: "Hidden", n: mine.filter((i) => i.status === "hidden").length }] : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {filters.map((f) => (
            <button key={f.id} onClick={() => setFilter(f.id)} className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium transition",
              filter === f.id ? "bg-ink text-on-ink" : "bg-panel text-ink-2 ring-1 ring-inset ring-line hover:text-ink", f.id === "pending" && filter !== f.id && "ring-warn/40 text-warn")}>
              {f.label}<span className="tabular-nums opacity-70">{f.n}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {mine.length > 6 && (
            <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${def.plural}`} className="h-10 w-52 pl-9" aria-label={`Search ${def.plural}`} /></div>
          )}
          {ctx.editable && <Button onClick={() => setEditing("new")}><Plus className="size-4" />{addLabel ?? `Add ${def.noun}`}</Button>}
        </div>
      </div>

      {mine.length === 0 ? (
        <Empty icon={Plus} title={`No ${def.plural} yet`} text={def.empty} action={ctx.editable ? <Button onClick={() => setEditing("new")}><Plus className="size-4" />{addLabel ?? `Add your first ${def.noun}`}</Button> : undefined} />
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-2 px-4 py-10 text-center text-[13.5px] text-ink-3">Nothing matches.</p>
      ) : (
        <Card className="divide-y divide-line overflow-hidden">
          {shown.map((i, n) => {
            const img = Array.isArray(i.data.images) ? (i.data.images as string[])[0] : "";
            const live = i.status === "published" && ctx.published && kind !== "roadmap";
            const st = STATUS[i.status];
            return (
              <div key={i.id} className={cn("flex items-center gap-3 px-4 py-3", busy === i.id && "opacity-60")}>
                {reorderable && ctx.editable && (
                  <div className="hidden flex-col sm:flex">
                    <button onClick={() => move(i, -1)} disabled={n === 0} className="rounded p-0.5 text-ink-3 hover:text-ink disabled:opacity-25" aria-label="Move up"><ArrowUp className="size-3.5" /></button>
                    <button onClick={() => move(i, 1)} disabled={n === shown.length - 1} className="rounded p-0.5 text-ink-3 hover:text-ink disabled:opacity-25" aria-label="Move down"><ArrowDown className="size-3.5" /></button>
                  </div>
                )}
                {def.fields.some((f) => f.key === "images") && (
                  <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-soft">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {img ? <img src={img} alt="" className="size-full object-cover" /> : <div className="flex size-full items-center justify-center text-ink-3"><ImagePlus className="size-4" /></div>}
                  </div>
                )}
                <button className="min-w-0 flex-1 text-start" onClick={() => setEditing(i)} disabled={!ctx.editable && false}>
                  <p className="flex items-center gap-2 truncate text-[14px] font-semibold">
                    {i.featured && <Star className="size-3.5 shrink-0 fill-amber-400 text-amber-400" aria-label="Featured" />}
                    <span className="truncate">{String(i.data.title ?? "Untitled")}</span>
                  </p>
                  <p className="truncate text-[12.5px] text-ink-3">{subline(i, ctx) || " "}{i.status === "pending" && i.submitter_email ? ` · from ${i.submitter_email}` : ""}</p>
                </button>
                <Badge tone={st.tone} className="hidden sm:inline-flex">{st.label}</Badge>
                {ctx.editable && i.status === "pending" ? (
                  <div className="flex gap-1.5">
                    <Button size="sm" onClick={() => status(i, "published")}><Check className="size-4" />Approve</Button>
                    <Button size="sm" variant="secondary" onClick={() => remove(i, "Reject and delete")}><X className="size-4" />Reject</Button>
                  </div>
                ) : (
                  <div className="flex items-center">
                    {live && <a href={`${ctx.liveBase}/${def.path}/${i.slug}`} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-ink" aria-label="View on website" title="View on website"><ExternalLink className="size-4" /></a>}
                    {ctx.editable && <>
                      <button onClick={() => feature(i)} className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-ink" title={i.featured ? "Stop featuring" : "Feature (shown first)"} aria-label={i.featured ? "Stop featuring" : "Feature"}><Star className={cn("size-4", i.featured && "fill-amber-400 text-amber-400")} /></button>
                      {i.status === "published"
                        ? <button onClick={() => status(i, "hidden")} className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-ink" title="Hide from the website" aria-label="Hide"><EyeOff className="size-4" /></button>
                        : <button onClick={() => status(i, "published")} className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-good" title="Put live" aria-label="Put live"><Eye className="size-4" /></button>}
                      <button onClick={() => duplicate(i)} className="hidden rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-ink sm:block" title="Duplicate" aria-label="Duplicate"><Copy className="size-4" /></button>
                      <button onClick={() => setEditing(i)} className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-ink" title="Edit" aria-label="Edit"><Pencil className="size-4" /></button>
                      <button onClick={() => remove(i)} className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-bad" title="Delete" aria-label="Delete"><Trash2 className="size-4" /></button>
                    </>}
                  </div>
                )}
              </div>
            );
          })}
        </Card>
      )}
      {reorderable && mine.length > 1 && ctx.editable && <p className="text-[12.5px] text-ink-3">Use the arrows to choose the order on your website. Featured {def.plural} always come first.</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- the editor */

function ItemEditor({ kind, ctx, item, onClose, onSaved }: { kind: Kind; ctx: ItemsCtx; item: Item | null; onClose: () => void; onSaved: (i: Item, close: boolean) => void }) {
  const def = KINDS[kind];
  const [form, setForm] = useState(() => toForm(item, kind, ctx.timezone));
  const [featured, setFeatured] = useState(item?.featured ?? false);
  const [error, setError] = useState("");
  const [saving, start] = useTransition();
  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));
  const live = item?.status === "published";
  const gaps = missing(kind, Object.fromEntries(Object.entries(form).filter(([, v]) => v !== "" && !(Array.isArray(v) && !v.length))));

  const save = (status: ItemStatus, close: boolean) => start(async () => {
    setError("");
    const r = await saveItem(ctx.siteId, { id: item?.id, kind, status, featured, data: form });
    if (!r.ok) return setError(r.error);
    onSaved(r.item, close);
  });

  const visible = def.fields.filter((f) => !f.showIf || f.showIf.is.includes(String(form[f.showIf.key] ?? "")));
  return (
    <div className="animate-fade-up">
      <button onClick={onClose} className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-3.5" />All {def.plural}</button>
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <fieldset disabled={!ctx.editable || saving}>
          <Card className="grid grid-cols-2 gap-x-4 gap-y-5 p-5 sm:p-6">
            {visible.map((f) => (
              <div key={f.key} className={cn(f.half ? "col-span-2 sm:col-span-1" : "col-span-2")}>
                <FieldInput field={f} value={form[f.key]} onChange={(v) => set(f.key, v)} ctx={ctx} kind={kind} taken={item?.taken ?? 0} />
              </div>
            ))}
          </Card>
        </fieldset>
        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between"><span className="text-[13px] font-medium text-ink-2">Status</span><Badge tone={item ? STATUS[item.status].tone : "neutral"}>{item ? STATUS[item.status].label : "New"}</Badge></div>
            {kind !== "roadmap" && kind !== "changelog" && (
              <label className="flex items-center justify-between gap-3 text-[13px]"><span className="text-ink-2">Featured (shown first)</span><Switch checked={featured} onChange={() => setFeatured(!featured)} label="Featured" disabled={!ctx.editable} /></label>
            )}
            {gaps.length > 0 && <p className="rounded-lg bg-soft px-3 py-2 text-[12.5px] text-ink-2">To put it live, add: <strong>{gaps.join(", ")}</strong></p>}
            {error && <p role="alert" className="rounded-lg bg-bad/10 px-3 py-2 text-[12.5px] font-medium text-bad">{error}</p>}
            {ctx.editable && (
              <div className="grid gap-2">
                <Button disabled={saving || gaps.length > 0} onClick={() => save("published", true)}>{saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}{live ? "Save changes" : "Save and put live"}</Button>
                <Button variant="secondary" disabled={saving} onClick={() => save(live ? "hidden" : item?.status === "hidden" ? "hidden" : "draft", false)}>{live ? "Save and hide" : "Save as draft"}</Button>
              </div>
            )}
            {!ctx.published && <p className="text-[12px] leading-relaxed text-ink-3">Your website isn&apos;t published yet. Live {def.plural} appear once it is.</p>}
            {item && live && ctx.published && kind !== "roadmap" && (
              <a href={`${ctx.liveBase}/${def.path}/${item.slug}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-[12.5px] font-medium text-accent hover:underline"><ExternalLink className="size-3.5" />/{def.path}/{item.slug}</a>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}

function FieldInput({ field: f, value, onChange, ctx, kind, taken }: { field: Field; value: unknown; onChange: (v: unknown) => void; ctx: ItemsCtx; kind: Kind; taken: number }) {
  const id = `f-${f.key}`;
  const str = typeof value === "string" ? value : "";
  const label = <Label htmlFor={id}>{f.label}{!f.required && f.type !== "toggle" && !/optional/i.test(f.label) && <span className="font-normal text-ink-3"> (optional)</span>}</Label>;
  const help = f.help && <p className="mt-1 text-[12px] text-ink-3">{f.help}</p>;
  switch (f.type) {
    case "textarea":
      return <div>{label}<Textarea id={id} rows={f.max && f.max > 2000 ? 8 : 3} maxLength={f.max} value={str} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />{help}</div>;
    case "money":
      return <div>{label}<div className="relative"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-ink-3">{ctx.currency ?? "GBP"}</span>
        <Input id={id} inputMode="decimal" className="pl-12" value={str} placeholder="0.00" onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))} /></div>{help}</div>;
    case "int":
      return <div>{label}<Input id={id} type="number" min={f.min ?? 0} max={f.max} value={str} placeholder={f.key === "stock" || f.key === "capacity" ? "No limit" : ""} onChange={(e) => onChange(e.target.value)} />
        {f.key === "size" ? <p className="mt-1 text-[12px] text-ink-3">In {ctx.areaUnit === "sqm" ? "square metres" : "square feet"}.</p> : help}
        {f.key === "capacity" && taken > 0 && <p className="mt-1 text-[12px] text-ink-2">{taken} {taken === 1 ? "person is" : "people are"} already going.</p>}</div>;
    case "select": {
      const opts = f.key === "category" && kind === "listing" ? (ctx.categories ?? []).map((c) => [c, c] as const) : f.options ?? [];
      if (f.key === "category" && kind === "listing" && !opts.length) {
        return <div>{label}<Input id={id} maxLength={60} value={str} onChange={(e) => onChange(e.target.value)} /><p className="mt-1 text-[12px] text-ink-3">Set up a category list in Settings to keep them tidy.</p></div>;
      }
      return <div>{label}<Select id={id} value={str} onChange={(e) => onChange(e.target.value)}>
        {!opts.some(([k]) => k === "") && <option value="">Choose…</option>}{opts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>{help}</div>;
    }
    case "list": {
      const arr = Array.isArray(value) ? (value as string[]) : [];
      return <div>{label}<Textarea id={id} rows={Math.min(8, Math.max(3, arr.length + 1))} value={arr.join("\n")} onChange={(e) => onChange(e.target.value.split("\n").slice(0, f.maxItems ?? 12))} />
        <p className="mt-1 text-[12px] text-ink-3">One per line.{f.help ? ` ${f.help}` : ""}</p></div>;
    }
    case "images":
      return <div>{label}<ImagesInput value={Array.isArray(value) ? (value as string[]) : []} onChange={onChange} max={f.maxItems ?? 8} ctx={ctx} />{help}</div>;
    case "datetime":
      return <div>{label}<Input id={id} type="datetime-local" value={str} onChange={(e) => onChange(e.target.value)} />{ctx.timezone && <p className="mt-1 text-[12px] text-ink-3">{ctx.timezone.replace(/_/g, " ")} time</p>}</div>;
    case "date":
      return <div>{label}<Input id={id} type="date" value={str} onChange={(e) => onChange(e.target.value)} />{help}</div>;
    case "toggle":
      return <label className="flex items-center justify-between gap-3 rounded-xl bg-soft px-4 py-3 text-[13.5px] font-medium">{f.label}<Switch checked={value === true} onChange={() => onChange(value !== true)} label={f.label} disabled={!ctx.editable} /></label>;
    default:
      return <div>{label}<Input id={id} type={f.type === "email" ? "email" : f.type === "phone" ? "tel" : "text"} inputMode={f.type === "url" ? "url" : undefined} maxLength={f.max ?? (f.type === "url" ? 500 : 120)}
        value={str} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />{help}</div>;
  }
}

export function ImagesInput({ value, onChange, max, ctx }: { value: string[]; onChange: (v: string[]) => void; max: number; ctx: ItemsCtx }) {
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState("");
  const [url, setUrl] = useState("");
  async function upload(files: FileList) {
    setErr("");
    const room = Math.max(0, max - value.length);
    const list = [...files].slice(0, room);
    if (files.length > room) setErr(`You can add up to ${max} photos.`);
    const added: string[] = [];
    const supabase = createClient();
    for (const file of list) {
      if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)) { setErr("Use PNG, JPG, WebP, GIF or AVIF images."); continue; }
      if (file.size > 5 * 1024 * 1024) { setErr("Each photo must be 5 MB or smaller."); continue; }
      setBusy((b) => b + 1);
      const path = `${ctx.workspaceId}/${ctx.siteId}/${crypto.randomUUID()}.${file.type.split("/")[1].replace("jpeg", "jpg")}`;
      const { error } = await supabase.storage.from("site-assets").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
      setBusy((b) => b - 1);
      if (error) { setErr("Couldn't upload a photo. Please try again."); continue; }
      added.push(supabase.storage.from("site-assets").getPublicUrl(path).data.publicUrl);
    }
    if (added.length) onChange([...value, ...added].slice(0, max));
  }
  const move = (i: number, d: number) => { const n = [...value]; [n[i], n[i + d]] = [n[i + d], n[i]]; onChange(n); };
  const addUrl = () => {
    const u = url.trim();
    if (!/^https:\/\/[^\s<>"']+$/.test(u)) return setErr("Use an image address starting with https://");
    onChange([...value, u].slice(0, max)); setUrl(""); setErr("");
  };
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {value.map((src, i) => (
          <div key={src + i} className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-soft">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="size-full object-cover" />
            {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[10.5px] font-semibold text-white">Main</span>}
            <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move earlier" className="rounded-md bg-white/90 p-1 text-ink shadow disabled:opacity-0"><ArrowUp className="size-3.5 -rotate-90" /></button>
              <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove photo" className="rounded-md bg-white/90 p-1 text-bad shadow"><Trash2 className="size-3.5" /></button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move later" className="rounded-md bg-white/90 p-1 text-ink shadow disabled:opacity-0"><ArrowUp className="size-3.5 rotate-90" /></button>
            </div>
          </div>
        ))}
        {value.length < max && (
          <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line-2 text-[12px] font-medium text-ink-3 transition hover:border-ink-3 hover:text-ink">
            {busy ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}{busy ? "Uploading…" : "Add photos"}
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" multiple className="sr-only" disabled={busy > 0} onChange={(e) => { if (e.target.files?.length) upload(e.target.files); e.target.value = ""; }} />
          </label>
        )}
      </div>
      {value.length < max && (
        <details className="text-[12px]">
          <summary className="cursor-pointer select-none text-ink-3 hover:text-ink">Add by image address instead</summary>
          <div className="mt-1.5 flex gap-1.5"><Input value={url} placeholder="https://…" onChange={(e) => setUrl(e.target.value)} className="h-9" /><Button type="button" size="sm" variant="secondary" onClick={addUrl}>Add</Button></div>
        </details>
      )}
      {err && <p className="text-[12px] text-bad">{err}</p>}
    </div>
  );
}
