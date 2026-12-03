"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUp, Check, ChevronDown, Copy, Eye, FileText, History, ImageIcon, Loader2, Monitor, MousePointerClick,
  Palette, Plus, Redo2, Rocket, Smartphone, Sparkles, Tablet, Trash2, Undo2, X, ExternalLink, CloudOff, Wand2, Type, PartyPopper,
  ShieldCheck, AlertTriangle, CircleCheck, CircleX, Globe, ArrowUpRight, Server,
} from "lucide-react";
import { assessSite, polishSite, type QualityReport } from "@/lib/site/quality";
import { SectionView, SiteShell, type RenderCtx } from "@/components/site/SiteRenderer";
import { SECTION_LIBRARY, createSection } from "@/lib/site/sections";
import { FONT_KEYS, SECTION_TYPES, newId, type Page, type Section, type SectionType, type SiteDoc } from "@/lib/site/schema";
import { FONTS } from "@/lib/site/theme";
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

/** A little burst of colour for big moments (deterministic, so it renders the same on every pass). */
function Confetti() {
  const colours = ["#4f3ff0", "#8b5cf6", "#22c55e", "#f59e0b", "#ec4899", "#06b6d4"];
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-16 z-10">
      {Array.from({ length: 36 }, (_, i) => {
        const angle = (i / 36) * Math.PI * 2 + Math.sin(i * 7.3) * 0.3;
        const dist = 140 + ((i * 53) % 120);
        const style = {
          "--dx": `${Math.cos(angle) * dist}px`, "--dy": `${Math.sin(angle) * dist + 80}px`, "--rot": `${(i * 97) % 540}deg`,
          background: colours[i % colours.length], animation: `confetti ${1.1 + ((i * 13) % 7) / 10}s cubic-bezier(.15,.7,.3,1) forwards`,
          animationDelay: `${(i % 6) * 30}ms`,
        } as React.CSSProperties;
        return <span key={i} className={cn("absolute block", i % 3 === 0 ? "h-2 w-2 rounded-full" : "h-3 w-1.5 rounded-sm")} style={style} />;
      })}
    </div>
  );
}

