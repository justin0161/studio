"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Contact, Copy, Download, Globe, ImagePlus, Link2, Loader2, Mail, MessageSquare, Pencil, Phone, Plus, QrCode, ScanLine, Trash2, Type, Wifi, X, type LucideIcon } from "lucide-react";
import { Button, Card, Input, Label, Select, Textarea } from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  defaultStyle, MAX_CODES, MAX_LOGO, normalizeStyle, PRESETS, QR_KINDS, qrPayload, qrSvg, styleWarnings,
  type QrCode as Code, type QrDots, type QrEyes, type QrKind, type QrLevel, type QrSettings, type QrStyle,
} from "@/lib/apps/qr";
import { Empty, fmtDate, InstalledApp, useAppSettings, type TabDef } from "./InstalledApp";

type Tab = "create" | "saved";
type Draft = { id: string | null; name: string; kind: QrKind; fields: Record<string, string>; style: QrStyle };

const KIND_ICON: Record<QrKind, LucideIcon> = { page: Globe, url: Link2, text: Type, email: Mail, phone: Phone, sms: MessageSquare, wifi: Wifi, vcard: Contact };
const DOTS: { id: QrDots; label: string }[] = [{ id: "rounded", label: "Flowing" }, { id: "soft", label: "Soft" }, { id: "dots", label: "Dots" }, { id: "square", label: "Square" }];
const EYES: { id: QrEyes; label: string }[] = [{ id: "rounded", label: "Rounded" }, { id: "circle", label: "Circle" }, { id: "square", label: "Square" }];
const LEVELS: { id: QrLevel; label: string }[] = [
  { id: "L", label: "Low: smallest code" }, { id: "M", label: "Medium: good for most uses" },
  { id: "Q", label: "High: copes with some damage" }, { id: "H", label: "Highest: for logos and rough surfaces" },
];
const CAPTIONS = ["Scan me", "Scan to visit", "Scan to book", "Scan for the menu", "Scan to join our Wi-Fi", "Scan to review us"];

