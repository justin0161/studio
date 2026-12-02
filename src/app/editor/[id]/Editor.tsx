"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUp, Check, Copy, Eye, FileText, GripVertical, History, Layers, Loader2, Monitor, Palette,
  Plus, Redo2, Rocket, Send, Smartphone, Sparkles, Tablet, Trash2, Undo2, X, ExternalLink, CloudOff,
} from "lucide-react";
import { SectionView, SiteShell, type RenderCtx } from "@/components/site/SiteRenderer";
import { SECTION_LIBRARY, createSection } from "@/lib/site/sections";
import { FONT_KEYS, SECTION_TYPES, newId, type Page, type Section, type SectionType, type SiteDoc } from "@/lib/site/schema";
import { FONTS } from "@/lib/site/theme";
import { DEMO_EDIT_EXAMPLES } from "@/lib/site/demo-editor";
import { listVersions, publishSite, restoreVersion, saveDraft, unpublishSite } from "@/app/actions/sites";
import { cn, slugify, timeAgo } from "@/lib/utils";
import { FieldEditor, type FieldCtx } from "./fields";

type Props = {
  site: { id: string; name: string; slug: string; status: string; workspaceId: string };
  initialDoc: SiteDoc;
  canEdit: boolean;
  live: boolean;
  isNew: boolean;
  showBranding: boolean;
};

type Device = "desktop" | "tablet" | "mobile";
const DEVICE_WIDTH: Record<Device, string> = { desktop: "100%", tablet: "820px", mobile: "390px" };
type ChatMsg = { role: "user" | "ai"; text: string; changes?: string[]; error?: boolean };

function useHistoryState(initial: SiteDoc) {
  const [state, setState] = useState({ past: [] as SiteDoc[], present: initial, future: [] as SiteDoc[] });
  const lastKey = useRef<{ key: string; at: number } | null>(null);
  const commit = useCallback((next: SiteDoc | ((d: SiteDoc) => SiteDoc), coalesceKey?: string) => {
    setState((s) => {
      const doc = typeof next === "function" ? next(structuredClone(s.present)) : next;
      const now = Date.now();
      const coalesce = coalesceKey && lastKey.current?.key === coalesceKey && now - lastKey.current.at < 800;
      lastKey.current = coalesceKey ? { key: coalesceKey, at: now } : null;
      if (coalesce) return { ...s, present: doc, future: [] };
      return { past: [...s.past.slice(-79), s.present], present: doc, future: [] };
    });
  }, []);
  const undo = useCallback(() => setState((s) => (s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s)), []);
  const redo = useCallback(() => setState((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s)), []);
  return { doc: state.present, commit, undo, redo, canUndo: state.past.length > 0, canRedo: state.future.length > 0 };
}