function Modal({ children, onClose, className }: { children: React.ReactNode; onClose: () => void; className?: string }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[2px]" onClick={onClose}>
      <div className={cn("relative max-h-[88dvh] w-full overflow-y-auto rounded-[24px] bg-panel shadow-[0_40px_120px_-20px_rgba(0,0,0,.45)] animate-fade-up", className)} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

type Tab = "ai" | "edit" | "pages" | "design";

export function Editor({ site, initialDoc, canEdit, live, isNew, showBranding }: Props) {
  const { doc, commit, undo, redo, canUndo, canRedo } = useHistoryState(initialDoc);
  const [pageId, setPageId] = useState(initialDoc.pages[0].id);
  const [selected, setSelected] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [tab, setTab] = useState<Tab>("ai");
  const [savedDoc, setSavedDoc] = useState(initialDoc);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState("");
  const [status, setStatus] = useState(site.status);
  const [published, setPublished] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const [proposal, setProposal] = useState<{ doc: SiteDoc; changes: string[] } | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const [welcome, setWelcome] = useState(isNew);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [pageMenu, setPageMenu] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [checkOpen, setCheckOpen] = useState(false);
  const [autoFixed, setAutoFixed] = useState<string[] | null>(null);

  // The same automatic inspection every generated site goes through, kept live as the owner edits.
  const report = useMemo(() => assessSite(doc), [doc]);
  const ownerTodos = report.checks.filter((c) => c.status !== "pass" && c.group === "Before you publish");
  const designIssues = report.checks.filter((c) => c.status !== "pass" && c.group !== "Before you publish");
  const runAutoFix = () => {
    const r = polishSite(doc);
    if (r.fixes.length) commit(() => r.doc);
    setAutoFixed(r.fixes);
  };

  const dirty = doc !== savedDoc && JSON.stringify(doc) !== JSON.stringify(savedDoc);
  const shown = proposal?.doc ?? doc;
  const page: Page = shown.pages.find((p) => p.id === pageId) ?? shown.pages[0];
  const section = page.sections.find((s) => s.id === selected) ?? null;
  const fieldCtx: FieldCtx = useMemo(() => ({ workspaceId: site.workspaceId, siteId: site.id, pageSlugs: doc.pages.map((p) => ({ slug: p.slug, title: p.title })) }), [site, doc.pages]);

  // Drop ?new=1 so a refresh doesn't show the welcome again.
  useEffect(() => { if (isNew) window.history.replaceState(null, "", `/editor/${site.id}`); }, [isNew, site.id]);

  const openTab = (t: Tab) => { setTab(t); setSheet(true); };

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
    setSelected(s.id); setTab("edit"); setAdding(null);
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
    const t = setTimeout(() => { save("Autosave", false); }, 2500);
    return () => clearTimeout(t);
  }, [doc, dirty, canEdit, save]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName);
      if (mod && e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
      else if (mod && !typing && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if (mod && !typing && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
      else if (e.key === "Escape") { setSelected(null); setAdding(null); setPageMenu(false); }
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
      setSavedDoc(doc); setSaveState("saved"); setStatus("published"); setPublished(r.url); setCopied(false);
    });
  }

  const previewHref = `/preview/${site.id}${page.slug ? "/" + page.slug : ""}`;
  const openPreview = async (e: React.MouseEvent) => {
    if (!dirty) return;
    e.preventDefault();
    const w = window.open("about:blank", "_blank");
    if (await save("Saved for preview")) { if (w) w.location.href = previewHref; } else w?.close();
  };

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
    <div className={cn("mx-auto overflow-hidden bg-white shadow-[0_0_0_1px_rgba(0,0,0,.06),0_30px_80px_-30px_rgba(16,16,60,.35)] transition-[width] duration-300", device === "desktop" ? "rounded-xl" : "rounded-[28px] ring-[6px] ring-ink")}
      style={{ width: DEVICE_WIDTH[device], maxWidth: "100%" }}>
      {device === "desktop" && (
        <div className="flex items-center gap-1.5 border-b border-black/5 bg-[#f6f6f8] px-3.5 py-2">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 flex-1 truncate rounded-md bg-white px-2.5 py-0.5 text-center text-[11px] text-ink-3">/s/{site.slug}{page.slug ? "/" + page.slug : ""}</span>
        </div>
      )}
      <div onClickCapture={onCanvasClick}>
        <SiteShell doc={shown} page={page} ctx={ctx} showBranding={showBranding}>
          {page.sections.map((s, i) => (
            <div key={s.id} onClick={() => { if (!proposal) { setSelected(s.id); setTab("edit"); } }}
              className={cn("group/sec relative", !proposal && "cursor-pointer", selected === s.id ? "outline-2 -outline-offset-2 outline-accent" : !proposal && "hover:outline-2 hover:-outline-offset-2 hover:outline-accent/40")}>
              <SectionView section={s} ctx={ctx} />
              {!proposal && canEdit && (
                <>
                  <div className={cn("absolute right-3 top-3 z-20 items-center gap-0.5 rounded-xl bg-ink/95 p-1 text-white shadow-xl backdrop-blur", selected === s.id ? "flex" : "hidden group-hover/sec:flex")} onClick={(e) => e.stopPropagation()}>
                    <span className="px-2 text-[11px] font-medium">{SECTION_LIBRARY[s.type].label}</span>
                    <button className="rounded-lg p-1.5 hover:bg-white/15 disabled:opacity-30" disabled={i === 0} onClick={() => moveSection(i, i - 1)} title="Move up" aria-label="Move section up"><ArrowUp className="size-3.5" /></button>
                    <button className="rounded-lg p-1.5 hover:bg-white/15 disabled:opacity-30" disabled={i === page.sections.length - 1} onClick={() => moveSection(i, i + 1)} title="Move down" aria-label="Move section down"><ArrowDown className="size-3.5" /></button>
                    <button className="rounded-lg p-1.5 hover:bg-white/15" onClick={() => duplicateSection(s.id)} title="Duplicate" aria-label="Duplicate section"><Copy className="size-3.5" /></button>
                    <button className="rounded-lg p-1.5 hover:bg-white/15 hover:text-red-300" onClick={() => removeSection(s.id)} title="Delete" aria-label="Delete section"><Trash2 className="size-3.5" /></button>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); setAdding(i + 1); }} className="absolute -bottom-4 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-[12px] font-semibold text-white shadow-[0_8px_20px_-6px_rgba(79,63,240,.7)] group-hover/sec:flex">
                    <Plus className="size-3.5" /> Add section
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
    </div>
  );

  // ------------------------------------------------------------ side panel
  const TABS: { id: Tab; label: string; icon: typeof Sparkles }[] = [
    { id: "ai", label: "AI", icon: Sparkles },
    { id: "edit", label: "Edit", icon: MousePointerClick },
    { id: "pages", label: "Pages", icon: FileText },
    { id: "design", label: "Design", icon: Palette },
  ];
  const panel = (
    <div className="flex h-full flex-col">
      <div className="p-3 pb-0">
        <div className="grid grid-cols-4 gap-1 rounded-2xl bg-soft p-1">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={cn("flex items-center justify-center gap-1.5 rounded-xl py-2 text-[13px] font-medium transition",
                tab === t.id ? (t.id === "ai" ? "bg-gradient-to-br from-accent to-[#8b5cf6] text-white shadow-[0_4px_12px_-4px_rgba(79,63,240,.6)]" : "bg-white text-ink shadow-sm") : "text-ink-3 hover:text-ink")}>
              <t.icon className="size-3.5" />{t.label}
            </button>
          ))}
        </div>
      </div>
      <div className={cn("min-h-0 flex-1 flex-col", tab === "ai" ? "flex" : "hidden")}>
        <AiPanel live={live} canEdit={canEdit} siteId={site.id} doc={doc} pageId={pageId} pageTitle={page.title} proposal={proposal}
          onProposal={setProposal}
          onApply={() => { if (!proposal) return; commit(proposal.doc); setProposal(null); if (!proposal.doc.pages.some((p) => p.id === pageId)) setPageId(proposal.doc.pages[0].id); }}
        />
      </div>
      <div className={cn("min-h-0 flex-1 overflow-y-auto", tab !== "edit" && "hidden")}>
        {section ? (
          <SectionInspector key={section.id} section={section} ctx={fieldCtx} disabled={!canEdit || !!proposal} onDone={() => setSelected(null)}
            onProps={(key, v) => updateSection(section.id, (s) => { (s.props as Record<string, unknown>)[key] = v; }, `${section.id}.${key}`)}
            onStyle={(key, v) => updateSection(section.id, (s) => { (s.style as Record<string, unknown>)[key] = v; })} />
        ) : (
          <div className="flex flex-col items-center px-8 py-14 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent animate-float"><MousePointerClick className="size-6" /></span>
            <p className="mt-5 text-[15px] font-semibold">Click anything on your page</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-3">Pick a section to change its words, photos, buttons and colours. Hover a section to move, copy or delete it.</p>
            {canEdit && <button onClick={() => setAdding(page.sections.length)} className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-line-2 px-4 py-2 text-[13px] font-medium hover:bg-soft"><Plus className="size-3.5" />Add a section</button>}
          </div>
        )}
      </div>
      <div className={cn("min-h-0 flex-1 overflow-y-auto p-4", tab !== "pages" && "hidden")}>
        <PagesPanel doc={doc} pageId={pageId} setPageId={(id) => { setPageId(id); setSelected(null); }} commit={commit} canEdit={canEdit && !proposal} />
      </div>
      <div className={cn("min-h-0 flex-1 overflow-y-auto p-4", tab !== "design" && "hidden")}>
        <DesignPanel doc={doc} commit={commit} canEdit={canEdit && !proposal} fieldCtx={fieldCtx} />
      </div>
    </div>
  );

  const saveText = saveState === "saving" ? "Saving…" : saveState === "error" ? `Not saved: ${saveError}` : dirty ? "Unsaved changes" : "Saved";
  const iconBtn = "size-9 items-center justify-center rounded-xl text-ink-2 transition hover:bg-soft hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="flex h-dvh flex-col bg-[#f3f3f7]">
      {/* top bar */}
      <header className="relative z-30 flex h-16 shrink-0 items-center gap-2 border-b border-line bg-panel px-2 sm:px-4">
        <Link href="/app" className={cn(iconBtn, "inline-flex")} title="Back to your websites" aria-label="Back to your websites"><ArrowLeft className="size-[18px]" /></Link>
        <div className="min-w-0 pl-1">
          <p className="flex items-center gap-2 truncate text-[15px] font-semibold">
            <span className="truncate">{site.name}</span>
            <span className={cn("hidden shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium sm:inline-flex", status === "published" ? "bg-good-soft text-good" : "bg-soft text-ink-3")}>
              <span className="size-1.5 rounded-full bg-current" />{status === "published" ? "Live" : "Draft"}
            </span>
          </p>
          <p className={cn("hidden truncate text-[12px] sm:flex sm:items-center sm:gap-1", saveState === "error" ? "text-bad" : "text-ink-3")}>
            {saveState === "saving" ? <Loader2 className="size-3 animate-spin" /> : !dirty && saveState !== "error" && <Check className="size-3 text-good" />}{saveText}
          </p>
        </div>

        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-2 lg:flex">
          <div className="relative">
            <button onClick={() => setPageMenu((o) => !o)} className="inline-flex h-9 items-center gap-2 rounded-xl border border-line-2 bg-panel pl-3 pr-2.5 text-[13px] font-medium hover:bg-soft" aria-expanded={pageMenu}>
              <FileText className="size-3.5 text-ink-3" />{page.title}<ChevronDown className="size-3.5 text-ink-3" />
            </button>
            {pageMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setPageMenu(false)} />
                <div className="absolute left-0 z-50 mt-2 w-56 rounded-2xl border border-line bg-panel p-1.5 shadow-xl animate-fade-up">
                  {doc.pages.map((p) => (
                    <button key={p.id} onClick={() => { setPageId(p.id); setSelected(null); setPageMenu(false); }} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] hover:bg-soft">
                      <span className="truncate">{p.title}</span>{p.id === pageId && <Check className="size-3.5 text-accent" />}
                    </button>
                  ))}
                  {canEdit && <button onClick={() => { setPageMenu(false); setTab("pages"); }} className="mt-1 flex w-full items-center gap-2 border-t border-line px-3 pb-1.5 pt-2.5 text-left text-[13px] text-ink-2 hover:text-ink"><Plus className="size-3.5" />Add or manage pages</button>}
                </div>
              </>
            )}
          </div>
          <div className="flex items-center gap-0.5 rounded-xl bg-soft p-1">
            {([["desktop", Monitor, "Desktop"], ["tablet", Tablet, "Tablet"], ["mobile", Smartphone, "Mobile"]] as const).map(([d, Icon, label]) => (
              <button key={d} onClick={() => setDevice(d)} className={cn("rounded-lg p-1.5", device === d ? "bg-panel text-ink shadow-sm" : "text-ink-3 hover:text-ink")} title={label} aria-label={`${label} view`}><Icon className="size-4" /></button>
            ))}
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <button onClick={undo} disabled={!canUndo || !!proposal} className={cn(iconBtn, "hidden sm:inline-flex")} title="Undo (Ctrl+Z)" aria-label="Undo"><Undo2 className="size-4" /></button>
          <button onClick={redo} disabled={!canRedo || !!proposal} className={cn(iconBtn, "hidden sm:inline-flex")} title="Redo (Ctrl+Shift+Z)" aria-label="Redo"><Redo2 className="size-4" /></button>
          <button onClick={() => setHistoryOpen(true)} className={cn(iconBtn, "hidden sm:inline-flex")} title="Version history" aria-label="Version history"><History className="size-4" /></button>
          <Link href={`/app/hosting/${site.id}`} className={cn(iconBtn, "hidden sm:inline-flex")} title="Hosting & domain" aria-label="Hosting and domain"><Server className="size-4" /></Link>
          <button onClick={() => { setAutoFixed(null); setCheckOpen(true); }} title="Site check"
            className={cn("ml-1 hidden h-10 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium transition lg:inline-flex",
              designIssues.length ? "bg-warn-soft text-warn hover:brightness-95" : "text-ink-2 hover:bg-soft")}>
            {designIssues.length ? <AlertTriangle className="size-4" /> : <ShieldCheck className="size-4 text-good" />}
            Site check <span className="tabular-nums text-ink-3">{report.passed}/{report.total}</span>
          </button>
          <a href={previewHref} target="_blank" rel="noopener" onClick={openPreview} className="ml-1 hidden h-10 items-center gap-1.5 rounded-xl border border-line-2 px-3.5 text-[13.5px] font-medium hover:bg-soft sm:inline-flex"><Eye className="size-4" />Preview</a>
          <button onClick={publish} disabled={!canEdit || pending || !!proposal}
            className="ml-1 inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-accent px-4 text-[13.5px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(79,63,240,.7)] transition hover:bg-accent-ink disabled:opacity-50">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />}{status === "published" ? <><span className="sm:hidden">Update</span><span className="hidden sm:inline">Update site</span></> : "Publish"}
          </button>
        </div>
      </header>

      {!canEdit && <div className="bg-warn-soft px-4 py-1.5 text-center text-xs text-warn">You have view-only access to this workspace.</div>}

      <div className="relative flex min-h-0 flex-1">
        <main className="relative min-w-0 flex-1 overflow-y-auto px-3 pb-24 pt-4 sm:px-8 sm:pt-8 lg:pb-10" onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
          {proposal && (
            <div className="sticky top-0 z-40 mx-auto mb-4 flex max-w-2xl flex-wrap items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-white shadow-[0_20px_50px_-15px_rgba(0,0,0,.5)] animate-fade-up">
              <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-[#8b5cf6]"><Sparkles className="size-4" /></span>
              <span className="flex-1 font-medium">Previewing AI changes</span>
              <button onClick={() => setProposal(null)} className="rounded-xl px-3 py-1.5 text-[13px] font-medium text-white/70 hover:bg-white/10 hover:text-white">Discard</button>
              <button onClick={() => { commit(proposal.doc); setProposal(null); }} className="rounded-xl bg-white px-3.5 py-1.5 text-[13px] font-semibold text-ink hover:bg-white/90">Keep changes</button>
            </div>
          )}
          {canvas}
        </main>
        <aside className="hidden w-[380px] shrink-0 border-l border-line bg-panel lg:block">{panel}</aside>

        {/* phones and tablets: a bottom bar that opens the same panel as a sheet */}
        <div className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-4 gap-1 rounded-2xl bg-ink p-1.5 shadow-2xl lg:hidden">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => openTab(t.id)} className={cn("flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium", t.id === "ai" ? "bg-gradient-to-br from-accent to-[#8b5cf6] text-white" : "text-white/75")}>
              <t.icon className="size-4" />{t.label}
            </button>
          ))}
        </div>
        {sheet && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-ink/30" onClick={() => setSheet(false)} />
            <div className="absolute inset-x-0 bottom-0 h-[78dvh] rounded-t-[24px] bg-panel shadow-2xl animate-fade-up">
              <button onClick={() => setSheet(false)} className="absolute -top-12 right-3 rounded-full bg-panel p-2 shadow-lg" aria-label="Close"><X className="size-4" /></button>
              {panel}
            </div>
          </div>
        )}
      </div>

      {adding !== null && (
        <Modal onClose={() => setAdding(null)} className="max-w-3xl p-6">
          <div className="mb-5 flex items-center justify-between">
            <div><p className="text-lg font-semibold">Add a section</p><p className="text-[13px] text-ink-3">Pick a block. You can change everything in it afterwards.</p></div>
            <button onClick={() => setAdding(null)} className={cn(iconBtn, "inline-flex")} aria-label="Close"><X className="size-4" /></button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {SECTION_TYPES.map((t) => (
              <button key={t} onClick={() => addSection(t, adding)} className="group rounded-2xl border border-line p-4 text-left transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-[0_12px_30px_-14px_rgba(79,63,240,.4)]">
                <p className="text-[14px] font-semibold group-hover:text-accent">{SECTION_LIBRARY[t].label}</p>
                <p className="mt-0.5 text-[12.5px] leading-snug text-ink-3">{SECTION_LIBRARY[t].description}</p>
              </button>
            ))}
          </div>
        </Modal>
      )}

      {historyOpen && (
        <Modal onClose={() => setHistoryOpen(false)} className="max-w-md p-5">
          <div className="mb-3 flex items-center justify-between"><p className="text-lg font-semibold">Version history</p><button onClick={() => setHistoryOpen(false)} className={cn(iconBtn, "inline-flex")} aria-label="Close"><X className="size-4" /></button></div>
          <HistoryPanel siteId={site.id} onRestore={(d) => { commit(d); setSavedDoc(d); setHistoryOpen(false); }} canEdit={canEdit} />
        </Modal>
      )}

      {checkOpen && (
        <Modal onClose={() => setCheckOpen(false)} className="max-w-xl p-0">
          <SiteCheck report={report} fixed={autoFixed} canFix={canEdit && !proposal && designIssues.length > 0} onFix={runAutoFix} onClose={() => setCheckOpen(false)} />
        </Modal>
      )}

      {welcome && (
        <Modal onClose={() => setWelcome(false)} className="max-w-lg overflow-visible p-0">
          <Confetti />
          <div className="overflow-hidden rounded-[24px]">
            <div className="relative bg-gradient-to-br from-[#1f1a4d] via-accent to-[#8b5cf6] px-7 pb-7 pt-9 text-white">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-white/15 animate-pop"><PartyPopper className="size-6" /></span>
              <p className="mt-5 text-[1.7rem] font-semibold leading-tight tracking-[-0.02em]">{doc.brand.name} is ready</p>
              <p className="mt-1.5 text-[15px] text-white/75">We built {doc.pages.length} page{doc.pages.length === 1 ? "" : "s"}: {doc.pages.map((p) => p.title).join(", ")}.</p>
              <button onClick={() => { setWelcome(false); setAutoFixed(null); setCheckOpen(true); }}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-medium text-white backdrop-blur hover:bg-white/25">
                <ShieldCheck className="size-4" />Quality checked: {report.passed} of {report.total} checks passed
                {ownerTodos.length > 0 && <span className="text-white/70">· {ownerTodos.length} for you to add</span>}
              </button>
            </div>
            <div className="space-y-2 p-5">
              {[
                { icon: Wand2, title: "Ask AI to change anything", text: "“Make it more premium”, “add a pricing section”…", go: () => { setTab("ai"); setWelcome(false); } },
                { icon: Type, title: "Click any text or photo to edit it", text: "Everything on the page is editable.", go: () => { setTab("edit"); setWelcome(false); } },
                { icon: Rocket, title: "Publish when you're happy", text: "Your site goes live straight away with HTTPS.", go: () => setWelcome(false) },
              ].map((x, i) => (
                <button key={x.title} onClick={x.go} className="flex w-full items-center gap-3.5 rounded-2xl p-3 text-left transition hover:bg-soft animate-build-in" style={{ animationDelay: `${200 + i * 90}ms` }}>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><x.icon className="size-[18px]" /></span>
                  <span><span className="block text-[14px] font-semibold">{x.title}</span><span className="block text-[13px] text-ink-3">{x.text}</span></span>
                </button>
              ))}
              <button onClick={() => setWelcome(false)} className="mt-2 flex h-12 w-full items-center justify-center rounded-2xl bg-ink text-[15px] font-semibold text-white hover:bg-black">Start editing</button>
            </div>
          </div>
        </Modal>
      )}

      {published && (
        <Modal onClose={() => setPublished(null)} className="max-w-md overflow-visible p-0">
          <Confetti />
          <div className="p-8 text-center">
            <span className="mx-auto flex size-16 items-center justify-center rounded-[20px] bg-good text-white shadow-[0_12px_30px_-10px_rgba(15,159,110,.7)] animate-pop"><Check className="size-8" strokeWidth={2.5} /></span>
            <p className="mt-5 text-[1.7rem] font-semibold tracking-[-0.02em]">You&apos;re live!</p>
            <p className="mt-1 text-[15px] text-ink-2">{doc.brand.name} is on the internet. Share the link:</p>
            <div className="mt-5 flex items-center gap-2 rounded-2xl bg-soft p-1.5 pl-4">
              <a href={published} target="_blank" rel="noopener" className="min-w-0 flex-1 truncate text-left text-[13px] font-medium text-accent hover:underline">{typeof window !== "undefined" ? window.location.origin : ""}{published}</a>
              <button onClick={async () => { try { await navigator.clipboard.writeText(window.location.origin + published); setCopied(true); } catch { setCopied(false); } }}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 text-[13px] font-medium shadow-sm hover:bg-white/80">
                {copied ? <><Check className="size-3.5 text-good" />Copied</> : <><Copy className="size-3.5" />Copy</>}
              </button>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <button onClick={() => setPublished(null)} className="h-11 rounded-xl border border-line-2 text-sm font-medium hover:bg-soft">Keep editing</button>
              <a href={published} target="_blank" rel="noopener" className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-ink text-sm font-semibold text-white hover:bg-black"><ExternalLink className="size-4" />Visit site</a>
            </div>
            <Link href={`/app/hosting/${site.id}?tab=domains`} className="mt-3 flex items-center justify-between rounded-2xl border border-line p-3.5 text-left transition hover:border-accent/40 hover:bg-accent-soft/40">
              <span className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-accent-soft text-accent"><Globe className="size-4" /></span><span><span className="block text-[14px] font-semibold">Use your own domain</span><span className="block text-[12.5px] text-ink-3">Connect it and manage hosting</span></span></span>
              <ArrowUpRight className="size-4 text-ink-3" />
            </Link>
            <button className="mt-5 inline-flex items-center gap-1 text-xs text-ink-3 hover:text-bad" onClick={() => start(async () => { const r = await unpublishSite(site.id); if (r.ok) { setStatus("draft"); setPublished(null); } })}><CloudOff className="size-3" />Take it offline</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ================================================================== panels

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
      <p className="mt-3 px-1 text-[11px] text-ink-3">A version is saved every time you press Ctrl+S, publish, apply AI changes or restore. Autosaves keep your draft safe in between.</p>
    </div>
  );
}

