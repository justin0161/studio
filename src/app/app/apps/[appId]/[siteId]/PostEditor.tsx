"use client";

// The Blog's writing screen. It works like a word processor: a big title, a cover photo and a
// page to type on, with a few clear buttons for headings, lists, quotes, links and photos.
// Drafts save themselves; publishing is one button. Everything is cleaned again on the server.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import {
  ArrowLeft, Bold, Check, ChevronDown, CloudCheck, ExternalLink, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Loader2,
  Minus, Pilcrow, Quote, Redo2, Sparkles, Underline as UnderlineIcon, Undo2, Unlink, Wand2,
} from "lucide-react";
import { Badge, Button, Card, Input, Label, Textarea } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { cn, slugify } from "@/lib/utils";
import type { Item } from "@/lib/apps/collections";
import { readingMinutes, richExcerpt, richFromText, richText, richToMarkdown, safeHref, type RichDoc } from "@/lib/apps/rich";
import { saveItem } from "@/app/actions/collections";
import { ImagesInput, type ItemsCtx } from "./ItemsManager";

type Form = {
  title: string; images: string[]; imageAlt: string; summary: string; category: string; tags: string[]; author: string; date: string; seoTitle: string; seoDescription: string;
};
type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";

const s = (v: unknown) => (typeof v === "string" ? v : "");
function toForm(item: Item | null, author: string): Form {
  const d = item?.data ?? {};
  return {
    title: s(d.title), images: Array.isArray(d.images) ? (d.images as string[]) : [], imageAlt: s(d.imageAlt), summary: s(d.summary), category: s(d.category),
    tags: Array.isArray(d.tags) ? (d.tags as string[]) : [], author: item ? s(d.author) : author, date: s(d.date), seoTitle: s(d.seoTitle), seoDescription: s(d.seoDescription),
  };
}

async function uploadImage(file: File, ctx: ItemsCtx): Promise<string> {
  if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)) throw new Error("Use PNG, JPG, WebP, GIF or AVIF images.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Each photo must be 5 MB or smaller.");
  const supabase = createClient();
  const path = `${ctx.workspaceId}/${ctx.siteId}/${crypto.randomUUID()}.${file.type.split("/")[1].replace("jpeg", "jpg")}`;
  const { error } = await supabase.storage.from("site-assets").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw new Error("Couldn't upload the photo. Please try again.");
  return supabase.storage.from("site-assets").getPublicUrl(path).data.publicUrl;
}