export function Editor({ site, initialDoc, canEdit, live, isNew, showBranding }: Props) {
  const { doc, commit, undo, redo, canUndo, canRedo } = useHistoryState(initialDoc);
  const [pageId, setPageId] = useState(initialDoc.pages[0].id);
  const [selected, setSelected] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [leftTab, setLeftTab] = useState<"sections" | "pages" | "design" | "history">("sections");
  const [rightTab, setRightTab] = useState<"edit" | "ai">(isNew ? "ai" : "edit");
  const [savedDoc, setSavedDoc] = useState(initialDoc);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState("");
  const [status, setStatus] = useState(site.status);
  const [published, setPublished] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [proposal, setProposal] = useState<{ doc: SiteDoc; changes: string[] } | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const [mobilePanel, setMobilePanel] = useState<"none" | "left" | "right">("none");

  const dirty = doc !== savedDoc && JSON.stringify(doc) !== JSON.stringify(savedDoc);
  const shown = proposal?.doc ?? doc;
  const page: Page = shown.pages.find((p) => p.id === pageId) ?? shown.pages[0];
  const section = page.sections.find((s) => s.id === selected) ?? null;
  const fieldCtx: FieldCtx = useMemo(() => ({ workspaceId: site.workspaceId, siteId: site.id, pageSlugs: doc.pages.map((p) => ({ slug: p.slug, title: p.title })) }), [site, doc.pages]);

  // ------------------------------------------------------------ mutations
  const updatePage = useCallback((fn: (p: Page) => void, key?: string) => {
    commit((d) => { const p = d.pages.find((x) => x.id === pageId); if (p) fn(p); return d; }, key);
  }, [commit, pageId]);
  const updateSection = useCallback((id: string, fn: (s: Section) => void, key?: string) => {
    updatePage((p) => { const s = p.sections.find((x) => x.id === id); if (s) fn(s); }, key);
  }, [updatePage]);
  const moveSection = (from: number, to: number) => updatePage((p) => { if (to < 0 || to >= p.sections.length) return; const [s] = p.sections.splice(from, 1); p.sections.splice(to, 0, s); });
  const removeSection = (id: string) => { updatePage((p) => { p.sections = p.sections.filter((s) => s.id !== id); }); if (selected === id) setSelected(null); };
  const duplicateSection = (id: string) => updatePage((p) => { const i = p.sections.findIndex((s) => s.id === id); if (i >= 0) p.sections.splice(i + 1, 0, { ...structuredClone(p.sections[i]), id: newId("s") }); });
  const addSection = (type: SectionType, at: number) => {
    const s = createSection(type, undefined, type === "cta" ? { tone: "primary" } : {});
    updatePage((p) => { p.sections.splice(at, 0, s); });
    setSelected(s.id); setRightTab("edit"); setAdding(null);
  };

  // ------------------------------------------------------------ save / publish
  const save = useCallback(async (label?: string, version = true) => {
    if (!canEdit) return false;
    setSaveState("saving");
    const snapshot = doc;
    const r = await saveDraft(site.id, snapshot, label, version);
    if (!r.ok) { setSaveState("error"); setSaveError(r.error); return false; }
    setSavedDoc(snapshot); setSaveState("saved"); setSaveError("");
    return true;
  }, [doc, site.id, canEdit]);

  useEffect(() => {
    if (!dirty || !canEdit) return;
    const t = setTimeout(() => { save("Autosave", false); }, 4000);
    return () => clearTimeout(t);
  }, [doc, dirty, canEdit, save]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName);
      if (mod && e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
      else if (mod && !typing && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if (mod && !typing && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
      else if (e.key === "Escape") { setSelected(null); setAdding(null); }
    };
    const onUnload = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onUnload);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("beforeunload", onUnload); };
  }, [save, undo, redo, dirty]);

  function publish() {
    start(async () => {
      setSaveState("saving");
      const r = await publishSite(site.id, doc);
      if (!r.ok) { setSaveState("error"); setSaveError(r.error); return; }
      setSavedDoc(doc); setSaveState("saved"); setStatus("published"); setPublished(r.url);
    });
  }

  // ------------------------------------------------------------ canvas
  const ctx: RenderCtx = { basePath: "", mode: "editor", siteId: null, pagePath: "/" + page.slug };
  const onCanvasClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    if (a) {
      e.preventDefault();
      const href = a.getAttribute("href") ?? "";
      if (href.startsWith("/")) { const target = doc.pages.find((p) => "/" + p.slug === href.split("#")[0] || (href === "/" && p.slug === "")); if (target) { setPageId(target.id); setSelected(null); } }
    }
    if ((e.target as HTMLElement).closest("summary")) return;
    if ((e.target as HTMLElement).closest("button[type=submit]")) e.preventDefault();
  };

  const canvas = (
    <div className="mx-auto min-h-full bg-white shadow-[0_0_0_1px_rgba(0,0,0,.06),0_12px_40px_-12px_rgba(0,0,0,.18)] transition-[width] duration-300" style={{ width: DEVICE_WIDTH[device], maxWidth: "100%" }} onClickCapture={onCanvasClick}>
      <SiteShell doc={shown} page={page} ctx={ctx} showBranding={showBranding}>
        {page.sections.map((s, i) => (
          <div key={s.id} onClick={() => { if (!proposal) { setSelected(s.id); setRightTab("edit"); } }}
            className={cn("group/sec relative", !proposal && "cursor-pointer", selected === s.id ? "outline-2 -outline-offset-2 outline-accent" : !proposal && "hover:outline-2 hover:-outline-offset-2 hover:outline-accent/40")}>
            <SectionView section={s} ctx={ctx} />
            {!proposal && canEdit && (
              <>
                <div className={cn("absolute right-3 top-3 z-20 flex items-center gap-0.5 rounded-lg bg-ink p-0.5 text-white shadow-lg", selected === s.id ? "flex" : "hidden group-hover/sec:flex")} onClick={(e) => e.stopPropagation()}>
                  <span className="px-2 text-[11px] font-medium">{SECTION_LIBRARY[s.type].label}</span>
                  <button className="rounded-md p-1.5 hover:bg-white/15 disabled:opacity-30" disabled={i === 0} onClick={() => moveSection(i, i - 1)} title="Move up"><ArrowUp className="size-3.5" /></button>
                  <button className="rounded-md p-1.5 hover:bg-white/15 disabled:opacity-30" disabled={i === page.sections.length - 1} onClick={() => moveSection(i, i + 1)} title="Move down"><ArrowDown className="size-3.5" /></button>
                  <button className="rounded-md p-1.5 hover:bg-white/15" onClick={() => duplicateSection(s.id)} title="Duplicate"><Copy className="size-3.5" /></button>
                  <button className="rounded-md p-1.5 hover:bg-white/15 hover:text-red-300" onClick={() => removeSection(s.id)} title="Delete"><Trash2 className="size-3.5" /></button>
                </div>
                <button onClick={(e) => { e.stopPropagation(); setAdding(i + 1); }} className="absolute -bottom-3.5 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[11px] font-medium text-white shadow-lg group-hover/sec:flex">
                  <Plus className="size-3" /> Add section
                </button>
              </>
            )}
          </div>
        ))}
        {page.sections.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-28 text-center text-[var(--s-muted)]">
            <p>This page is empty.</p>
            {canEdit && <button onClick={() => setAdding(0)} className="rounded-lg bg-[var(--s-primary)] px-4 py-2 text-sm font-medium text-[var(--s-on-primary)]">Add a section</button>}
          </div>
        )}
      </SiteShell>
    </div>
  );

  // ------------------------------------------------------------ panels
  const leftPanel = (
    <div className="flex h-full flex-col">
      <div className="grid grid-cols-4 gap-0.5 border-b border-line p-1.5">
        {([["sections", Layers, "Sections"], ["pages", FileText, "Pages"], ["design", Palette, "Design"], ["history", History, "History"]] as const).map(([id, Icon, label]) => (
          <button key={id} onClick={() => setLeftTab(id)} className={cn("flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px]", leftTab === id ? "bg-soft font-medium text-ink" : "text-ink-3 hover:text-ink")}>
            <Icon className="size-4" />{label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        {leftTab === "sections" && <SectionsPanel page={page} selected={selected} onSelect={(id) => { setSelected(id); setRightTab("edit"); setMobilePanel("none"); }} onMove={moveSection} onAdd={() => setAdding(page.sections.length)} canEdit={canEdit && !proposal} />}
        {leftTab === "pages" && <PagesPanel doc={doc} pageId={pageId} setPageId={(id) => { setPageId(id); setSelected(null); }} commit={commit} canEdit={canEdit && !proposal} />}
        {leftTab === "design" && <DesignPanel doc={doc} commit={commit} canEdit={canEdit && !proposal} fieldCtx={fieldCtx} />}
        {leftTab === "history" && <HistoryPanel siteId={site.id} onRestore={(d) => { commit(d); setSavedDoc(d); }} canEdit={canEdit} />}
      </div>
    </div>
  );

  const rightPanel = (
    <div className="flex h-full flex-col">
      <div className="grid grid-cols-2 gap-1 border-b border-line p-1.5">
        <button onClick={() => setRightTab("edit")} className={cn("rounded-lg py-2 text-[13px]", rightTab === "edit" ? "bg-soft font-medium" : "text-ink-3 hover:text-ink")}>Edit section</button>
        <button onClick={() => setRightTab("ai")} className={cn("flex items-center justify-center gap-1.5 rounded-lg py-2 text-[13px]", rightTab === "ai" ? "bg-accent-soft font-medium text-accent-ink" : "text-ink-3 hover:text-ink")}><Sparkles className="size-3.5" />AI assistant</button>
      </div>
      <div className={cn("flex-1 overflow-y-auto", rightTab === "ai" && "hidden")}>
        {section ? (
          <SectionInspector key={section.id} section={section} ctx={fieldCtx} disabled={!canEdit || !!proposal}
            onProps={(key, v) => updateSection(section.id, (s) => { (s.props as Record<string, unknown>)[key] = v; }, `${section.id}.${key}`)}
            onStyle={(key, v) => updateSection(section.id, (s) => { (s.style as Record<string, unknown>)[key] = v; })} />
        ) : (
          <div className="p-6 text-center text-sm text-ink-3">
            <Layers className="mx-auto mb-3 size-6" />
            Click any section on the page to edit its text, images, colours and layout.
          </div>
        )}
      </div>
      <div className={cn("flex min-h-0 flex-1 flex-col", rightTab !== "ai" && "hidden")}>
        <AiPanel live={live} canEdit={canEdit} siteId={site.id} doc={doc} pageId={pageId} pageTitle={page.title} proposal={proposal}
          onProposal={setProposal}
          onApply={async () => { if (!proposal) return; commit(proposal.doc); setProposal(null); if (!proposal.doc.pages.some((p) => p.id === pageId)) setPageId(proposal.doc.pages[0].id); }}
        />
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh flex-col bg-[#f2f2f6]">
      {/* top bar */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-panel px-2 sm:px-3">
        <Link href="/app/sites" className="rounded-lg p-2 text-ink-2 hover:bg-soft" title="Back to websites"><ArrowLeft className="size-4" /></Link>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{site.name}</p>
          <p className="hidden truncate text-[11px] text-ink-3 sm:block">
            {status === "published" ? <span className="text-good">● Live</span> : <span className="text-warn">● Draft</span>}
            {" · "}{saveState === "saving" ? "Saving…" : saveState === "error" ? <span className="text-bad">Not saved: {saveError}</span> : dirty ? "Unsaved changes" : "All changes saved"}
          </p>
        </div>
        <select value={pageId} onChange={(e) => { setPageId(e.target.value); setSelected(null); }} className="ml-2 hidden h-8 max-w-40 rounded-lg border border-line-2 bg-panel px-2 text-[13px] md:block" aria-label="Page">
          {doc.pages.map((p) => <option key={p.id} value={p.id}>{p.title}{p.slug ? "" : " (home)"}</option>)}
        </select>
        <div className="mx-auto hidden items-center gap-0.5 rounded-lg bg-soft p-0.5 md:flex">
          {([["desktop", Monitor], ["tablet", Tablet], ["mobile", Smartphone]] as const).map(([d, Icon]) => (
            <button key={d} onClick={() => setDevice(d)} className={cn("rounded-md p-1.5", device === d ? "bg-panel text-ink shadow-sm" : "text-ink-3 hover:text-ink")} title={d} aria-label={`${d} preview`}><Icon className="size-4" /></button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1">
          <button onClick={undo} disabled={!canUndo || !!proposal} className="rounded-lg p-2 text-ink-2 hover:bg-soft disabled:opacity-30" title="Undo (Ctrl+Z)"><Undo2 className="size-4" /></button>
          <button onClick={redo} disabled={!canRedo || !!proposal} className="rounded-lg p-2 text-ink-2 hover:bg-soft disabled:opacity-30" title="Redo (Ctrl+Shift+Z)"><Redo2 className="size-4" /></button>
          <button onClick={() => save()} disabled={!canEdit || saveState === "saving" || !!proposal} className="hidden h-8 items-center rounded-lg border border-line-2 px-3 text-[13px] font-medium hover:bg-soft disabled:opacity-50 sm:inline-flex">Save</button>
          <a href={`/preview/${site.id}${page.slug ? "/" + page.slug : ""}`} target="_blank" rel="noopener" onClick={async (e) => { if (dirty) { e.preventDefault(); const w = window.open("about:blank", "_blank"); if (await save("Saved for preview")) { if (w) w.location.href = `/preview/${site.id}${page.slug ? "/" + page.slug : ""}`; } else w?.close(); } }}
            className="hidden h-8 items-center gap-1.5 rounded-lg border border-line-2 px-3 text-[13px] font-medium hover:bg-soft sm:inline-flex"><Eye className="size-3.5" />Preview</a>
          <button onClick={publish} disabled={!canEdit || pending || !!proposal} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-[13px] font-medium text-white hover:bg-accent-ink disabled:opacity-50">
            {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Rocket className="size-3.5" />}{status === "published" ? "Update" : "Publish"}
          </button>
        </div>
      </header>

      {!canEdit && <div className="bg-warn-soft px-4 py-1.5 text-center text-xs text-warn">You have view-only access to this workspace.</div>}

      <div className="relative flex min-h-0 flex-1">
        <aside className="hidden w-64 shrink-0 border-r border-line bg-panel lg:block">{leftPanel}</aside>
        <main className="relative min-w-0 flex-1 overflow-y-auto p-3 sm:p-6" onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
          {proposal && (
            <div className="sticky top-0 z-40 mx-auto mb-3 flex max-w-3xl flex-wrap items-center gap-3 rounded-xl border border-accent/20 bg-accent-soft px-4 py-2.5 text-sm text-accent-ink shadow-lg">
              <Sparkles className="size-4" />
              <span className="flex-1 font-medium">Previewing AI changes. Nothing has been applied yet.</span>
              <button onClick={() => setProposal(null)} className="rounded-lg border border-accent/20 bg-white px-3 py-1 text-[13px] font-medium hover:bg-soft">Discard</button>
              <button onClick={() => { commit(proposal.doc); setProposal(null); }} className="rounded-lg bg-accent px-3 py-1 text-[13px] font-medium text-white hover:bg-accent-ink">Apply changes</button>
            </div>
          )}
          {canvas}
        </main>
        <aside className="hidden w-80 shrink-0 border-l border-line bg-panel lg:block">{rightPanel}</aside>

        {/* mobile panels */}
        <div className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 gap-1 rounded-full bg-ink p-1 shadow-xl lg:hidden">
          <button onClick={() => setMobilePanel(mobilePanel === "left" ? "none" : "left")} className="rounded-full px-3 py-1.5 text-xs font-medium text-white">Pages & design</button>
          <button onClick={() => setMobilePanel(mobilePanel === "right" ? "none" : "right")} className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white">Edit & AI</button>
        </div>
        {mobilePanel !== "none" && (
          <div className="fixed inset-x-0 bottom-0 z-50 h-[70dvh] rounded-t-2xl border-t border-line bg-panel shadow-2xl lg:hidden">
            <button onClick={() => setMobilePanel("none")} className="absolute right-3 top-3 z-10 rounded-full bg-soft p-1.5" aria-label="Close"><X className="size-4" /></button>
            <div className="h-full pt-2">{mobilePanel === "left" ? leftPanel : rightPanel}</div>
          </div>
        )}
      </div>

      {adding !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={() => setAdding(null)}>
          <div className="max-h-[80dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-panel p-5 shadow-2xl animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between"><p className="font-semibold">Add a section</p><button onClick={() => setAdding(null)} className="rounded-lg p-1 hover:bg-soft"><X className="size-4" /></button></div>
            <div className="grid gap-2 sm:grid-cols-3">
              {SECTION_TYPES.map((t) => (
                <button key={t} onClick={() => addSection(t, adding)} className="rounded-xl border border-line p-3 text-left transition hover:border-accent/40 hover:bg-accent-soft/40">
                  <p className="text-sm font-medium">{SECTION_LIBRARY[t].label}</p>
                  <p className="text-xs text-ink-3">{SECTION_LIBRARY[t].description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {published && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={() => setPublished(null)}>
          <div className="w-full max-w-md rounded-2xl bg-panel p-7 text-center shadow-2xl animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-good-soft text-good"><Check className="size-6" /></div>
            <p className="mt-4 text-xl font-semibold">Your website is live</p>
            <p className="mt-1 text-sm text-ink-2">Anyone can now visit it at:</p>
            <a href={published} target="_blank" rel="noopener" className="mt-3 block truncate rounded-lg bg-soft px-3 py-2 font-mono text-sm text-accent hover:underline">{typeof window !== "undefined" ? window.location.origin : ""}{published}</a>
            <div className="mt-6 flex justify-center gap-2">
              <a href={published} target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-accent px-4 text-sm font-medium text-white hover:bg-accent-ink"><ExternalLink className="size-4" />Visit site</a>
              <button onClick={() => setPublished(null)} className="inline-flex h-10 items-center rounded-[10px] border border-line-2 px-4 text-sm font-medium hover:bg-soft">Keep editing</button>
            </div>
            <button className="mt-4 inline-flex items-center gap-1 text-xs text-ink-3 hover:text-bad" onClick={() => start(async () => { const r = await unpublishSite(site.id); if (r.ok) { setStatus("draft"); setPublished(null); } })}><CloudOff className="size-3" />Unpublish</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ================================================================== panels

function SectionsPanel({ page, selected, onSelect, onMove, onAdd, canEdit }: { page: Page; selected: string | null; onSelect: (id: string) => void; onMove: (a: number, b: number) => void; onAdd: () => void; canEdit: boolean }) {
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  return (
    <div>
      <p className="mb-2 px-1 text-[11px] font-medium uppercase tracking-wider text-ink-3">{page.title} page</p>
      <ul className="space-y-1">
        {page.sections.map((s, i) => (
          <li key={s.id} draggable={canEdit}
            onDragStart={() => setDrag(i)} onDragEnd={() => { setDrag(null); setOver(null); }}
            onDragOver={(e) => { e.preventDefault(); setOver(i); }}
            onDrop={(e) => { e.preventDefault(); if (drag !== null && drag !== i) onMove(drag, i); setDrag(null); setOver(null); }}
            onClick={() => onSelect(s.id)}
            className={cn("flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-2 text-[13px] transition",
              selected === s.id ? "border-accent/40 bg-accent-soft/50" : "border-transparent hover:bg-soft",
              over === i && drag !== null && drag !== i && "border-dashed border-accent", drag === i && "opacity-40")}>
            {canEdit && <GripVertical className="size-3.5 shrink-0 cursor-grab text-ink-3" />}
            <span className="flex-1 truncate">{SECTION_LIBRARY[s.type].label}</span>
            <span className="max-w-24 truncate text-[11px] text-ink-3">{String((s.props as { heading?: string }).heading ?? "")}</span>
          </li>
        ))}
      </ul>
      {canEdit && <button onClick={onAdd} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-2 py-2 text-[13px] text-ink-2 hover:border-accent/40 hover:text-accent"><Plus className="size-3.5" />Add section</button>}
      {canEdit && <p className="mt-3 px-1 text-[11px] text-ink-3">Drag to reorder. Hover a section on the page for quick actions.</p>}
    </div>
  );
}

function PagesPanel({ doc, pageId, setPageId, commit, canEdit }: { doc: SiteDoc; pageId: string; setPageId: (id: string) => void; commit: (fn: (d: SiteDoc) => SiteDoc, key?: string) => void; canEdit: boolean }) {
  const current = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0];
  const input = "w-full rounded-lg border border-line-2 px-2.5 py-1.5 text-[13px] outline-none focus:border-accent";
  const addPage = () => {
    const title = prompt("New page name (e.g. Services, Gallery, Blog)");
    if (!title) return;
    let slug = slugify(title, 40) || "page";
    while (doc.pages.some((p) => p.slug === slug)) slug += "-2";
    const p: Page = { id: newId("p"), slug, title: title.slice(0, 60), seo: { title: "", description: "" }, sections: [createSection("hero", { eyebrow: "", heading: title, subheading: "", image: "", layout: "centered", secondaryCta: { label: "", href: "#" } }, { tone: "muted" }), createSection("textImage")] };
    commit((d) => { d.pages.push(p); return d; });
    setPageId(p.id);
  };
  const upd = (fn: (p: Page) => void, key?: string) => commit((d) => { const p = d.pages.find((x) => x.id === current.id); if (p) fn(p); return d; }, key);
  return (
    <div className="space-y-4">
      <ul className="space-y-1">
        {doc.pages.map((p, i) => (
          <li key={p.id} className={cn("flex items-center gap-1 rounded-lg px-2 py-1.5 text-[13px]", p.id === pageId ? "bg-accent-soft/60 font-medium" : "hover:bg-soft")}>
            <button className="flex-1 truncate text-left" onClick={() => setPageId(p.id)}>{p.title} <span className="font-normal text-ink-3">/{p.slug}</span></button>
            {canEdit && i > 1 && <button className="rounded p-1 text-ink-3 hover:bg-white" title="Move up" onClick={() => commit((d) => { const [x] = d.pages.splice(i, 1); d.pages.splice(i - 1, 0, x); return d; })}><ArrowUp className="size-3" /></button>}
          </li>
        ))}
      </ul>
      {canEdit && <button onClick={addPage} className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-2 py-2 text-[13px] text-ink-2 hover:border-accent/40 hover:text-accent"><Plus className="size-3.5" />Add page</button>}
      <div className="space-y-3 border-t border-line pt-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-3">Page settings</p>
        <div><p className="mb-1 text-[12px] font-medium text-ink-2">Menu title</p><input className={input} disabled={!canEdit} value={current.title} onChange={(e) => upd((p) => { p.title = e.target.value.slice(0, 60); }, current.id + ".title")} /></div>
        {current.slug !== "" && <div><p className="mb-1 text-[12px] font-medium text-ink-2">Address</p><div className="flex items-center gap-1 text-[13px] text-ink-3">/<input className={input} disabled={!canEdit} value={current.slug} onChange={(e) => { const v = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 40); if (v && !doc.pages.some((p) => p.slug === v && p.id !== current.id)) upd((p) => { p.slug = v; }, current.id + ".slug"); }} /></div></div>}
        <div><p className="mb-1 text-[12px] font-medium text-ink-2">SEO title</p><input className={input} disabled={!canEdit} value={current.seo.title} placeholder={`${current.title} | ${doc.brand.name}`} maxLength={70} onChange={(e) => upd((p) => { p.seo.title = e.target.value; }, current.id + ".seot")} /></div>
        <div><p className="mb-1 text-[12px] font-medium text-ink-2">SEO description</p><textarea className={cn(input, "min-h-16")} disabled={!canEdit} value={current.seo.description} maxLength={170} onChange={(e) => upd((p) => { p.seo.description = e.target.value; }, current.id + ".seod")} /></div>
        {canEdit && current.slug !== "" && (
          <button className="inline-flex items-center gap-1.5 text-[13px] text-bad hover:underline" onClick={() => { if (confirm(`Delete the "${current.title}" page?`)) { commit((d) => { d.pages = d.pages.filter((p) => p.id !== current.id); return d; }); setPageId(doc.pages[0].id); } }}><Trash2 className="size-3.5" />Delete page</button>
        )}
      </div>
    </div>
  );
}

function DesignPanel({ doc, commit, canEdit, fieldCtx }: { doc: SiteDoc; commit: (fn: (d: SiteDoc) => SiteDoc, key?: string) => void; canEdit: boolean; fieldCtx: FieldCtx }) {
  const input = "w-full rounded-lg border border-line-2 px-2.5 py-1.5 text-[13px] outline-none focus:border-accent";
  const set = (fn: (d: SiteDoc) => void, key?: string) => commit((d) => { fn(d); return d; }, key);
  const colours: [keyof SiteDoc["theme"], string][] = [["primary", "Brand colour"], ["background", "Background"], ["surface", "Soft background"], ["text", "Text"]];
  const PRESETS = [
    { name: "Indigo", primary: "#4f46e5", background: "#ffffff", surface: "#f5f5fb", text: "#16161d" },
    { name: "Forest", primary: "#2f5d3a", background: "#fbf8f1", surface: "#f1ece0", text: "#1d2a20" },
    { name: "Noir & gold", primary: "#c6a15b", background: "#0c0c0d", surface: "#18181a", text: "#f3f1ec" },
    { name: "Coral", primary: "#e8664f", background: "#fffaf6", surface: "#fbeee8", text: "#22171a" },
    { name: "Ocean", primary: "#0e7490", background: "#ffffff", surface: "#ecf7f9", text: "#0b1f26" },
    { name: "Rose", primary: "#a45d6e", background: "#fdf8f6", surface: "#f5ebe7", text: "#2a1d21" },
  ];
  return (
    <fieldset disabled={!canEdit} className="space-y-5">
      <div>
        <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-ink-3">Colour presets</p>
        <div className="grid grid-cols-3 gap-1.5">
          {PRESETS.map((p) => (
            <button key={p.name} onClick={() => set((d) => { Object.assign(d.theme, { primary: p.primary, background: p.background, surface: p.surface, text: p.text }); })} className="rounded-lg border border-line p-1.5 text-left hover:border-accent/40">
              <div className="flex h-5 overflow-hidden rounded"><span className="flex-1" style={{ background: p.background }} /><span className="flex-1" style={{ background: p.primary }} /><span className="flex-1" style={{ background: p.text }} /></div>
              <p className="mt-1 truncate text-[11px] text-ink-2">{p.name}</p>
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-3">Colours</p>
        {colours.map(([k, label]) => (
          <label key={k} className="flex items-center gap-2 text-[13px]">
            <input type="color" value={String(doc.theme[k])} onChange={(e) => set((d) => { (d.theme as Record<string, unknown>)[k] = e.target.value; }, "theme." + k)} className="size-8 cursor-pointer rounded-lg border border-line bg-transparent p-0.5" />
            <span className="flex-1 text-ink-2">{label}</span>
            <span className="font-mono text-[11px] text-ink-3">{String(doc.theme[k])}</span>
          </label>
        ))}
      </div>
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-3">Typography</p>
        {(["headingFont", "bodyFont"] as const).map((k) => (
          <div key={k}><p className="mb-1 text-[12px] font-medium text-ink-2">{k === "headingFont" ? "Headings" : "Body text"}</p>
            <select className={input} value={doc.theme[k]} onChange={(e) => set((d) => { d.theme[k] = e.target.value as SiteDoc["theme"]["headingFont"]; })}>
              {FONT_KEYS.map((f) => <option key={f} value={f}>{FONTS[f].label}</option>)}
            </select>
          </div>
        ))}
        <div><p className="mb-1 text-[12px] font-medium text-ink-2">Corners</p>
          <div className="grid grid-cols-4 gap-1">
            {(["none", "sm", "md", "lg"] as const).map((r) => (
              <button key={r} onClick={() => set((d) => { d.theme.radius = r; })} className={cn("rounded-lg border py-1.5 text-[12px] capitalize", doc.theme.radius === r ? "border-accent bg-accent-soft text-accent-ink" : "border-line hover:bg-soft")}>{r === "none" ? "Square" : r}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="space-y-3 border-t border-line pt-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-3">Brand</p>
        <FieldEditor field={{ key: "name", label: "Business name", kind: "text" }} value={doc.brand.name} ctx={fieldCtx} onChange={(v) => set((d) => { d.brand.name = String(v); }, "brand.name")} />
        <FieldEditor field={{ key: "tagline", label: "Tagline", kind: "text" }} value={doc.brand.tagline} ctx={fieldCtx} onChange={(v) => set((d) => { d.brand.tagline = String(v); }, "brand.tagline")} />
        <FieldEditor field={{ key: "logoUrl", label: "Logo (optional)", kind: "image" }} value={doc.brand.logoUrl} ctx={fieldCtx} onChange={(v) => set((d) => { d.brand.logoUrl = String(v); }, "brand.logo")} />
      </div>
      <div className="space-y-3 border-t border-line pt-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-3">Navigation & footer</p>
        <FieldEditor field={{ key: "showCta", label: "Show button in menu", kind: "boolean" }} value={doc.nav.showCta} ctx={fieldCtx} onChange={(v) => set((d) => { d.nav.showCta = Boolean(v); })} />
        <FieldEditor field={{ key: "cta", label: "Menu button", kind: "link" }} value={doc.nav.cta} ctx={fieldCtx} onChange={(v) => set((d) => { d.nav.cta = v as SiteDoc["nav"]["cta"]; }, "nav.cta")} />
        <FieldEditor field={{ key: "email", label: "Footer email", kind: "text" }} value={doc.footer.email} ctx={fieldCtx} onChange={(v) => set((d) => { d.footer.email = String(v); }, "footer.email")} />
        <FieldEditor field={{ key: "phone", label: "Footer phone", kind: "text" }} value={doc.footer.phone} ctx={fieldCtx} onChange={(v) => set((d) => { d.footer.phone = String(v); }, "footer.phone")} />
        <FieldEditor field={{ key: "address", label: "Footer address", kind: "textarea" }} value={doc.footer.address} ctx={fieldCtx} onChange={(v) => set((d) => { d.footer.address = String(v); }, "footer.address")} />
      </div>
      <div className="space-y-3 border-t border-line pt-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-3">Site SEO</p>
        <FieldEditor field={{ key: "title", label: "Default title", kind: "text" }} value={doc.seo.title} ctx={fieldCtx} onChange={(v) => set((d) => { d.seo.title = String(v); }, "seo.title")} />
        <FieldEditor field={{ key: "description", label: "Default description", kind: "textarea" }} value={doc.seo.description} ctx={fieldCtx} onChange={(v) => set((d) => { d.seo.description = String(v); }, "seo.desc")} />
      </div>
    </fieldset>
  );
}

function HistoryPanel({ siteId, onRestore, canEdit }: { siteId: string; onRestore: (d: SiteDoc) => void; canEdit: boolean }) {
  const [versions, setVersions] = useState<{ id: string; kind: string; label: string | null; created_at: string }[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const load = useCallback(() => { listVersions(siteId).then(setVersions); }, [siteId]);
  useEffect(load, [load]);
  if (!versions) return <div className="flex justify-center py-8"><Loader2 className="size-5 animate-spin text-ink-3" /></div>;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between px-1"><p className="text-[11px] font-medium uppercase tracking-wider text-ink-3">Saved versions</p><button onClick={load} className="text-[11px] text-accent hover:underline">Refresh</button></div>
      {versions.length === 0 && <p className="px-1 text-sm text-ink-3">No versions yet.</p>}
      <ul className="space-y-1">
        {versions.map((v) => (
          <li key={v.id} className="rounded-lg px-2 py-2 text-[13px] hover:bg-soft">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium">{v.label ?? v.kind}</span>
              {canEdit && <button disabled={busy !== null} className="shrink-0 text-[12px] text-accent hover:underline" onClick={async () => {
                if (!confirm("Restore this version? Your current draft is kept in history, so you can switch back.")) return;
                setBusy(v.id);
                const r = await restoreVersion(siteId, v.id);
                setBusy(null);
                if (r.ok) { onRestore(r.doc); load(); } else alert(r.error);
              }}>{busy === v.id ? "Restoring…" : "Restore"}</button>}
            </div>
            <p className="text-[11px] text-ink-3">{timeAgo(v.created_at)} · {v.kind}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 px-1 text-[11px] text-ink-3">A version is saved every time you click Save, publish, apply AI changes or restore. Autosaves keep your draft safe in between.</p>
    </div>
  );
}

function SectionInspector({ section, ctx, onProps, onStyle, disabled }: { section: Section; ctx: FieldCtx; onProps: (k: string, v: unknown) => void; onStyle: (k: string, v: unknown) => void; disabled: boolean }) {
  const lib = SECTION_LIBRARY[section.type];
  const btn = (active: boolean) => cn("rounded-lg border py-1.5 text-[12px]", active ? "border-accent bg-accent-soft text-accent-ink" : "border-line hover:bg-soft");
  return (
    <fieldset disabled={disabled} className="space-y-4 p-4">
      <div><p className="font-semibold">{lib.label}</p><p className="text-xs text-ink-3">{lib.description}</p></div>
      <div className="space-y-3">
        {lib.fields.map((f) => <FieldEditor key={f.key} field={f} value={(section.props as Record<string, unknown>)[f.key]} ctx={ctx} onChange={(v) => onProps(f.key, v)} />)}
      </div>
      <div className="space-y-3 border-t border-line pt-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-3">Style</p>
        <div><p className="mb-1 text-[12px] font-medium text-ink-2">Background</p>
          <div className="grid grid-cols-4 gap-1">
            {(["default", "muted", "primary", "dark"] as const).map((t) => <button key={t} type="button" className={btn(section.style.tone === t)} onClick={() => onStyle("tone", t)}>{{ default: "Plain", muted: "Soft", primary: "Brand", dark: "Dark" }[t]}</button>)}
          </div>
        </div>
        <div><p className="mb-1 text-[12px] font-medium text-ink-2">Spacing</p>
          <div className="grid grid-cols-3 gap-1">
            {(["sm", "md", "lg"] as const).map((t) => <button key={t} type="button" className={btn(section.style.padding === t)} onClick={() => onStyle("padding", t)}>{{ sm: "Compact", md: "Normal", lg: "Spacious" }[t]}</button>)}
          </div>
        </div>
        <div><p className="mb-1 text-[12px] font-medium text-ink-2">Alignment</p>
          <div className="grid grid-cols-2 gap-1">
            {(["left", "center"] as const).map((t) => <button key={t} type="button" className={btn(section.style.align === t)} onClick={() => onStyle("align", t)}>{t === "left" ? "Left" : "Centred"}</button>)}
          </div>
        </div>
      </div>
    </fieldset>
  );
}

function AiPanel({ live, canEdit, siteId, doc, pageId, pageTitle, proposal, onProposal, onApply }: {
  live: boolean; canEdit: boolean; siteId: string; doc: SiteDoc; pageId: string; pageTitle: string;
  proposal: { doc: SiteDoc; changes: string[] } | null; onProposal: (p: { doc: SiteDoc; changes: string[] } | null) => void; onApply: () => void;
}) {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);

  async function send(instruction: string) {
    if (!instruction.trim() || busy) return;
    setMessages((m) => [...m, { role: "user", text: instruction }]);
    setText("");
    setBusy(true);
    try {
      const res = await fetch("/api/ai/edit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ siteId, doc, instruction, pageId }) });
      const json = await res.json().catch(() => ({ error: "Unexpected response" }));
      if (!res.ok) throw new Error(json.error);
      if (!json.changes?.length) {
        setMessages((m) => [...m, { role: "ai", text: live ? "I didn't find anything to change for that request." : "In demo mode I couldn't match that request to a change. Try one of the suggestions below, or add a Claude API key to unlock free-form editing." }]);
      } else {
        onProposal({ doc: json.doc, changes: json.changes });
        setMessages((m) => [...m, { role: "ai", text: "Here's a preview of the changes. Review them on the page, then apply or discard.", changes: json.changes }]);
      }
    } catch (e) {
      setMessages((m) => [...m, { role: "ai", text: e instanceof Error ? e.message : "Something went wrong.", error: true }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <div className="rounded-xl bg-soft p-3 text-[13px] text-ink-2">
          <p className="font-medium text-ink">Tell me what to change</p>
          <p className="mt-1">I&apos;ll edit the website for you and show a preview before anything is applied. I&apos;m working on the <strong>{pageTitle}</strong> page.</p>
          {!live && <p className="mt-2 text-[12px] text-warn">Demo mode: I understand common requests (colours, style, adding sections and pages, rewriting headlines). Add a Claude API key for free-form edits.</p>}
        </div>
        {messages.map((m, i) => (
          <div key={i} className={cn("max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[13px]", m.role === "user" ? "ml-auto bg-accent text-white" : m.error ? "bg-bad-soft text-bad" : "bg-soft")}>
            <p>{m.text}</p>
            {m.changes && <ul className="mt-2 space-y-1">{m.changes.map((c, j) => <li key={j} className="flex gap-1.5"><Check className="mt-0.5 size-3.5 shrink-0 text-good" />{c}</li>)}</ul>}
          </div>
        ))}
        {busy && <div className="flex items-center gap-2 text-[13px] text-ink-3"><Loader2 className="size-4 animate-spin" />{live ? "Working on it… this can take up to a minute." : "Working on it…"}</div>}
        {proposal && !busy && (
          <div className="flex gap-2">
            <button onClick={() => onProposal(null)} className="flex-1 rounded-lg border border-line-2 py-2 text-[13px] font-medium hover:bg-soft">Discard</button>
            <button onClick={onApply} className="flex-1 rounded-lg bg-accent py-2 text-[13px] font-medium text-white hover:bg-accent-ink">Apply changes</button>
          </div>
        )}
        <div ref={endRef} />
      </div>
      <div className="border-t border-line p-3">
        {messages.length === 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {DEMO_EDIT_EXAMPLES.slice(0, 6).map((ex) => <button key={ex} disabled={!canEdit || busy} onClick={() => send(ex)} className="rounded-full border border-line px-2.5 py-1 text-[11.5px] text-ink-2 hover:border-accent/40 hover:text-accent">{ex}</button>)}
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-end gap-2">
          <textarea value={text} onChange={(e) => setText(e.target.value)} disabled={!canEdit || busy || !!proposal} rows={2} maxLength={2000}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }}
            placeholder={proposal ? "Apply or discard the preview first" : "e.g. Change the colours to black and gold"}
            className="min-h-[44px] flex-1 resize-none rounded-xl border border-line-2 px-3 py-2 text-[13px] outline-none focus:border-accent focus:ring-2 focus:ring-accent/15" />
          <button type="submit" disabled={!canEdit || busy || !text.trim() || !!proposal} className="flex size-10 items-center justify-center rounded-xl bg-accent text-white hover:bg-accent-ink disabled:opacity-40" aria-label="Send"><Send className="size-4" /></button>
        </form>
      </div>
    </div>
  );
}