function SectionInspector({ section, ctx, onProps, onStyle, disabled, onDone }: { section: Section; ctx: FieldCtx; onProps: (k: string, v: unknown) => void; onStyle: (k: string, v: unknown) => void; disabled: boolean; onDone: () => void }) {
  const lib = SECTION_LIBRARY[section.type];
  const btn = (active: boolean) => cn("rounded-lg border py-1.5 text-[12px]", active ? "border-accent bg-accent-soft text-accent-ink" : "border-line hover:bg-soft");
  return (
    <fieldset disabled={disabled} className="space-y-4 p-4">
      <div className="flex items-start justify-between gap-3">
        <div><p className="text-[16px] font-semibold">{lib.label}</p><p className="text-xs text-ink-3">{lib.description}</p></div>
        <button type="button" onClick={onDone} className="shrink-0 rounded-full bg-soft px-3 py-1 text-[12px] font-medium text-ink-2 hover:bg-line">Done</button>
      </div>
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

function SiteCheck({ report, fixed, canFix, onFix, onClose }: { report: QualityReport; fixed: string[] | null; canFix: boolean; onFix: () => void; onClose: () => void }) {
  const groups = [...new Set(report.checks.map((c) => c.group))];
  const designIssues = report.checks.filter((c) => c.status !== "pass" && c.group !== "Before you publish").length;
  return (
    <div className="flex max-h-[85vh] flex-col">
      <div className="flex items-start gap-4 border-b border-line p-6">
        <div className="relative flex size-14 shrink-0 items-center justify-center">
          <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90"><circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3" className="text-soft" />
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${(report.score / 100) * 97.4} 97.4`} className={report.score >= 90 ? "text-good" : report.score >= 70 ? "text-warn" : "text-bad"} /></svg>
          <span className="text-[15px] font-semibold tabular-nums">{report.score}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-semibold">Site check</p>
          <p className="text-[13.5px] text-ink-3">{report.passed} of {report.total} checks passed. We check design, photos, links, wording and search set-up every time your site changes.</p>
        </div>
        <button onClick={onClose} className="rounded-xl p-2 text-ink-3 hover:bg-soft" aria-label="Close"><X className="size-4" /></button>
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto p-6">
        {fixed && (
          <div className="rounded-2xl bg-good-soft p-4 text-[13px] text-good">
            <p className="font-semibold">{fixed.length ? "Fixed automatically" : "Nothing needed fixing"}</p>
            {fixed.length > 0 && <ul className="mt-1.5 list-disc space-y-0.5 pl-4">{fixed.map((f) => <li key={f}>{f}</li>)}</ul>}
            {fixed.length > 0 && <p className="mt-2 text-good/80">You can undo this with the undo button.</p>}
          </div>
        )}
        {groups.map((g) => (
          <div key={g}>
            <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-ink-3">{g}</p>
            <ul className="space-y-1.5">
              {report.checks.filter((c) => c.group === g).map((c) => (
                <li key={c.id} className="flex gap-2.5 text-[13.5px]">
                  {c.status === "pass" ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-good" /> : c.status === "warn" ? <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" /> : <CircleX className="mt-0.5 size-4 shrink-0 text-bad" />}
                  <span><span className={c.status === "pass" ? "text-ink-2" : "font-medium"}>{c.label}</span>{c.detail && <span className="block text-[12.5px] text-ink-3">{c.detail}</span>}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 border-t border-line p-4">
        <p className="flex-1 text-[12.5px] text-ink-3">{designIssues ? `${designIssues} design issue${designIssues === 1 ? "" : "s"} can be fixed automatically.` : "Design checks all pass."}</p>
        {canFix && <button onClick={onFix} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-[13.5px] font-semibold text-white hover:bg-accent-ink"><Wand2 className="size-4" />Fix automatically</button>}
        <button onClick={onClose} className="h-10 rounded-xl border border-line-2 px-4 text-[13.5px] font-medium hover:bg-soft">Done</button>
      </div>
    </div>
  );
}

const AI_IDEAS: { text: string; icon: typeof Sparkles }[] = [
  { text: "Make the homepage more premium", icon: Wand2 },
  { text: "Change the colours to black and gold", icon: Palette },
  { text: "Rewrite the headline", icon: Type },
  { text: "Replace the hero image", icon: ImageIcon },
  { text: "Add a pricing section", icon: Plus },
  { text: "Add customer testimonials", icon: Sparkles },
];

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
        setMessages((m) => [...m, { role: "ai", text: live ? "I didn't find anything to change for that request." : "In demo mode I couldn't match that to a change. Try one of the ideas above, or add a Claude API key to unlock free-form editing." }]);
      } else {
        onProposal({ doc: json.doc, changes: json.changes });
        setMessages((m) => [...m, { role: "ai", text: "Done. Take a look at the page, then keep or discard.", changes: json.changes }]);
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
        {messages.length === 0 && (
          <div className="animate-fade-up">
            <p className="text-[17px] font-semibold tracking-tight">What would you like to change?</p>
            <p className="mt-1 text-[13px] text-ink-3">Ask in plain English. You&apos;ll see a preview on the <strong className="font-medium text-ink-2">{pageTitle}</strong> page before anything is kept.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {AI_IDEAS.map((idea, i) => (
                <button key={idea.text} disabled={!canEdit || busy || !!proposal} onClick={() => send(idea.text)}
                  className="group flex flex-col items-start gap-2 rounded-2xl border border-line bg-white p-3 text-left text-[12.5px] font-medium leading-snug text-ink-2 transition hover:-translate-y-0.5 hover:border-accent/30 hover:text-ink hover:shadow-[0_10px_24px_-12px_rgba(79,63,240,.45)] disabled:opacity-50 animate-build-in"
                  style={{ animationDelay: `${i * 50}ms` }}>
                  <span className="flex size-7 items-center justify-center rounded-lg bg-soft text-ink-3 transition group-hover:bg-accent-soft group-hover:text-accent"><idea.icon className="size-3.5" /></span>
                  {idea.text}
                </button>
              ))}
            </div>
            {!live && <p className="mt-4 rounded-xl bg-warn-soft px-3 py-2.5 text-[12px] leading-snug text-warn">Demo mode understands common requests like colours, style, new sections and pages, and headlines. Add a Claude API key for anything you can think of.</p>}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={cn("max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[13.5px] animate-fade-up", m.role === "user" ? "ml-auto rounded-br-md bg-ink text-white" : m.error ? "rounded-bl-md bg-bad-soft text-bad" : "rounded-bl-md bg-soft")}>
            <p>{m.text}</p>
            {m.changes && <ul className="mt-2 space-y-1.5">{m.changes.map((c, j) => <li key={j} className="flex gap-1.5 text-[13px]"><Check className="mt-0.5 size-3.5 shrink-0 text-good" />{c}</li>)}</ul>}
          </div>
        ))}
        {busy && (
          <div className="flex w-fit items-center gap-2.5 rounded-2xl rounded-bl-md bg-soft px-3.5 py-2.5 text-[13px] text-ink-2">
            <span className="flex gap-1">{[0, 1, 2].map((d) => <span key={d} className="size-1.5 animate-bounce rounded-full bg-accent" style={{ animationDelay: `${d * 120}ms` }} />)}</span>
            {live ? "Working on it… this can take up to a minute." : "Working on it…"}
          </div>
        )}
        {proposal && !busy && (
          <div className="grid grid-cols-2 gap-2 animate-fade-up">
            <button onClick={() => onProposal(null)} className="h-10 rounded-xl border border-line-2 text-[13px] font-medium hover:bg-soft">Discard</button>
            <button onClick={onApply} className="h-10 rounded-xl bg-accent text-[13px] font-semibold text-white hover:bg-accent-ink">Keep changes</button>
          </div>
        )}
        {messages.length > 0 && !busy && !proposal && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {AI_IDEAS.slice(0, 4).map((idea) => <button key={idea.text} disabled={!canEdit} onClick={() => send(idea.text)} className="rounded-full border border-line px-2.5 py-1 text-[11.5px] text-ink-2 hover:border-accent/40 hover:text-accent">{idea.text}</button>)}
          </div>
        )}
        <div ref={endRef} />
      </div>
      <div className="p-3 pt-0">
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-end gap-2 rounded-2xl border border-line-2 bg-white p-1.5 transition focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/15">
          <textarea value={text} onChange={(e) => setText(e.target.value)} disabled={!canEdit || busy || !!proposal} rows={2} maxLength={2000} aria-label="Tell the AI what to change"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }}
            placeholder={proposal ? "Keep or discard the preview first" : "Describe a change…"}
            className="min-h-[44px] flex-1 resize-none bg-transparent px-2 py-1.5 text-[14px] outline-none placeholder:text-ink-3" />
          <button type="submit" disabled={!canEdit || busy || !text.trim() || !!proposal} className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-[#8b5cf6] text-white transition hover:opacity-90 disabled:from-ink/20 disabled:to-ink/20" aria-label="Send"><ArrowUp className="size-4" /></button>
        </form>
      </div>
    </div>
  );
}
