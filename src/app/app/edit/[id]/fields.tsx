"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, ImagePlus, Loader2, Plus, Shuffle, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { img, type Field } from "@/lib/site/sections";
import { cn } from "@/lib/utils";

const input = "w-full rounded-xl bg-soft px-3 py-2.5 text-[13.5px] outline-none ring-1 ring-inset ring-transparent transition placeholder:text-ink-3/70 hover:ring-line-2 focus:bg-panel focus:ring-2 focus:ring-ink";

export type FieldCtx = { workspaceId: string; siteId: string; pageSlugs: { slug: string; title: string }[] };

function ImageInput({ value, onChange, ctx }: { value: string; onChange: (v: string) => void; ctx: FieldCtx }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function upload(file: File) {
    setErr("");
    if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)) return setErr("Use a PNG, JPG, WebP, GIF or AVIF image.");
    if (file.size > 5 * 1024 * 1024) return setErr("Images must be 5 MB or smaller.");
    setBusy(true);
    const ext = file.type.split("/")[1].replace("jpeg", "jpg");
    const path = `${ctx.workspaceId}/${ctx.siteId}/${crypto.randomUUID()}.${ext}`;
    const supabase = createClient();
    const { error } = await supabase.storage.from("site-assets").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    setBusy(false);
    if (error) return setErr(error.message);
    onChange(supabase.storage.from("site-assets").getPublicUrl(path).data.publicUrl);
  }
  return (
    <div className="space-y-2">
      <div className="group relative aspect-[16/9] overflow-hidden rounded-xl bg-soft ring-1 ring-inset ring-line">
        {value
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={value} alt="" className="size-full object-cover" />
          : <div className="flex size-full flex-col items-center justify-center gap-1 text-[12px] text-ink-3"><ImagePlus className="size-5" />No image yet</div>}
        {busy && <div className="absolute inset-0 flex items-center justify-center bg-white/70"><Loader2 className="size-5 animate-spin text-accent" /></div>}
      </div>
      <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
        <label className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-panel text-[12.5px] font-semibold ring-1 ring-inset ring-line transition hover:bg-soft">
          <ImagePlus className="size-3.5" />{value ? "Replace" : "Upload"}
          <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
        </label>
        <button type="button" onClick={() => onChange(img("pick-" + Math.random().toString(36).slice(2, 8)))} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg ring-1 ring-inset ring-line text-[12.5px] font-medium transition hover:bg-soft" title="Try a different stock photo"><Shuffle className="size-3.5" />Stock photo</button>
        <button type="button" disabled={!value} onClick={() => onChange("")} className="inline-flex size-8 items-center justify-center rounded-lg ring-1 ring-inset ring-line text-ink-3 transition hover:bg-soft hover:text-bad disabled:opacity-40" title="Remove image" aria-label="Remove image"><Trash2 className="size-3.5" /></button>
      </div>
      <details className="text-[12px]">
        <summary className="cursor-pointer select-none text-ink-3 hover:text-ink">Use an image address instead</summary>
        <input className={cn(input, "mt-1.5")} value={value} placeholder="https://…" onChange={(e) => onChange(e.target.value)} />
      </details>
      {err && <p className="text-xs text-bad">{err}</p>}
    </div>
  );
}

function LinkInput({ value, onChange, ctx }: { value: { label: string; href: string }; onChange: (v: { label: string; href: string }) => void; ctx: FieldCtx }) {
  const listId = "pages-" + ctx.siteId;
  return (
    <div className="grid grid-cols-2 gap-1.5">
      <input className={input} value={value.label} placeholder="Button text" onChange={(e) => onChange({ ...value, label: e.target.value })} />
      <input className={input} value={value.href} placeholder="/contact" list={listId} onChange={(e) => onChange({ ...value, href: e.target.value })} />
      <datalist id={listId}>{ctx.pageSlugs.map((p) => <option key={p.slug} value={"/" + p.slug}>{p.title}</option>)}</datalist>
    </div>
  );
}