export function QrApp(props: {
  siteId: string; siteName: string; enabled: boolean; editable: boolean; published: boolean; installed: string[];
  initial: QrSettings; siteBase: string; pages: { slug: string; title: string }[]; primary: string;
}) {
  const { siteId, editable } = props;
  const s = useAppSettings("qr", siteId, props.initial);
  const codes = s.settings.codes;
  const fresh = (): Draft => ({ id: null, name: "", kind: props.siteBase ? "page" : "url", fields: {}, style: defaultStyle() });
  const [draft, setDraft] = useState<Draft>(fresh);
  const [tab, setTab] = useState<Tab>("create");
  const patchStyle = (p: Partial<QrStyle>) => setDraft((d) => ({ ...d, style: normalizeStyle({ ...d.style, ...p }) }));
  const setField = (k: string, v: string) => setDraft((d) => ({ ...d, fields: { ...d.fields, [k]: v } }));

  const payload = useMemo(() => qrPayload(draft.kind, draft.fields, props.siteBase), [draft.kind, draft.fields, props.siteBase]);
  const rendered = useMemo(() => {
    if ("error" in payload) return { error: payload.error };
    try { return { svg: qrSvg(payload.text, draft.style, { idPrefix: "qr-live" }), text: payload.text }; }
    catch (e) { return { error: (e as Error).message }; }
  }, [payload, draft.style]);
  const scan = useScanCheck("svg" in rendered ? rendered.svg! : "", "text" in rendered ? rendered.text! : "");
  const warnings = styleWarnings(draft.style);

  const defaultName = () => {
    const f = draft.fields;
    if (draft.kind === "page") return `${props.pages.find((p) => p.slug === (f.page ?? ""))?.title ?? "Home"} page`;
    if (draft.kind === "wifi") return `Wi-Fi: ${f.ssid ?? ""}`.trim();
    if (draft.kind === "vcard") return [f.first, f.last].filter(Boolean).join(" ") || f.org || "Contact card";
    return QR_KINDS[draft.kind];
  };

  const save = () => {
    if (!("svg" in rendered)) return;
    const code: Code = {
      id: draft.id ?? crypto.randomUUID(), name: draft.name.trim() || defaultName(), kind: draft.kind, fields: draft.fields, style: draft.style,
      created: codes.find((c) => c.id === draft.id)?.created ?? new Date().toISOString(),
    };
    const next = draft.id ? codes.map((c) => (c.id === draft.id ? code : c)) : [code, ...codes];
    s.setSettings({ codes: next });
    s.save({ codes: next });
    setDraft((d) => ({ ...d, id: code.id, name: code.name }));
  };
  const edit = (c: Code) => { setDraft({ id: c.id, name: c.name, kind: c.kind, fields: { ...c.fields }, style: c.style }); setTab("create"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const remove = (c: Code) => {
    if (!confirm(`Delete "${c.name}"? Codes you've already printed keep working.`)) return;
    const next = codes.filter((x) => x.id !== c.id);
    s.setSettings({ codes: next });
    s.save({ codes: next });
    if (draft.id === c.id) setDraft(fresh());
  };

  const tabs: TabDef<Tab>[] = [{ id: "create", label: draft.id ? "Edit code" : "Create", icon: Plus }, { id: "saved", label: "Saved codes", icon: QrCode, count: codes.length }];
  const full = !draft.id && codes.length >= MAX_CODES;

  return (
    <InstalledApp appId="qr" siteId={siteId} siteName={props.siteName} enabled={props.enabled} editable={editable} published={props.published}
      installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={s.notice}
      removeText="Your saved codes are deleted from Work Office App. Codes you've already printed or shared keep working.">
      {tab === "saved" ? (
        codes.length === 0 ? (
          <Empty icon={QrCode} title="No saved codes yet" text="Design a code and save it to keep it here, ready to download again any time." action={<Button variant="accent" onClick={() => setTab("create")}><Plus className="size-4" />Create a QR code</Button>} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {codes.map((c) => <SavedCard key={c.id} code={c} siteBase={props.siteBase} editable={editable} onEdit={() => edit(c)} onDelete={() => remove(c)} />)}
          </div>
        )
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="min-w-0 space-y-5">
            {draft.id && (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-accent-soft/60 px-4 py-3 text-[13.5px] text-accent-ink ring-1 ring-inset ring-accent/10">
                <span>Editing <strong>{draft.name}</strong></span>
                <button onClick={() => setDraft(fresh())} className="inline-flex items-center gap-1 text-[12.5px] font-semibold hover:underline"><X className="size-3.5" />Start a new code</button>
              </div>
            )}
            <Card className="p-5">
              <Step n={1} title="What should it open?" />
              <div role="radiogroup" aria-label="What the code opens" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(Object.keys(QR_KINDS) as QrKind[]).map((k) => {
                  const I = KIND_ICON[k];
                  return (
                    <button key={k} type="button" role="radio" aria-checked={draft.kind === k} onClick={() => setDraft((d) => ({ ...d, kind: k }))}
                      className={cn("flex flex-col items-start gap-2 rounded-xl border p-3 text-start text-[12.5px] font-medium leading-snug transition",
                        draft.kind === k ? "border-accent bg-accent-soft text-accent-ink ring-1 ring-accent" : "border-line text-ink-2 hover:border-line-2 hover:text-ink")}>
                      <I className="size-4" />{QR_KINDS[k]}
                    </button>
                  );
                })}
              </div>
              <div className="mt-5"><Fields kind={draft.kind} f={draft.fields} set={setField} pages={props.pages} siteBase={props.siteBase} /></div>
            </Card>

            <Card className="p-5">
              <Step n={2} title="Make it yours" />
              <p className="mt-4 text-[12.5px] font-semibold text-ink-2">Quick looks</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[...PRESETS, { name: "Your brand", style: { fg: darken(props.primary), fg2: "", eye: darken(props.primary), bg: "#ffffff", dots: "rounded" as const, eyes: "rounded" as const } }].map((p) => (
                  <button key={p.name} type="button" onClick={() => patchStyle(p.style)}
                    className="inline-flex h-9 items-center gap-2 rounded-full border border-line ps-1.5 pe-3 text-[12.5px] font-medium text-ink-2 transition hover:border-line-2 hover:text-ink">
                    <span className="size-6 rounded-full ring-1 ring-inset ring-black/10" style={{ background: p.style.fg2 ? `linear-gradient(135deg, ${p.style.fg}, ${p.style.fg2})` : p.style.fg }} />{p.name}
                  </button>
                ))}
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <ColorField label="Code colour" value={draft.style.fg} onChange={(fg) => patchStyle({ fg, eye: draft.style.eye === draft.style.fg ? fg : draft.style.eye })} />
                <div>
                  <Label>Gradient</Label>
                  <div className="flex items-center gap-2">
                    <Select value={draft.style.fg2 ? "on" : "off"} onChange={(e) => patchStyle({ fg2: e.target.value === "on" ? (draft.style.fg2 || "#db2777") : "" })} className="flex-1">
                      <option value="off">Solid colour</option><option value="on">Blend into a second colour</option>
                    </Select>
                    {draft.style.fg2 && <ColorSwatch label="Second colour" value={draft.style.fg2} onChange={(fg2) => patchStyle({ fg2 })} />}
                  </div>
                </div>
                <ColorField label="Corner colour" value={draft.style.eye} onChange={(eye) => patchStyle({ eye })} />
                <div>
                  <Label>Background</Label>
                  <div className="flex items-center gap-2">
                    <Select value={draft.style.bg === "transparent" ? "none" : "color"} onChange={(e) => patchStyle({ bg: e.target.value === "none" ? "transparent" : "#ffffff" })} className="flex-1">
                      <option value="color">Colour</option><option value="none">See-through</option>
                    </Select>
                    {draft.style.bg !== "transparent" && <ColorSwatch label="Background colour" value={draft.style.bg} onChange={(bg) => patchStyle({ bg })} />}
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <ShapePicker label="Dots" options={DOTS} value={draft.style.dots} onChange={(dots) => patchStyle({ dots })} preview={(id) => ({ ...draft.style, dots: id as QrDots, logo: "", caption: "" })} />
                <ShapePicker label="Corners" options={EYES} value={draft.style.eyes} onChange={(eyes) => patchStyle({ eyes })} preview={(id) => ({ ...draft.style, eyes: id as QrEyes, logo: "", caption: "" })} />
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <LogoField value={draft.style.logo} onChange={(logo) => patchStyle({ logo })} />
                <div>
                  <Label>Words under the code</Label>
                  <Input value={draft.style.caption} maxLength={40} placeholder="Scan to book" list="qr-captions" onChange={(e) => patchStyle({ caption: e.target.value })} />
                  <datalist id="qr-captions">{CAPTIONS.map((c) => <option key={c} value={c} />)}</datalist>
                </div>
              </div>

              <details className="group mt-5 rounded-xl bg-soft/60 px-4 py-3">
                <summary className="cursor-pointer text-[13px] font-semibold text-ink-2">More settings</summary>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Error correction</Label>
                    <Select value={draft.style.level} disabled={!!draft.style.logo} onChange={(e) => patchStyle({ level: e.target.value as QrLevel })}>
                      {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                    </Select>
                    {draft.style.logo && <p className="mt-1 text-[11.5px] text-ink-3">Set to Highest because the logo covers part of the code.</p>}
                  </div>
                  <div>
                    <Label>Border</Label>
                    <Select value={draft.style.margin} onChange={(e) => patchStyle({ margin: Number(e.target.value) })}>
                      {[2, 3, 4, 5, 6, 8].map((m) => <option key={m} value={m}>{m === 4 ? "Standard" : m < 4 ? `Slim (${m})` : `Wide (${m})`}</option>)}
                    </Select>
                  </div>
                </div>
              </details>
            </Card>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <Card className="overflow-hidden">
              <div className="flex items-center justify-center bg-[repeating-conic-gradient(#f1f1f4_0_25%,#fff_0_50%)] bg-[length:18px_18px] p-6 dark:bg-[repeating-conic-gradient(#26262b_0_25%,#1c1c20_0_50%)]">
                {"svg" in rendered ? (
                  <div className="w-full max-w-[280px] drop-shadow-[0_12px_24px_rgba(0,0,0,.12)] [&>svg]:h-auto [&>svg]:w-full" role="img" aria-label="QR code preview" dangerouslySetInnerHTML={{ __html: rendered.svg! }} />
                ) : (
                  <div className="flex aspect-square w-full max-w-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-line-2 bg-panel p-6 text-center">
                    <QrCode className="size-10 text-ink-3/60" />
                    <p className="mt-3 text-[13px] leading-relaxed text-ink-3">{rendered.error}</p>
                  </div>
                )}
              </div>
              <div className="space-y-4 p-5">
                <ScanBadge state={"svg" in rendered ? scan : "idle"} />
                {"svg" in rendered && warnings.map((w) => <p key={w} className="flex gap-2 rounded-lg bg-warn-soft px-3 py-2 text-[12px] leading-relaxed text-warn"><AlertTriangle className="mt-px size-3.5 shrink-0" />{w}</p>)}
                {"text" in rendered && draft.kind !== "wifi" && <p className="break-all rounded-lg bg-soft px-3 py-2 font-mono text-[11.5px] leading-relaxed text-ink-3" title="What the code contains">{rendered.text!.length > 160 ? `${rendered.text!.slice(0, 160)}…` : rendered.text}</p>}
                <Downloads svgFor={(px) => ("text" in rendered ? qrSvg(rendered.text!, draft.style, { idPrefix: "qr-dl", px }) : "")} name={draft.name.trim() || defaultName()} disabled={!("svg" in rendered)} />
                {editable && (
                  <div className="border-t border-line pt-4">
                    <Label>Name</Label>
                    <div className="flex gap-2">
                      <Input value={draft.name} maxLength={60} placeholder={defaultName()} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
                      <Button variant="accent" disabled={!("svg" in rendered) || s.saving || full} onClick={save}>{s.saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}{draft.id ? "Update" : "Save"}</Button>
                    </div>
                    {full && <p className="mt-2 text-[12px] text-ink-3">You&apos;ve saved the most codes ({MAX_CODES}). Delete one to save another. You can still download this one.</p>}
                  </div>
                )}
              </div>
            </Card>
          </aside>
        </div>
      )}
    </InstalledApp>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-2.5 text-[15.5px] font-semibold tracking-[-0.01em]">
      <span className="flex size-6 items-center justify-center rounded-full bg-ink text-[12px] font-bold text-on-ink">{n}</span>{title}
    </h2>
  );
}

function Fields({ kind, f, set, pages, siteBase }: { kind: QrKind; f: Record<string, string>; set: (k: string, v: string) => void; pages: { slug: string; title: string }[]; siteBase: string }) {
  const field = (k: string, label: string, o: { placeholder?: string; type?: string; max?: number; rows?: number; autoComplete?: string } = {}) => (
    <div>
      <Label htmlFor={`qr-${k}`}>{label}</Label>
      {o.rows ? <Textarea id={`qr-${k}`} rows={o.rows} maxLength={o.max} value={f[k] ?? ""} placeholder={o.placeholder} onChange={(e) => set(k, e.target.value)} />
        : <Input id={`qr-${k}`} type={o.type ?? "text"} maxLength={o.max} value={f[k] ?? ""} placeholder={o.placeholder} autoComplete={o.autoComplete ?? "off"} onChange={(e) => set(k, e.target.value)} />}
    </div>
  );
  switch (kind) {
    case "page":
      return siteBase ? (
        <div>
          <Label htmlFor="qr-page">Page</Label>
          <Select id="qr-page" value={f.page ?? ""} onChange={(e) => set("page", e.target.value)}>
            {pages.map((p) => <option key={p.slug} value={p.slug}>{p.title || "Home"}{p.slug ? ` (/${p.slug})` : ""}</option>)}
          </Select>
          <p className="mt-1.5 text-[12px] text-ink-3">Opens {siteBase.replace(/^https?:\/\//, "")}{f.page ? `/${f.page}` : ""}</p>
        </div>
      ) : <p className="rounded-xl bg-soft px-4 py-3 text-[13px] text-ink-3">Publish this website first, then you can make codes that open any of its pages. You can still make codes for any other web link.</p>;
    case "url": return field("url", "Web address", { placeholder: "example.com/menu", max: 1000, type: "url" });
    case "text": return field("text", "Text", { placeholder: "Anything you'd like people to read", max: 1000, rows: 3 });
    case "email":
      return <div className="grid gap-4 sm:grid-cols-2">{field("to", "Email address", { placeholder: "hello@yourbusiness.com", type: "email", max: 200 })}{field("subject", "Subject (optional)", { max: 200 })}<div className="sm:col-span-2">{field("body", "Message (optional)", { rows: 2, max: 800 })}</div></div>;
    case "phone": return field("phone", "Phone number", { placeholder: "+44 161 496 0000", type: "tel", max: 40 });
    case "sms":
      return <div className="grid gap-4">{field("phone", "Phone number", { placeholder: "+44 7700 900123", type: "tel", max: 40 })}{field("message", "Message (optional)", { rows: 2, max: 600 })}</div>;
    case "wifi":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          {field("ssid", "Network name", { max: 32, placeholder: "Cafe Guest" })}
          <div>
            <Label htmlFor="qr-security">Security</Label>
            <Select id="qr-security" value={f.security ?? "WPA"} onChange={(e) => set("security", e.target.value)}>
              <option value="WPA">WPA / WPA2 / WPA3 (most networks)</option><option value="WEP">WEP (older routers)</option><option value="nopass">No password</option>
            </Select>
          </div>
          {(f.security ?? "WPA") !== "nopass" && field("password", "Password", { max: 63, autoComplete: "new-password" })}
          <label className="flex items-center gap-2 self-end pb-2 text-[13px] text-ink-2">
            <input type="checkbox" checked={f.hidden === "yes"} onChange={(e) => set("hidden", e.target.checked ? "yes" : "")} className="size-4 accent-[var(--color-accent)]" />The network is hidden
          </label>
          <p className="text-[12px] leading-relaxed text-ink-3 sm:col-span-2">Anyone who scans this joins your Wi-Fi, so only put it where you&apos;d share the password.</p>
        </div>
      );
    case "vcard":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          {field("first", "First name", { max: 60 })}{field("last", "Last name", { max: 60 })}
          {field("org", "Business", { max: 100 })}{field("title", "Job title", { max: 100 })}
          {field("phone", "Phone", { type: "tel", max: 40 })}{field("email", "Email", { type: "email", max: 200 })}
          {field("website", "Website", { max: 300, placeholder: siteBase.replace(/^https?:\/\//, "") || "example.com" })}{field("address", "Address", { max: 300 })}
        </div>
      );
  }
}

function ColorSwatch({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="relative inline-flex size-10 shrink-0 cursor-pointer overflow-hidden rounded-[10px] ring-1 ring-inset ring-line-2" style={{ background: value }} title={label}>
      <input type="color" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
    </label>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => { requestAnimationFrame(() => setText(value)); }, [value]);
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex items-center gap-2">
        <ColorSwatch label={label} value={value} onChange={onChange} />
        <Input aria-label={`${label} code`} value={text} maxLength={7} className="font-mono uppercase"
          onChange={(e) => { const v = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`; setText(v); if (/^#[0-9a-f]{6}$/i.test(v)) onChange(v.toLowerCase()); }} />
      </div>
    </div>
  );
}

const SAMPLE = "https://caspa.studio";
function ShapePicker({ label, options, value, onChange, preview }: { label: string; options: { id: string; label: string }[]; value: string; onChange: (v: never) => void; preview: (id: string) => QrStyle }) {
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-medium text-ink-2">{label}</p>
      <div role="radiogroup" aria-label={label} className="grid grid-cols-4 gap-2">
        {options.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={value === o.id} title={o.label} onClick={() => onChange(o.id as never)}
            className={cn("group flex flex-col items-center gap-1 rounded-xl border p-1.5 text-[11px] font-medium transition", value === o.id ? "border-accent bg-accent-soft text-accent-ink ring-1 ring-accent" : "border-line text-ink-3 hover:border-line-2 hover:text-ink")}>
            <span aria-hidden className="block aspect-square w-full overflow-hidden rounded-md [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: crop(qrSvg(SAMPLE, { ...preview(o.id), margin: 2 }, { idPrefix: `shape-${label}-${o.id}` })) }} />
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
/** Zooms a sample code into its top-left corner, so the shape choices are easy to see. */
const crop = (svg: string) => svg.replace(/viewBox="[^"]*"/, 'viewBox="1 1 13 13"');

function LogoField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const pick = async (file: File | undefined) => {
    setError("");
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml|gif)$/.test(file.type)) return setError("Choose a PNG, JPG, WebP, GIF or SVG image.");
    if (file.size > 5_000_000) return setError("That image is over 5 MB. Choose a smaller one.");
    try { onChange(await shrinkLogo(file)); } catch { setError("Couldn't read that image. Try another one."); }
  };
  return (
    <div>
      <Label>Logo in the middle</Label>
      <div className="flex items-center gap-2">
        {value ? (
          <>
            <span className="flex size-10 items-center justify-center overflow-hidden rounded-[10px] bg-white ring-1 ring-inset ring-line-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- a data URL the user just picked */}
              <img src={value} alt="" className="max-h-8 max-w-8" />
            </span>
            <Button variant="secondary" size="sm" type="button" onClick={() => input.current?.click()}>Change</Button>
            <Button variant="ghost" size="sm" type="button" onClick={() => onChange("")}>Remove</Button>
          </>
        ) : <Button variant="secondary" type="button" onClick={() => input.current?.click()}><ImagePlus className="size-4" />Add a logo</Button>}
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      {error && <p role="alert" className="mt-1.5 text-[12px] text-bad">{error}</p>}
    </div>
  );
}

/** Resizes a logo small enough to save with the code (it's tiny on the code anyway). */
async function shrinkLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    for (const [px, type, q] of [[192, "image/webp", 0.9], [160, "image/webp", 0.8], [128, "image/png", 1], [96, "image/webp", 0.7]] as const) {
      const k = Math.min(1, px / Math.max(img.naturalWidth || px, img.naturalHeight || px));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round((img.naturalWidth || px) * k)); c.height = Math.max(1, Math.round((img.naturalHeight || px) * k));
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      const data = c.toDataURL(type, q);
      if (data.length <= MAX_LOGO && /^data:image\/(png|webp|jpeg);/.test(data)) return data;
    }
    throw new Error("too big");
  } finally { URL.revokeObjectURL(url); }
}

const loadImage = (src: string) => new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = src; });

/** Draws an SVG onto a canvas at a given width, over white when the background is see-through and `onWhite` is set. */
async function toCanvas(svg: string, width: number, onWhite: boolean) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = await loadImage(url);
    const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
    const ratio = vb ? Number(vb[2]) / Number(vb[1]) : 1;
    const c = document.createElement("canvas");
    c.width = width; c.height = Math.round(width * ratio);
    const ctx = c.getContext("2d")!;
    if (onWhite) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); }
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

type ScanState = "idle" | "checking" | "ok" | "fail";
/** Reads the finished design back the way a phone camera would, so people know it works before they print it. */
function useScanCheck(svg: string, expected: string): ScanState {
  const [state, setState] = useState<{ key: string; result: ScanState }>({ key: "", result: "idle" });
  const key = svg ? `${expected}|${svg.length}|${svg.slice(-400)}` : "";
  useEffect(() => {
    if (!svg) return;
    let stop = false;
    const t = setTimeout(async () => {
      try {
        const [{ default: jsQR }, c] = await Promise.all([import("jsqr"), toCanvas(svg, 420, true)]);
        const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
        const hit = jsQR(d.data, d.width, d.height, { inversionAttempts: "dontInvert" });
        if (!stop) setState({ key, result: hit?.data === expected ? "ok" : "fail" });
      } catch { if (!stop) setState({ key, result: "fail" }); }
    }, 220);
    return () => { stop = true; clearTimeout(t); };
  }, [svg, expected, key]);
  if (!svg) return "idle";
  return state.key === key ? state.result : "checking";
}

function ScanBadge({ state }: { state: ScanState }) {
  if (state === "idle") return null;
  return (
    <p aria-live="polite" className={cn("flex items-start gap-2 rounded-xl px-3 py-2.5 text-[12.5px] leading-relaxed",
      state === "ok" ? "bg-good-soft text-good" : state === "fail" ? "bg-bad-soft text-bad" : "bg-soft text-ink-3")}>
      {state === "checking" ? <Loader2 className="mt-px size-4 shrink-0 animate-spin" /> : state === "ok" ? <ScanLine className="mt-px size-4 shrink-0" /> : <AlertTriangle className="mt-px size-4 shrink-0" />}
      <span>{state === "checking" ? "Test-scanning your design…" : state === "ok" ? <><strong>Scan test passed.</strong> We read it back and it opens exactly the right thing.</> : <><strong>This design didn&apos;t scan in our test.</strong> Try stronger contrast, a smaller logo, a higher error correction or the Square shapes.</>}</span>
    </p>
  );
}

const fileName = (name: string, ext: string) => `${name.replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "qr-code"}.${ext}`;
function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Downloads({ svgFor, name, disabled, compact }: { svgFor: (px?: number) => string; name: string; disabled: boolean; compact?: boolean }) {
  const [px, setPx] = useState(1024);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const png = async () => {
    setBusy(true);
    try {
      const c = await toCanvas(svgFor(), px, false);
      c.toBlob((b) => b && save(b, fileName(name, "png")), "image/png");
    } finally { setBusy(false); }
  };
  const svg = () => save(new Blob([svgFor(1024)], { type: "image/svg+xml" }), fileName(name, "svg"));
  const copy = async () => {
    try {
      const c = await toCanvas(svgFor(), 1024, false);
      const blob = await new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail()), "image/png"));
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch { alert("Your browser didn't let us copy the image. Download it instead."); }
  };
  if (compact) {
    return (
      <div className="flex gap-1.5">
        <Button size="sm" variant="secondary" disabled={disabled || busy} onClick={png}><Download className="size-3.5" />PNG</Button>
        <Button size="sm" variant="secondary" disabled={disabled} onClick={svg}>SVG</Button>
      </div>
    );
  }
  return (
    <div>
      <div className="flex gap-2">
        <Button variant="accent" className="flex-1" disabled={disabled || busy} onClick={png}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}Download PNG</Button>
        <Select aria-label="PNG size" value={px} onChange={(e) => setPx(Number(e.target.value))} className="w-[110px]">
          {[512, 1024, 2048].map((v) => <option key={v} value={v}>{v} px</option>)}
        </Select>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button variant="secondary" disabled={disabled} onClick={svg}><Download className="size-4" />SVG for print</Button>
        <Button variant="secondary" disabled={disabled} onClick={copy}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}{copied ? "Copied" : "Copy image"}</Button>
      </div>
      <p className="mt-2 text-[11.5px] leading-relaxed text-ink-3">Print it at least 2 cm (about 1 inch) wide, bigger if people will scan it from a distance.</p>
    </div>
  );
}

function SavedCard({ code, siteBase, editable, onEdit, onDelete }: { code: Code; siteBase: string; editable: boolean; onEdit: () => void; onDelete: () => void }) {
  const p = qrPayload(code.kind, code.fields, siteBase);
  let svg = "";
  if ("text" in p) { try { svg = qrSvg(p.text, code.style, { idPrefix: `saved-${code.id}` }); } catch { svg = ""; } }
  const I = KIND_ICON[code.kind];
  return (
    <Card className="flex flex-col p-4">
      <div className="flex aspect-square items-center justify-center rounded-xl bg-[repeating-conic-gradient(#f1f1f4_0_25%,#fff_0_50%)] bg-[length:16px_16px] p-5 dark:bg-[repeating-conic-gradient(#26262b_0_25%,#1c1c20_0_50%)]">
        {svg ? <div className="w-full max-w-[200px] [&>svg]:h-auto [&>svg]:w-full" role="img" aria-label={`QR code: ${code.name}`} dangerouslySetInnerHTML={{ __html: svg }} />
          : <p className="text-center text-[12.5px] text-ink-3">{"error" in p ? p.error : "Couldn't draw this code."}</p>}
      </div>
      <div className="mt-3 flex items-start gap-2">
        <I className="mt-0.5 size-4 shrink-0 text-ink-3" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">{code.name}</p>
          <p className="truncate text-[12px] text-ink-3">{QR_KINDS[code.kind]} · {fmtDate(code.created)}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <Downloads compact svgFor={(px) => ("text" in p ? qrSvg(p.text, code.style, { idPrefix: "qr-dl", px }) : "")} name={code.name} disabled={!svg} />
        <div className="flex">
          <button onClick={onEdit} aria-label={`Edit ${code.name}`} title="Edit" className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-ink"><Pencil className="size-4" /></button>
          {editable && <button onClick={onDelete} aria-label={`Delete ${code.name}`} title="Delete" className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-bad"><Trash2 className="size-4" /></button>}
        </div>
      </div>
    </Card>
  );
}

/** Brand colours are often light; darken them until a code in that colour reads well on white. */
function darken(hex: string) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return "#111111";
  let [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const lum = () => [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (let i = 0; i < 20 && 1.05 / (lum() + 0.05) < 7; i++) [r, g, b] = [r, g, b].map((v) => Math.round(v * 0.85));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