export function PostEditor({ ctx, item: initial, categories, defaultAuthor, ai, onClose, onSaved }: {
  ctx: ItemsCtx; item: Item | null; categories: string[]; defaultAuthor: string; ai: boolean; onClose: () => void; onSaved: (i: Item) => void;
}) {
  const [item, setItem] = useState<Item | null>(initial);
  const [form, setForm] = useState<Form>(() => toForm(initial, defaultAuthor));
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(false);
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [, setTick] = useState(0);
  const version = useRef(0);
  const saving = useRef(false);
  const latest = useRef({ form, slug, slugTouched, item });
  useEffect(() => { latest.current = { form, slug, slugTouched, item }; });
  const status = item?.status ?? "draft";
  const live = status === "published";

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, code: false, codeBlock: false, strike: false, link: { openOnClick: false, autolink: true, defaultProtocol: "https" } }),
      Image.configure({ inline: false }),
      Placeholder.configure({ placeholder: "Start writing your post…" }),
    ],
    content: initial?.data.body && typeof initial.data.body === "object" ? (initial.data.body as RichDoc) : "",
    editorProps: { attributes: { class: "post-body min-h-[420px] outline-none", "aria-label": "Post" } },
    onUpdate: () => { version.current++; setState("dirty"); setTick((t) => t + 1); },
  });

  const change = (p: Partial<Form>) => { setForm((f) => ({ ...f, ...p })); version.current++; setState("dirty"); };

  const persist = useCallback(async (next: "draft" | "published" | "hidden", explicit: boolean) => {
    if (!editor || saving.current) return false;
    const { form: f, slug: sl, slugTouched: touched, item: it } = latest.current;
    if (!f.title.trim()) {
      if (explicit) { setError("Give your post a title first."); setState("error"); }
      return false;
    }
    saving.current = true;
    const at = version.current;
    setState("saving"); setError("");
    const r = await saveItem(ctx.siteId, { id: it?.id, kind: "post", status: next, featured: it?.featured ?? false, data: { ...f, body: JSON.parse(JSON.stringify(editor.getJSON())) as unknown }, slug: touched ? sl : undefined });
    saving.current = false;
    if (!r.ok) { setError(r.error); setState("error"); return false; }
    setItem(r.item); setSlug(r.item.slug); setSlugTouched(false); onSaved(r.item);
    if (typeof r.item.data.date === "string" && !latest.current.form.date) setForm((x) => ({ ...x, date: r.item.data.date as string }));
    setState(version.current === at ? "saved" : "dirty");
    return true;
  }, [editor, ctx.siteId, onSaved]);

  // Drafts save themselves a moment after you stop typing. Live posts wait for "Update".
  useEffect(() => {
    if (state !== "dirty" || live || !ctx.editable) return;
    const timer = setTimeout(() => { void persist(status === "hidden" ? "hidden" : "draft", false); }, 1800);
    return () => clearTimeout(timer);
  });

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (state === "dirty" || state === "saving") e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [state]);

  const publish = async () => { if (await persist("published", true)) setFlash(live ? "Changes are live." : "Published! Your post is on your website."); };
  const unpublish = async () => { if (confirm("Take this post off your website? It stays here as a draft.") && await persist("draft", true)) setFlash("Moved back to drafts."); };
  const leave = () => { if ((state === "dirty" || state === "error") && live && !confirm("You have changes that aren't live yet. Leave without updating?")) return; onClose(); };

  const words = editor ? richText(editor.getJSON()).split(/\s+/).filter(Boolean).length : 0;
  const url = item && live && ctx.published ? `${ctx.liveBase}/blog/${item.slug}` : "";
  const googleTitle = form.seoTitle || form.title || "Your post title";
  const googleDesc = form.seoDescription || form.summary || (editor ? richExcerpt(editor.getJSON(), 160) : "") || "A short description of your post appears here.";
  const hasTitle = form.title.trim().length > 0;

  return (
    <div className="animate-fade-up">
      {/* Top bar: back, save state and the main buttons. */}
      <div className="sticky top-0 z-20 -mx-4 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <button onClick={leave} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-3.5" />All posts</button>
        <div className="flex items-center gap-2.5">
          <SaveLabel state={state} live={live} hasTitle={hasTitle} />
          {url && <a href={url} target="_blank" rel="noreferrer" className="hidden h-9 items-center gap-1.5 rounded-[10px] px-3 text-[13px] font-medium text-ink-2 hover:bg-soft hover:text-ink sm:inline-flex"><ExternalLink className="size-4" />View post</a>}
          {ctx.editable && (live
            ? <Button size="sm" onClick={publish} disabled={state === "saving" || state === "saved" || state === "idle"}>{state === "saving" ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}Update</Button>
            : <Button size="sm" onClick={publish} disabled={state === "saving"}>{state === "saving" ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}Publish</Button>)}
        </div>
      </div>

      {flash && (
        <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-good/10 px-4 py-3 text-[13.5px] font-medium text-good">
          <span>{flash}{!ctx.published && live ? " It appears once your website is published." : ""}</span>
          {url && <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">See it on your website<ExternalLink className="size-3.5" /></a>}
        </div>
      )}
      {error && <p role="alert" className="mb-5 rounded-xl bg-bad/10 px-4 py-3 text-[13.5px] font-medium text-bad">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <fieldset disabled={!ctx.editable} className="min-w-0">
          <Card className="overflow-hidden">
            <div className="px-5 pt-6 sm:px-10 sm:pt-10">
              <CoverPhoto value={form.images} onChange={(images) => change({ images })} ctx={ctx} />
              <textarea value={form.title} onChange={(e) => change({ title: e.target.value.replace(/\n/g, " ").slice(0, 140) })} rows={1} placeholder="Add a title"
                aria-label="Title" className="mt-6 w-full resize-none overflow-hidden bg-transparent text-[2rem] font-semibold leading-tight tracking-[-0.03em] outline-none [field-sizing:content] placeholder:text-ink-3/60 sm:text-[2.4rem]" />
              <textarea value={form.summary} onChange={(e) => change({ summary: e.target.value.replace(/\n/g, " ").slice(0, 300) })} rows={1} placeholder="Add a short summary (optional)"
                aria-label="Short summary" className="mt-2 w-full resize-none bg-transparent text-[17px] leading-relaxed text-ink-2 outline-none [field-sizing:content] placeholder:text-ink-3/60" />
            </div>
            {editor && <Toolbar editor={editor} ctx={ctx} />}
            <div className="px-5 pb-10 pt-6 sm:px-10">
              <EditorContent editor={editor} />
              {!editor && <div className="flex min-h-[420px] items-center justify-center text-ink-3"><Loader2 className="size-5 animate-spin" /></div>}
            </div>
            <div className="flex items-center justify-between border-t border-line px-5 py-2.5 text-[12px] text-ink-3 sm:px-10">
              <span>{words.toLocaleString()} {words === 1 ? "word" : "words"} · {editor ? readingMinutes(editor.getJSON()) : 1} min read</span>
              <span className="hidden sm:inline">Tip: paste from Word or Google Docs and the formatting comes too.</span>
            </div>
          </Card>
        </fieldset>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card className="space-y-3 p-5">
            <div className="flex items-center justify-between"><span className="text-[13px] font-medium text-ink-2">Status</span>
              <Badge tone={live ? "good" : "neutral"}>{live ? "Live" : status === "hidden" ? "Hidden" : item ? "Draft" : "New"}</Badge></div>
            {live && ctx.editable && <button onClick={unpublish} className="text-[12.5px] font-medium text-ink-3 underline-offset-2 hover:text-ink hover:underline">Unpublish (back to drafts)</button>}
            {!live && <p className="text-[12.5px] leading-relaxed text-ink-3">Only you can see drafts. Press <strong className="text-ink-2">Publish</strong> when you&apos;re ready.</p>}
            {!ctx.published && <p className="text-[12px] leading-relaxed text-ink-3">Your website isn&apos;t published yet. Live posts appear once it is.</p>}
          </Card>

          {ai && ctx.editable && <AiHelp editor={editor} form={form} siteId={ctx.siteId} onApply={(p) => change(p)} />}

          <Panel title="Post details" open>
            <div><Label htmlFor="p-cat">Category</Label>
              <Input id="p-cat" list="p-cats" maxLength={40} value={form.category} placeholder="e.g. News, Tips, Recipes" onChange={(e) => change({ category: e.target.value })} />
              <datalist id="p-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist></div>
            <div><Label htmlFor="p-tags">Tags <span className="font-normal text-ink-3">(optional)</span></Label>
              <Input id="p-tags" value={form.tags.join(", ")} placeholder="Separate with commas" onChange={(e) => change({ tags: e.target.value.split(",").map((x) => x.trimStart()).slice(0, 10) })}
                onBlur={() => change({ tags: [...new Set(form.tags.map((x) => x.trim()).filter(Boolean))] })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label htmlFor="p-author">Author</Label><Input id="p-author" maxLength={80} value={form.author} onChange={(e) => change({ author: e.target.value })} /></div>
              <div><Label htmlFor="p-date">Date</Label><Input id="p-date" type="date" value={form.date} onChange={(e) => change({ date: e.target.value })} /></div>
            </div>
            {!form.date && <p className="-mt-1 text-[12px] text-ink-3">Set automatically when you publish.</p>}
            {form.images.length > 0 && <div><Label htmlFor="p-alt">Describe the cover photo</Label><Input id="p-alt" maxLength={200} value={form.imageAlt} placeholder="For people using screen readers, and for Google" onChange={(e) => change({ imageAlt: e.target.value })} /></div>}
          </Panel>

          <Panel title="How it looks in Google">
            <div className="rounded-xl border border-line bg-panel p-3.5">
              <p className="truncate text-[12px] text-ink-3">{ctx.liveBase.replace(/^https?:\/\//, "")} › blog › {slug || slugify(form.title, 60) || "your-post"}</p>
              <p className="mt-0.5 line-clamp-2 text-[16px] leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">{googleTitle}</p>
              <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-ink-2">{googleDesc}</p>
            </div>
            <div><Label htmlFor="p-seot">Title in Google <span className="font-normal text-ink-3">(optional)</span></Label>
              <Input id="p-seot" maxLength={70} value={form.seoTitle} placeholder={form.title} onChange={(e) => change({ seoTitle: e.target.value })} />
              <Count n={form.seoTitle.length} max={60} /></div>
            <div><Label htmlFor="p-seod">Description in Google <span className="font-normal text-ink-3">(optional)</span></Label>
              <Textarea id="p-seod" rows={3} maxLength={170} value={form.seoDescription} placeholder="Leave empty to use your summary" onChange={(e) => change({ seoDescription: e.target.value })} />
              <Count n={form.seoDescription.length} max={155} /></div>
            <div><Label htmlFor="p-slug">Web address</Label>
              <div className="flex items-center rounded-[10px] border border-line bg-panel pl-3 text-[13px] text-ink-3 focus-within:border-accent">/blog/
                <input id="p-slug" value={slug} maxLength={80} placeholder={slugify(form.title, 60) || "your-post"} onChange={(e) => { setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-")); setSlugTouched(true); version.current++; setState("dirty"); }}
                  className="h-10 min-w-0 flex-1 bg-transparent pr-3 text-ink outline-none" /></div>
              {live && slugTouched && <p className="mt-1 text-[12px] text-warn">Changing the address of a live post breaks links people have already shared.</p>}</div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function SaveLabel({ state, live, hasTitle }: { state: SaveState; live: boolean; hasTitle: boolean }) {
  const cls = "hidden items-center gap-1.5 text-[12.5px] sm:inline-flex";
  if (state === "saving") return <span className={cn(cls, "text-ink-3")}><Loader2 className="size-3.5 animate-spin" />Saving…</span>;
  if (state === "saved") return <span className={cn(cls, "text-ink-3")}><CloudCheck className="size-3.5" />{live ? "Live and up to date" : "Draft saved"}</span>;
  if (state === "dirty") return <span className={cn(cls, live ? "text-warn" : "text-ink-3")}>{live ? "Changes not live yet" : hasTitle ? "Saving soon…" : "Add a title to save"}</span>;
  return null;
}

function Count({ n, max }: { n: number; max: number }) {
  if (!n) return null;
  return <p className={cn("mt-1 text-right text-[11.5px] tabular-nums", n > max ? "text-warn" : "text-ink-3")}>{n} / {max}{n > max ? " · may be shortened in Google" : ""}</p>;
}

function Panel({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group rounded-2xl bg-panel shadow-card">
      <summary className="flex cursor-pointer select-none list-none items-center justify-between px-5 py-4 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
        {title}<ChevronDown className="size-4 text-ink-3 transition group-open:rotate-180" />
      </summary>
      <div className="space-y-4 px-5 pb-5">{children}</div>
    </details>
  );
}

function CoverPhoto({ value, onChange, ctx }: { value: string[]; onChange: (v: string[]) => void; ctx: ItemsCtx }) {
  if (value[0]) {
    return (
      <div className="group relative overflow-hidden rounded-2xl border border-line">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value[0]} alt="" className="aspect-[16/8] w-full object-cover" />
        <button type="button" onClick={() => onChange([])} className="absolute right-3 top-3 rounded-lg bg-black/70 px-2.5 py-1.5 text-[12px] font-semibold text-white opacity-90 hover:opacity-100">Remove cover</button>
      </div>
    );
  }
  return (
    <details className="text-[13px]">
      <summary className="inline-flex cursor-pointer select-none list-none items-center gap-1.5 rounded-lg px-2 py-1.5 font-medium text-ink-3 hover:bg-soft hover:text-ink [&::-webkit-details-marker]:hidden"><ImagePlus className="size-4" />Add a cover photo</summary>
      <div className="mt-2 max-w-xs"><ImagesInput value={value} onChange={onChange} max={1} ctx={ctx} /></div>
    </details>
  );
}

/* ---------------------------------------------------------------- toolbar */

function B({ on, label, onClick, children, disabled }: { on?: boolean; label: string; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={onClick} disabled={disabled} title={label} aria-label={label} aria-pressed={on}
      className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-2 transition hover:bg-soft hover:text-ink disabled:opacity-30", on && "bg-ink text-on-ink hover:bg-ink hover:text-on-ink")}>{children}</button>
  );
}

function Toolbar({ editor, ctx }: { editor: Editor; ctx: ItemsCtx }) {
  const st = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), link: e.isActive("link"),
      h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }), bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"), image: e.isActive("image"), alt: e.isActive("image") ? String(e.getAttributes("image").alt ?? "") : "",
      href: String(e.getAttributes("link").href ?? ""), undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  const [linking, setLinking] = useState(false);
  const [href, setHref] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const run = (fn: (c: ReturnType<Editor["chain"]>) => ReturnType<Editor["chain"]>) => fn(editor.chain().focus()).run();

  const openLink = () => { setHref(st.href); setLinking(true); setErr(""); };
  const applyLink = () => {
    const h = safeHref(href);
    if (!href.trim()) { run((c) => c.extendMarkRange("link").unsetLink()); setLinking(false); return; }
    if (!h) return setErr("Use a web address like example.com, an email address with mailto:, or a page like /contact.");
    if (editor.state.selection.empty && !st.link) run((c) => c.insertContent({ type: "text", text: href.trim(), marks: [{ type: "link", attrs: { href: h } }] }));
    else run((c) => c.extendMarkRange("link").setLink({ href: h }));
    setLinking(false); setErr("");
  };
  const addImage = async (f: File) => {
    setBusy(true); setErr("");
    try { const src = await uploadImage(f, ctx); run((c) => c.setImage({ src, alt: "" })); }
    catch (e) { setErr(e instanceof Error ? e.message : "Couldn't add the photo."); }
    setBusy(false);
  };

  const sep = <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-line" />;

  return (
    <div className="sticky top-[57px] z-10 border-y border-line bg-panel/95 backdrop-blur">
      <div role="toolbar" aria-label="Formatting" className="flex items-center gap-0.5 overflow-x-auto px-3 py-1.5 sm:px-8">
        <B label="Normal text" on={!st.h2 && !st.h3} onClick={() => run((c) => c.setParagraph())}><Pilcrow className="size-4" /></B>
        <B label="Heading" on={st.h2} onClick={() => run((c) => c.toggleHeading({ level: 2 }))}><Heading2 className="size-[18px]" /></B>
        <B label="Smaller heading" on={st.h3} onClick={() => run((c) => c.toggleHeading({ level: 3 }))}><Heading3 className="size-[18px]" /></B>
        {sep}
        <B label="Bold" on={st.bold} onClick={() => run((c) => c.toggleBold())}><Bold className="size-4" /></B>
        <B label="Italic" on={st.italic} onClick={() => run((c) => c.toggleItalic())}><Italic className="size-4" /></B>
        <B label="Underline" on={st.underline} onClick={() => run((c) => c.toggleUnderline())}><UnderlineIcon className="size-4" /></B>
        <B label={st.link ? "Edit link" : "Add a link"} on={st.link || linking} onClick={openLink}><Link2 className="size-4" /></B>
        {sep}
        <B label="Bullet list" on={st.bullet} onClick={() => run((c) => c.toggleBulletList())}><List className="size-4" /></B>
        <B label="Numbered list" on={st.ordered} onClick={() => run((c) => c.toggleOrderedList())}><ListOrdered className="size-4" /></B>
        <B label="Quote" on={st.quote} onClick={() => run((c) => c.toggleBlockquote())}><Quote className="size-4" /></B>
        <B label="Divider line" onClick={() => run((c) => c.setHorizontalRule())}><Minus className="size-4" /></B>
        <B label="Add a photo" onClick={() => file.current?.click()} disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}</B>
        <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" className="sr-only" tabIndex={-1} aria-hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void addImage(f); e.target.value = ""; }} />
        <span className="flex-1" />
        <B label="Undo" onClick={() => run((c) => c.undo())} disabled={!st.undo}><Undo2 className="size-4" /></B>
        <B label="Redo" onClick={() => run((c) => c.redo())} disabled={!st.redo}><Redo2 className="size-4" /></B>
      </div>
      {linking && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-3 py-2 sm:px-8">
          <Input autoFocus value={href} placeholder="example.com/page or /contact" onChange={(e) => setHref(e.target.value)} className="h-9 max-w-sm flex-1"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyLink(); } if (e.key === "Escape") setLinking(false); }} aria-label="Link address" />
          <Button size="sm" type="button" onClick={applyLink}>Apply</Button>
          {st.link && <Button size="sm" type="button" variant="secondary" onClick={() => { run((c) => c.extendMarkRange("link").unsetLink()); setLinking(false); }}><Unlink className="size-4" />Remove link</Button>}
          <button type="button" onClick={() => setLinking(false)} className="text-[12.5px] text-ink-3 hover:text-ink">Cancel</button>
        </div>
      )}
      {st.image && !linking && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-3 py-2 sm:px-8">
          <Label htmlFor="img-alt" className="mb-0 text-[12.5px]">Describe this photo</Label>
          <Input id="img-alt" value={st.alt} maxLength={200} placeholder="Shown under the photo and read out by screen readers" className="h-9 max-w-md flex-1"
            onChange={(e) => editor.chain().updateAttributes("image", { alt: e.target.value }).run()} />
        </div>
      )}
      {err && <p className="border-t border-line px-3 py-2 text-[12.5px] text-bad sm:px-8">{err}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- AI writing help */

function AiHelp({ editor, form, siteId, onApply }: { editor: Editor | null; form: Form; siteId: string; onApply: (p: Partial<Form>) => void }) {
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState<"" | "draft" | "improve" | "seo">("");
  const [err, setErr] = useState("");
  const hasBody = !!editor && richText(editor.getJSON()).trim().length > 40;
  const ask = async (mode: "draft" | "improve" | "seo") => {
    if (!editor) return;
    if (mode === "draft" && hasBody && !confirm("Replace what you've written with a new draft?")) return;
    setBusy(mode); setErr("");
    try {
      const res = await fetch("/api/ai/blog", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ siteId, mode, title: form.title, notes, body: richToMarkdown(editor.getJSON()) }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof j.error === "string" ? j.error : "The writing help isn't available right now.");
      if ((mode === "draft" || mode === "improve") && typeof j.body === "string" && j.body.trim()) editor.chain().setContent(richFromText(j.body)).run();
      const p: Partial<Form> = {};
      if (typeof j.title === "string" && j.title && !form.title.trim()) p.title = j.title.slice(0, 140);
      if (typeof j.summary === "string" && j.summary && (mode === "seo" || !form.summary)) p.summary = j.summary.slice(0, 300);
      if (typeof j.seoTitle === "string" && j.seoTitle && mode === "seo") p.seoTitle = j.seoTitle.slice(0, 70);
      if (typeof j.seoDescription === "string" && j.seoDescription && mode === "seo") p.seoDescription = j.seoDescription.slice(0, 170);
      onApply(p);
    } catch (e) { setErr(e instanceof Error ? e.message : "Something went wrong."); }
    setBusy("");
  };
  const spin = (m: string) => (busy === m ? <Loader2 className="size-4 animate-spin" /> : null);
  return (
    <Panel title="Writing help (AI)">
      <p className="text-[12.5px] leading-relaxed text-ink-3">Uses your plan&apos;s AI allowance. Always read what it writes and check the facts before you publish.</p>
      <div><Label htmlFor="ai-notes">What should the post cover?</Label>
        <Textarea id="ai-notes" rows={3} maxLength={1000} value={notes} placeholder="e.g. Our new spring menu, three dishes to try, open from 1 March" onChange={(e) => setNotes(e.target.value)} /></div>
      <div className="grid gap-2">
        <Button type="button" variant="secondary" disabled={!!busy || (!form.title.trim() && notes.trim().length < 5)} onClick={() => ask("draft")}>{spin("draft") ?? <Sparkles className="size-4" />}Write a first draft</Button>
        <Button type="button" variant="secondary" disabled={!!busy || !hasBody} onClick={() => ask("improve")}>{spin("improve") ?? <Wand2 className="size-4" />}Improve my writing</Button>
        <Button type="button" variant="secondary" disabled={!!busy || !hasBody} onClick={() => ask("seo")}>{spin("seo") ?? <Sparkles className="size-4" />}Write the summary and Google text</Button>
      </div>
      {editor && busy === "" && hasBody && <p className="text-[12px] text-ink-3">Changed your mind? Press Undo in the toolbar.</p>}
      {err && <p role="alert" className="text-[12.5px] text-bad">{err}</p>}
    </Panel>
  );
}