export function FieldEditor({ field, value, onChange, ctx }: { field: Field; value: unknown; onChange: (v: unknown) => void; ctx: FieldCtx }) {
  const label = <p className="mb-1.5 text-[12.5px] font-medium text-ink-2">{field.label}</p>;
  switch (field.kind) {
    case "text":
      return <div>{label}<input className={input} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} /></div>;
    case "color": {
      const v = /^#[0-9a-f]{6}$/i.test(String(value)) ? String(value) : "#888888";
      return (
        <div>{label}
          <div className="flex items-center gap-2">
            <input type="color" value={v} onChange={(e) => onChange(e.target.value)} aria-label={field.label} className="size-9 shrink-0 cursor-pointer rounded-lg border border-line bg-transparent p-0.5" />
            <input className={input} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} placeholder="#000000" />
          </div>
        </div>
      );
    }
    case "textarea":
      return <div>{label}<textarea className={cn(input, "min-h-[72px] resize-y leading-relaxed")} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} /></div>;
    case "image":
      return <div>{label}<ImageInput value={String(value ?? "")} onChange={onChange} ctx={ctx} /></div>;
    case "link":
      return <div>{label}<LinkInput value={(value as { label: string; href: string }) ?? { label: "", href: "#" }} onChange={onChange} ctx={ctx} /></div>;
    case "boolean":
      return (
        <label className="flex cursor-pointer items-center justify-between gap-3 py-1 text-[13px]">
          <span className="text-ink-2">{field.label}</span>
          <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
        </label>
      );
    case "select":
      return (
        <div>{label}
          <select className={input} value={String(value ?? "")} onChange={(e) => onChange(/^\d+$/.test(e.target.value) && field.key === "columns" ? Number(e.target.value) : e.target.value)}>
            {field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      );
    case "stringList": {
      const list = (value as string[]) ?? [];
      return (
        <div>{label}
          <div className="space-y-1.5">
            {list.map((s, i) => (
              <div key={i} className="flex gap-1.5">
                <input className={input} value={s} onChange={(e) => onChange(list.map((x, j) => (j === i ? e.target.value : x)))} />
                <button type="button" className="rounded-lg px-2 text-ink-3 hover:bg-soft hover:text-bad" onClick={() => onChange(list.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 className="size-3.5" /></button>
              </div>
            ))}
            <button type="button" className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-semibold text-ink-2 ring-1 ring-inset ring-line transition hover:bg-soft hover:text-ink" onClick={() => onChange([...list, ""])}><Plus className="size-3" />Add {field.itemLabel.toLowerCase()}</button>
          </div>
        </div>
      );
    }
    case "list":
      return <ListEditor field={field} value={(value as Record<string, unknown>[]) ?? []} onChange={onChange} ctx={ctx} />;
  }
}

function ListEditor({ field, value, onChange, ctx }: { field: Extract<Field, { kind: "list" }>; value: Record<string, unknown>[]; onChange: (v: unknown) => void; ctx: FieldCtx }) {
  const [open, setOpen] = useState<number | null>(null);
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    setOpen(j);
  };
  return (
    <div>
      <p className="mb-1.5 text-[12.5px] font-medium text-ink-2">{field.label}</p>
      <div className="space-y-1.5">
        {value.map((item, i) => {
          const title = String(item.title ?? item.name ?? item.q ?? item.quote ?? item.label ?? item.value ?? item.caption ?? `${field.itemLabel} ${i + 1}`).slice(0, 40) || `${field.itemLabel} ${i + 1}`;
          return (
            <div key={i} className="rounded-xl bg-panel ring-1 ring-inset ring-line">
              <div className="flex items-center gap-1 px-2 py-1.5">
                <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex-1 truncate text-start text-[13px]">{title}</button>
                <button type="button" onClick={() => move(i, -1)} className="rounded p-1 text-ink-3 hover:bg-soft" aria-label="Move up"><ChevronUp className="size-3.5" /></button>
                <button type="button" onClick={() => move(i, 1)} className="rounded p-1 text-ink-3 hover:bg-soft" aria-label="Move down"><ChevronDown className="size-3.5" /></button>
                <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="rounded p-1 text-ink-3 hover:bg-soft hover:text-bad" aria-label="Remove"><Trash2 className="size-3.5" /></button>
              </div>
              {open === i && (
                <div className="space-y-3 border-t border-line p-2.5">
                  {field.fields.map((f) => (
                    <FieldEditor key={f.key} field={f} value={item[f.key]} ctx={ctx} onChange={(v) => onChange(value.map((x, j) => (j === i ? { ...x, [f.key]: v } : x)))} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <button type="button" className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-semibold text-ink-2 ring-1 ring-inset ring-line transition hover:bg-soft hover:text-ink" onClick={() => { onChange([...value, structuredClone(field.newItem)]); setOpen(value.length); }}>
          <Plus className="size-3" />Add {field.itemLabel.toLowerCase()}
        </button>
      </div>
    </div>
  );
}
