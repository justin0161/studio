"use client";

import { CaspaHelper } from "@/components/helper/CaspaHelper";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUp, Check, ChevronDown, Copy, Eye, FileText, History, ImageIcon, Loader2, Monitor, MousePointerClick,
  Palette, Plus, Redo2, Rocket, Smartphone, Sparkles, Tablet, Trash2, Undo2, X, ExternalLink, CloudOff, Wand2, Type, PartyPopper,
  ShieldCheck, AlertTriangle, CircleCheck, CircleX, Globe, ArrowUpRight, Server, ChevronLeft, ChevronRight, Layers, Maximize2, Scan,
} from "lucide-react";
import { AiChat, useAiChat, type ChatTarget, type Proposal } from "./AiChat";
import { SECTION_ICON, sectionSummary } from "./sectionMeta";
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
/** The width each device is laid out at. The canvas is then scaled to fit the space between the panels. */
const DEVICE_WIDTH: Record<Device, number> = { desktop: 1280, tablet: 820, mobile: 390 };

/** Three columns (tools, page, AI) need a wide screen; below this the tools and AI share one panel. */
const WIDE = "(min-width: 1360px)";
const subscribeWide = (cb: () => void) => { const mq = window.matchMedia(WIDE); mq.addEventListener("change", cb); return () => mq.removeEventListener("change", cb); };
function useWide() {
  return useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false);
}

type Leaf = { path: (string | number)[]; value: string };
/** Every piece of text in a section's content, with where it lives, so text clicked on the page can be found again. */
function textLeaves(v: unknown, path: (string | number)[] = [], out: Leaf[] = []): Leaf[] {
  if (typeof v === "string") { if (v.trim()) out.push({ path, value: v }); }
  else if (Array.isArray(v)) v.forEach((x, i) => textLeaves(x, [...path, i], out));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) textLeaves(x, [...path, k], out);
  return out;
}
const squash = (t: string) => t.replace(/\s+/g, " ").trim();
const isUrl = (t: string) => /^(https?:)?\/\/|^\//.test(t);
const urlBase = (t: string) => t.split("?")[0].replace(/^https?:/, "");
function setIn(obj: unknown, path: (string | number)[], value: unknown) {
  let o = obj as Record<string | number, unknown>;
  for (const k of path.slice(0, -1)) o = o[k] as Record<string | number, unknown>;
  o[path[path.length - 1]] = value;
}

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
  const colours = ["#5043c0", "#8c84d6", "#16140f", "#f5b041", "#0f8a5f", "#e8e4da"];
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
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [compare, setCompare] = useState(false);
  const [decided, setDecided] = useState<Record<string, { before: SiteDoc; after: SiteDoc }>>({});
  const chat = useAiChat(site.id);
  const composer = useRef<HTMLTextAreaElement>(null);
  const wide = useWide();
  const [fit, setFit] = useState(true);
  const [avail, setAvail] = useState(0);
  const [remount, setRemount] = useState<Record<string, number>>({});
  const [imageEdit, setImageEdit] = useState<{ sectionId: string; path: (string | number)[]; value: string } | null>(null);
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
  const shown = proposal && !compare ? proposal.doc : doc;
  const page: Page = shown.pages.find((p) => p.id === pageId) ?? shown.pages[0];
  const section = page.sections.find((s) => s.id === selected) ?? null;
  const fieldCtx: FieldCtx = useMemo(() => ({ workspaceId: site.workspaceId, siteId: site.id, pageSlugs: doc.pages.map((p) => ({ slug: p.slug, title: p.title })) }), [site, doc.pages]);

  // Drop ?new=1 so a refresh doesn't show the welcome again.
  useEffect(() => { if (isNew) window.history.replaceState(null, "", `/editor/${site.id}`); }, [isNew, site.id]);

  const openTab = (t: Tab) => { setTab(t); setSheet(true); };
  /** Put the cursor in the AI chat, opening it first on smaller screens. */
  const askAi = () => {
    if (!wide) { setTab("ai"); setSheet(window.matchMedia("(max-width: 1023px)").matches); }
    setTimeout(() => composer.current?.focus(), 60);
  };
  const chatTarget: ChatTarget = section && !proposal ? { id: section.id, type: section.type, label: SECTION_LIBRARY[section.type].label } : null;

  // ------------------------------------------------------------ AI proposals
  const keepProposal = () => {
    if (!proposal) return;
    const p = proposal, before = doc;
    commit(p.doc);
    setDecided((d) => ({ ...d, [p.msgId]: { before, after: p.doc } }));
    chat.mark(p.msgId, "kept");
    setProposal(null); setCompare(false);
    if (!p.doc.pages.some((x) => x.id === pageId)) setPageId(p.doc.pages[0].id);
    // Every kept AI change becomes a version you can go back to.
    if (canEdit) saveDraft(site.id, p.doc, "AI changes", true).then((r) => { if (r.ok) setSavedDoc(p.doc); });
  };
  const discardProposal = () => { if (proposal) chat.mark(proposal.msgId, "discarded"); setProposal(null); setCompare(false); };
  const revertAi = (msgId: string) => {
    const d = decided[msgId];
    if (!d || doc !== d.after) return;
    commit(d.before);
    chat.mark(msgId, "reverted");
    if (!d.before.pages.some((x) => x.id === pageId)) setPageId(d.before.pages[0].id);
  };
  /** Select a section from the outline and bring it into view on the page. */
  const focusSection = (id: string) => {
    setSelected(id); setTab("edit");
    requestAnimationFrame(() => document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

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

  // ------------------------------------------------------------ inline editing
  /** Double-click text on the page to type straight into it; double-click a photo to swap it. */
  const onCanvasDoubleClick = (e: React.MouseEvent, s: Section) => {
    if (!canEdit || proposal) return;
    const hit = e.target as HTMLElement;
    const wrapper = e.currentTarget as HTMLElement;
    if (hit.tagName === "IMG") {
      const src = urlBase((hit as HTMLImageElement).getAttribute("src") ?? "");
      const leaf = textLeaves(s.props).find((l) => isUrl(l.value) && (urlBase(l.value) === src || src.includes(urlBase(l.value))));
      if (leaf) { e.preventDefault(); setImageEdit({ sectionId: s.id, path: leaf.path, value: leaf.value }); }
      return;
    }
    const leaves = textLeaves(s.props).filter((l) => !isUrl(l.value));
    let el: HTMLElement | null = hit;
    for (let depth = 0; el && el !== wrapper && depth < 4; depth++, el = el.parentElement) {
      const text = squash(el.textContent ?? "");
      const leaf = text && leaves.find((l) => squash(l.value) === text);
      if (leaf) { e.preventDefault(); startInlineEdit(el, s.id, leaf); return; }
    }
  };
  const startInlineEdit = (el: HTMLElement, sectionId: string, leaf: Leaf) => {
    const original = el.textContent ?? "";
    try { el.contentEditable = "plaintext-only"; } catch { el.contentEditable = "true"; }
    el.classList.add("inline-editing");
    el.spellcheck = true;
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel?.removeAllRanges(); sel?.addRange(range);
    let done = false;
    const finish = (save: boolean) => {
      if (done) return;
      done = true;
      el.removeEventListener("keydown", onKey); el.removeEventListener("blur", onBlur);
      const next = (el.textContent ?? "").replace(/\s+/g, " ").trim();
      el.removeAttribute("contenteditable"); el.classList.remove("inline-editing");
      if (save && next && next !== squash(original)) updateSection(sectionId, (sec) => setIn(sec.props, leaf.path, next));
      // Draw the section afresh from the document, so the page never keeps typed-over markup.
      setRemount((r) => ({ ...r, [sectionId]: (r[sectionId] ?? 0) + 1 }));
    };
    const onKey = (ev: KeyboardEvent) => {
      ev.stopPropagation();
      if (ev.key === "Enter") { ev.preventDefault(); finish(true); }
      else if (ev.key === "Escape") { ev.preventDefault(); finish(false); }
    };
    const onBlur = () => finish(true);
    el.addEventListener("keydown", onKey);
    el.addEventListener("blur", onBlur);
  };

  // ------------------------------------------------------------ canvas size
  const mainRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setAvail(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const baseWidth = DEVICE_WIDTH[device];
  const scale = !avail || !fit ? 1 : Math.min(1, avail / baseWidth);
  const unzoom = scale < 1 ? ({ zoom: 1 / scale } as React.CSSProperties) : undefined;
  const firstOffset = Math.round(88 * scale);

  const canvas = (
    <div className={cn("mx-auto shrink-0 overflow-hidden bg-white shadow-[0_0_0_1px_rgba(0,0,0,.06),0_30px_80px_-30px_rgba(21,17,51,.35)]", device === "desktop" ? "rounded-xl" : "rounded-[28px] ring-[6px] ring-ink")}
      style={{ width: baseWidth * scale }}>
      {device === "desktop" && (
        <div className="flex items-center gap-1.5 border-b border-black/5 bg-soft px-3.5 py-2">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ms-3 flex-1 truncate rounded-md bg-white px-2.5 py-0.5 text-center text-[11px] text-ink-3">/s/{site.slug}{page.slug ? "/" + page.slug : ""}</span>
        </div>
      )}
      <div onClickCapture={onCanvasClick} style={{ width: baseWidth, zoom: scale }}>
        <SiteShell doc={shown} page={page} ctx={ctx} showBranding={showBranding}>
          {page.sections.map((s, i) => (
            <div key={s.id} id={`sec-${s.id}`} onClick={() => { if (!proposal) { setSelected(s.id); if (wide || tab !== "ai") setTab("edit"); } }}
              onDoubleClick={(e) => onCanvasDoubleClick(e, s)}
              className={cn("group/sec relative scroll-mt-4", !proposal && "cursor-pointer", selected === s.id && !proposal ? "outline-[3px] -outline-offset-[3px] outline-accent" : !proposal && "hover:outline-2 hover:-outline-offset-2 hover:outline-accent/40")}>
              <SectionView key={remount[s.id] ?? 0} section={s} ctx={ctx} />
              {!proposal && canEdit && (
                <>
                  {/* Section label and tools, drawn at screen size however far the page is zoomed out. The first section sits under the site's menu, so they drop below it. */}
                  <span className={cn("pointer-events-none absolute start-3 z-20 items-center gap-1.5 rounded-lg bg-accent px-2 py-1 text-[11.5px] font-semibold text-white shadow-lg", selected === s.id ? "flex" : "hidden group-hover/sec:flex")}
                    style={{ ...unzoom, top: i === 0 ? firstOffset : 12 }}>
                    {(() => { const I = SECTION_ICON[s.type].icon; return <I className="size-3.5" />; })()}{SECTION_LIBRARY[s.type].label}
                    {selected === s.id && <span className="font-normal text-white/75">· double-click text to edit</span>}
                  </span>
                  <div className={cn("absolute end-3 z-20 items-center gap-0.5 rounded-xl bg-ink/95 p-1 text-white shadow-xl backdrop-blur", selected === s.id ? "flex" : "hidden group-hover/sec:flex")} onClick={(e) => e.stopPropagation()}
                    style={{ ...unzoom, top: i === 0 ? firstOffset : 12 }}>
                    <button className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-br from-accent to-[#8c84d6] px-2 py-1.5 text-[12px] font-semibold hover:opacity-90" onClick={() => { setSelected(s.id); askAi(); }} title="Ask AI to change this section"><Sparkles className="size-3.5" />Ask AI</button>
                    <span className="mx-0.5 h-4 w-px bg-white/15" />
                    <button className="rounded-lg p-1.5 hover:bg-white/15 disabled:opacity-30" disabled={i === 0} onClick={() => moveSection(i, i - 1)} title="Move up" aria-label="Move section up"><ArrowUp className="size-3.5" /></button>
                    <button className="rounded-lg p-1.5 hover:bg-white/15 disabled:opacity-30" disabled={i === page.sections.length - 1} onClick={() => moveSection(i, i + 1)} title="Move down" aria-label="Move section down"><ArrowDown className="size-3.5" /></button>
                    <button className="rounded-lg p-1.5 hover:bg-white/15" onClick={() => duplicateSection(s.id)} title="Duplicate" aria-label="Duplicate section"><Copy className="size-3.5" /></button>
                    <button className="rounded-lg p-1.5 hover:bg-white/15 hover:text-red-300" onClick={() => removeSection(s.id)} title="Delete" aria-label="Delete section"><Trash2 className="size-3.5" /></button>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); setAdding(i + 1); }} style={unzoom} className="absolute -bottom-4 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-[12px] font-semibold text-white shadow-[0_8px_20px_-6px_rgba(80,67,192,.7)] group-hover/sec:flex">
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
    { id: "edit", label: "Edit", icon: Layers },
    { id: "pages", label: "Pages", icon: FileText },
    { id: "design", label: "Design", icon: Palette },
  ];
  const aiChat = (
    <AiChat chat={chat} live={live} canEdit={canEdit} doc={doc} pageId={pageId} pageTitle={page.title}
      target={chatTarget} onClearTarget={() => setSelected(null)}
      proposal={proposal} compare={compare} onCompare={setCompare} onProposal={(p) => { setProposal(p); setCompare(false); }}
      onKeep={keepProposal} onDiscard={discardProposal} onRevert={revertAi} canRevert={(id) => decided[id]?.after === doc}
      composerRef={composer} />
  );
  const toolTab: Tab = wide && tab === "ai" ? "edit" : tab;
  const tabBar = (list: typeof TABS) => (
    <div className="p-3 pb-0">
      <div className={cn("grid gap-1 rounded-2xl bg-soft p-1", list.length === 4 ? "grid-cols-4" : "grid-cols-3")}>
        {list.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={cn("flex items-center justify-center gap-1.5 rounded-xl py-2 text-[13px] font-medium transition",
              toolTab === t.id ? (t.id === "ai" ? "bg-gradient-to-br from-accent to-[#8c84d6] text-white shadow-[0_4px_12px_-4px_rgba(80,67,192,.6)]" : "bg-white text-ink shadow-sm") : "text-ink-3 hover:text-ink")}>
            <t.icon className="size-3.5" />{t.id === "edit" && wide ? "Layers" : t.label}
          </button>
        ))}
      </div>
    </div>
  );
  const tools = (
    <>
      <div className={cn("min-h-0 flex-1 overflow-y-auto", toolTab !== "edit" && "hidden")}>
        {section ? (
          <SectionInspector key={section.id} section={section} ctx={fieldCtx} disabled={!canEdit || !!proposal} onDone={() => setSelected(null)}
            index={page.sections.findIndex((x) => x.id === section.id)} count={page.sections.length}
            onMove={(d) => { const i = page.sections.findIndex((x) => x.id === section.id); moveSection(i, i + d); }}
            onDuplicate={() => duplicateSection(section.id)} onDelete={() => removeSection(section.id)} onAskAi={askAi}
            onProps={(key, v) => updateSection(section.id, (s) => { (s.props as Record<string, unknown>)[key] = v; }, `${section.id}.${key}`)}
            onStyle={(key, v) => updateSection(section.id, (s) => { (s.style as Record<string, unknown>)[key] = v; })} />
        ) : (
          <Outline page={page} canEdit={canEdit && !proposal} onPick={focusSection} onAdd={(at) => setAdding(at)}
            onMove={(from, to) => moveSection(from, to)} pages={doc.pages} onPage={(id) => { setPageId(id); setSelected(null); }} />
        )}
      </div>
      <div className={cn("min-h-0 flex-1 overflow-y-auto p-4", toolTab !== "pages" && "hidden")}>
        <PagesPanel doc={doc} pageId={pageId} setPageId={(id) => { setPageId(id); setSelected(null); }} commit={commit} canEdit={canEdit && !proposal} />
      </div>
      <div className={cn("min-h-0 flex-1 overflow-y-auto p-4", toolTab !== "design" && "hidden")}>
        <DesignPanel doc={doc} commit={commit} canEdit={canEdit && !proposal} fieldCtx={fieldCtx} />
      </div>
    </>
  );
  /** On narrower screens the AI and the tools share one tabbed panel. */
  const panel = (
    <div className="flex h-full flex-col">
      {tabBar(TABS)}
      <div className={cn("mt-3 min-h-0 flex-1 flex-col border-t border-line", toolTab === "ai" ? "flex" : "hidden")}>{aiChat}</div>
      {tools}
    </div>
  );
  /** On wide screens: tools on the left, the AI always open on the right. */
  const toolPanel = (
    <div className="flex h-full flex-col">
      {tabBar(TABS.filter((t) => t.id !== "ai"))}
      <div className="mt-3 flex min-h-0 flex-1 flex-col border-t border-line">{tools}</div>
    </div>
  );

  const saveText = saveState === "saving" ? "Saving…" : saveState === "error" ? `Not saved: ${saveError}` : dirty ? "Unsaved changes" : "Saved";
  const iconBtn = "size-9 items-center justify-center rounded-xl text-ink-2 transition hover:bg-soft hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="flex h-dvh flex-col overflow-clip bg-[#eeeef1]">
      {/* top bar */}
      <header className="relative z-30 flex h-16 shrink-0 items-center gap-2 border-b border-line bg-panel px-2 sm:px-4">
        <Link href="/app" className={cn(iconBtn, "inline-flex")} title="Back to your websites" aria-label="Back to your websites"><ArrowLeft className="size-[18px]" /></Link>
        <div className="min-w-0 ps-1">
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

        <div className="mx-auto hidden items-center gap-2 px-2 lg:flex">
          <div className="relative">
            <button onClick={() => setPageMenu((o) => !o)} className="inline-flex h-9 items-center gap-2 rounded-xl border border-line-2 bg-panel ps-3 pe-2.5 text-[13px] font-medium hover:bg-soft" aria-expanded={pageMenu}>
              <FileText className="size-3.5 text-ink-3" />{page.title}<ChevronDown className="size-3.5 text-ink-3" />
            </button>
            {pageMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setPageMenu(false)} />
                <div className="absolute start-0 z-50 mt-2 w-56 rounded-2xl border border-line bg-panel p-1.5 shadow-xl animate-fade-up">
                  {doc.pages.map((p) => (
                    <button key={p.id} onClick={() => { setPageId(p.id); setSelected(null); setPageMenu(false); }} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-[13px] hover:bg-soft">
                      <span className="truncate">{p.title}</span>{p.id === pageId && <Check className="size-3.5 text-accent" />}
                    </button>
                  ))}
                  {canEdit && <button onClick={() => { setPageMenu(false); setTab("pages"); }} className="mt-1 flex w-full items-center gap-2 border-t border-line px-3 pb-1.5 pt-2.5 text-start text-[13px] text-ink-2 hover:text-ink"><Plus className="size-3.5" />Add or manage pages</button>}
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

        <div className="ms-auto flex items-center gap-1 lg:ms-0">
          <div className="hidden items-center rounded-xl bg-soft p-0.5 sm:flex">
            <button onClick={undo} disabled={!canUndo || !!proposal} className={cn(iconBtn, "inline-flex size-8 rounded-[10px] hover:bg-panel")} title="Undo (Ctrl+Z)" aria-label="Undo"><Undo2 className="size-4" /></button>
            <button onClick={redo} disabled={!canRedo || !!proposal} className={cn(iconBtn, "inline-flex size-8 rounded-[10px] hover:bg-panel")} title="Redo (Ctrl+Shift+Z)" aria-label="Redo"><Redo2 className="size-4" /></button>
            <span className="mx-0.5 h-4 w-px bg-line-2" />
            <button onClick={() => setHistoryOpen(true)} className={cn(iconBtn, "inline-flex size-8 rounded-[10px] hover:bg-panel")} title="Version history" aria-label="Version history"><History className="size-4" /></button>
            <Link href={`/app/hosting/${site.id}`} className={cn(iconBtn, "inline-flex size-8 rounded-[10px] hover:bg-panel")} title="Hosting & domain" aria-label="Hosting and domain"><Server className="size-4" /></Link>
          </div>
          <button onClick={() => { setAutoFixed(null); setCheckOpen(true); }} title="Site check"
            className={cn("ms-1 hidden h-10 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium transition lg:inline-flex",
              designIssues.length ? "bg-warn-soft text-warn hover:brightness-95" : "text-ink-2 hover:bg-soft")}>
            {designIssues.length ? <AlertTriangle className="size-4" /> : <ShieldCheck className="size-4 text-good" />}
            Site check <span className="tabular-nums text-ink-3">{report.passed}/{report.total}</span>
          </button>
          <a href={previewHref} target="_blank" rel="noopener" onClick={openPreview} className="ms-1 hidden h-10 items-center gap-1.5 rounded-xl border border-line-2 px-3.5 text-[13.5px] font-medium hover:bg-soft sm:inline-flex"><Eye className="size-4" />Preview</a>
          <button onClick={publish} disabled={!canEdit || pending || !!proposal}
            className="ms-1 inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-accent px-4 text-[13.5px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(80,67,192,.7)] transition hover:bg-accent-ink disabled:opacity-50">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />}{status === "published" ? <><span className="sm:hidden">Update</span><span className="hidden sm:inline">Update site</span></> : "Publish"}
          </button>
        </div>
      </header>

      {!canEdit && <div className="bg-warn-soft px-4 py-1.5 text-center text-xs text-warn">You have view-only access to this workspace.</div>}

      <div className="relative flex min-h-0 flex-1">
        {wide && <aside className="w-[312px] shrink-0 border-e border-line bg-panel">{toolPanel}</aside>}
        <main className="relative min-w-0 flex-1 overflow-auto bg-[radial-gradient(rgba(9,9,11,.07)_1px,transparent_1px)] bg-[size:18px_18px] px-3 pb-24 pt-4 sm:px-8 sm:pt-6 lg:pb-10" ref={mainRef} onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
          {proposal && (
            <div className="sticky top-0 z-40 mx-auto mb-4 flex max-w-2xl flex-wrap items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-white shadow-[0_20px_50px_-15px_rgba(0,0,0,.5)] animate-fade-up">
              <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-[#8c84d6]"><Sparkles className="size-4" /></span>
              <span className="min-w-0 flex-1"><span className="block font-medium">{compare ? "Showing your page before" : "Previewing AI changes"}</span><span className="block truncate text-[12px] text-white/60">{proposal.changes.length} change{proposal.changes.length === 1 ? "" : "s"} · {proposal.changes[0]}</span></span>
              <div className="flex items-center rounded-xl bg-white/10 p-0.5 text-[12.5px] font-medium">
                <button onClick={() => setCompare(true)} aria-pressed={compare} className={cn("rounded-[10px] px-2.5 py-1", compare ? "bg-white text-ink" : "text-white/70 hover:text-white")}>Before</button>
                <button onClick={() => setCompare(false)} aria-pressed={!compare} className={cn("rounded-[10px] px-2.5 py-1", !compare ? "bg-white text-ink" : "text-white/70 hover:text-white")}>After</button>
              </div>
              <button onClick={discardProposal} className="rounded-xl px-3 py-1.5 text-[13px] font-medium text-white/70 hover:bg-white/10 hover:text-white">Discard</button>
              <button onClick={keepProposal} className="rounded-xl bg-white px-3.5 py-1.5 text-[13px] font-semibold text-ink hover:bg-white/90">Keep changes</button>
            </div>
          )}
          {canvas}
          {(scale < 1 || !fit) && (
            <div className="pointer-events-none sticky bottom-0 z-30 -mb-6 hidden justify-end pt-3 lg:flex">
              <button onClick={() => setFit((f) => !f)} title={fit ? "Show the page at full size" : "Fit the page to the screen"}
                className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-panel/95 px-3 text-[12.5px] font-medium tabular-nums text-ink-2 shadow-lg backdrop-blur hover:text-ink">
                {fit ? <><Scan className="size-3.5" />{Math.round(scale * 100)}% · Fit</> : <><Maximize2 className="size-3.5" />100% · Full size</>}
              </button>
            </div>
          )}
        </main>
        {wide ? <aside className="w-[400px] shrink-0 border-s border-line bg-panel">{aiChat}</aside>
          : <aside className="hidden w-[380px] shrink-0 border-s border-line bg-panel lg:block">{panel}</aside>}

        {/* phones and tablets: a bottom bar that opens the same panel as a sheet */}
        <div className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-4 gap-1 rounded-2xl bg-ink p-1.5 shadow-2xl lg:hidden">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => openTab(t.id)} className={cn("flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium", t.id === "ai" ? "bg-gradient-to-br from-accent to-[#8c84d6] text-white" : "text-white/75")}>
              <t.icon className="size-4" />{t.label}
            </button>
          ))}
        </div>
        {sheet && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-ink/30" onClick={() => setSheet(false)} />
            <div className="absolute inset-x-0 bottom-0 h-[78dvh] rounded-t-[24px] bg-panel shadow-2xl animate-fade-up">
              <button onClick={() => setSheet(false)} className="absolute -top-12 end-3 rounded-full bg-panel p-2 shadow-lg" aria-label="Close"><X className="size-4" /></button>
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
              <button key={t} onClick={() => addSection(t, adding)} className="group flex items-start gap-3 rounded-2xl border border-line p-3.5 text-start transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-[0_12px_30px_-14px_rgba(80,67,192,.4)]">
                {(() => { const m = SECTION_ICON[t]; return <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[10px]", m.tint)}><m.icon className="size-[18px]" /></span>; })()}
                <span>
                  <span className="block text-[14px] font-semibold group-hover:text-accent">{SECTION_LIBRARY[t].label}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-3">{SECTION_LIBRARY[t].description}</span>
                </span>
              </button>
            ))}
          </div>
        </Modal>
      )}

      {imageEdit && (
        <Modal onClose={() => setImageEdit(null)} className="max-w-md p-5">
          <div className="mb-4 flex items-center justify-between"><p className="flex items-center gap-2 text-lg font-semibold"><ImageIcon className="size-5 text-accent" />Change this photo</p><button onClick={() => setImageEdit(null)} className={cn(iconBtn, "inline-flex")} aria-label="Close"><X className="size-4" /></button></div>
          <FieldEditor field={{ key: "image", label: "Photo", kind: "image" }} value={imageEdit.value} ctx={fieldCtx}
            onChange={(v) => { const value = String(v); updateSection(imageEdit.sectionId, (sec) => setIn(sec.props, imageEdit.path, value)); setImageEdit({ ...imageEdit, value }); }} />
          <button onClick={() => setImageEdit(null)} className="mt-5 h-11 w-full rounded-xl bg-ink text-sm font-semibold text-white hover:bg-black">Done</button>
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
            <div className="relative bg-gradient-to-br from-[#14120e] via-accent to-[#8c84d6] px-7 pb-7 pt-9 text-white">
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
                { icon: Type, title: "Double-click any text or photo to edit it", text: "Type straight onto the page, or use the panel.", go: () => { setTab("edit"); setWelcome(false); } },
                { icon: Rocket, title: "Publish when you're happy", text: "Your site goes live straight away with HTTPS.", go: () => setWelcome(false) },
              ].map((x, i) => (
                <button key={x.title} onClick={x.go} className="flex w-full items-center gap-3.5 rounded-2xl p-3 text-start transition hover:bg-soft animate-build-in" style={{ animationDelay: `${200 + i * 90}ms` }}>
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
            <div className="mt-5 flex items-center gap-2 rounded-2xl bg-soft p-1.5 ps-4">
              <a href={published} target="_blank" rel="noopener" className="min-w-0 flex-1 truncate text-start text-[13px] font-medium text-accent hover:underline">{typeof window !== "undefined" ? window.location.origin : ""}{published}</a>
              <button onClick={async () => { try { await navigator.clipboard.writeText(window.location.origin + published); setCopied(true); } catch { setCopied(false); } }}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 text-[13px] font-medium shadow-sm hover:bg-white/80">
                {copied ? <><Check className="size-3.5 text-good" />Copied</> : <><Copy className="size-3.5" />Copy</>}
              </button>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <button onClick={() => setPublished(null)} className="h-11 rounded-xl border border-line-2 text-sm font-medium hover:bg-soft">Keep editing</button>
              <a href={published} target="_blank" rel="noopener" className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-ink text-sm font-semibold text-white hover:bg-black"><ExternalLink className="size-4" />Visit site</a>
            </div>
            <Link href={`/app/hosting/${site.id}?tab=domains`} className="mt-3 flex items-center justify-between rounded-2xl border border-line p-3.5 text-start transition hover:border-accent/40 hover:bg-accent-soft/40">
              <span className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-accent-soft text-accent"><Globe className="size-4" /></span><span><span className="block text-[14px] font-semibold">Use your own domain</span><span className="block text-[12.5px] text-ink-3">Connect it and manage hosting</span></span></span>
              <ArrowUpRight className="size-4 text-ink-3" />
            </Link>
            <button className="mt-5 inline-flex items-center gap-1 text-xs text-ink-3 hover:text-bad" onClick={() => start(async () => { const r = await unpublishSite(site.id); if (r.ok) { setStatus("draft"); setPublished(null); } })}><CloudOff className="size-3" />Take it offline</button>
          </div>
        </Modal>
      )}
      <CaspaHelper aiLive={live} placement="editor" />
    </div>
  );
}

// ================================================================== panels

function PagesPanel({ doc, pageId, setPageId, commit, canEdit }: { doc: SiteDoc; pageId: string; setPageId: (id: string) => void; commit: (fn: (d: SiteDoc) => SiteDoc, key?: string) => void; canEdit: boolean }) {
  const current = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0];
  const input = "w-full rounded-[10px] border border-line-2 bg-panel px-3 py-2 text-[13.5px] outline-none transition focus:border-accent focus:ring-3 focus:ring-accent/15";
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const addPage = () => {
    const t = title.trim();
    if (!t) return;
    let slug = slugify(t, 40) || "page";
    while (doc.pages.some((p) => p.slug === slug)) slug += "-2";
    const p: Page = { id: newId("p"), slug, title: t.slice(0, 60), seo: { title: "", description: "" }, sections: [createSection("hero", { eyebrow: "", heading: t, subheading: "", image: "", layout: "centered", secondaryCta: { label: "", href: "#" } }, { tone: "muted" }), createSection("textImage")] };
    commit((d) => { d.pages.push(p); return d; });
    setPageId(p.id); setTitle(""); setAdding(false);
  };
  const upd = (fn: (p: Page) => void, key?: string) => commit((d) => { const p = d.pages.find((x) => x.id === current.id); if (p) fn(p); return d; }, key);
  return (
    <div className="space-y-3">
      <p className="px-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">{doc.pages.length} page{doc.pages.length === 1 ? "" : "s"} in your menu</p>
      <ul className="space-y-1.5">
        {doc.pages.map((p, i) => (
          <li key={p.id} className="group relative">
            <button onClick={() => setPageId(p.id)} className={cn("flex w-full items-center gap-3 rounded-xl border p-2.5 pe-10 text-start transition", p.id === pageId ? "border-accent bg-accent-soft/50 ring-2 ring-accent/15" : "border-line bg-panel hover:border-accent/40")}>
              <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[10px]", p.id === pageId ? "bg-accent text-white" : "bg-soft text-ink-2")}>{i === 0 ? <Globe className="size-4" /> : <FileText className="size-4" />}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold">{p.title}{i === 0 && <span className="ms-1.5 text-[11px] font-medium text-ink-3">Home page</span>}</span>
                <span className="block truncate text-[12px] text-ink-3">/{p.slug} · {p.sections.length} section{p.sections.length === 1 ? "" : "s"}</span>
              </span>
            </button>
            {canEdit && i > 1 && <button className="absolute end-2 top-1/2 hidden -translate-y-1/2 rounded-md p-1 text-ink-3 hover:bg-soft hover:text-ink group-hover:block" aria-label={`Move ${p.title} up`} title="Move up in the menu" onClick={() => commit((d) => { const [x] = d.pages.splice(i, 1); d.pages.splice(i - 1, 0, x); return d; })}><ArrowUp className="size-3.5" /></button>}
          </li>
        ))}
      </ul>
      {canEdit && (adding ? (
        <form onSubmit={(e) => { e.preventDefault(); addPage(); }} className="flex gap-1.5 rounded-xl border border-accent/40 bg-panel p-1.5">
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="Page name, e.g. Gallery" aria-label="New page name" className="min-w-0 flex-1 bg-transparent px-2 text-[13.5px] outline-none" />
          <button type="button" onClick={() => { setAdding(false); setTitle(""); }} className="rounded-lg px-2.5 text-[12.5px] text-ink-3 hover:bg-soft">Cancel</button>
          <button type="submit" disabled={!title.trim()} className="rounded-lg bg-ink px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-40">Add</button>
        </form>
      ) : (
        <button onClick={() => setAdding(true)} className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-2 py-3 text-[13px] font-medium text-ink-2 transition hover:border-accent/50 hover:bg-accent-soft/40 hover:text-accent"><Plus className="size-4" />Add a page</button>
      ))}
      <Group key={current.id} title={`“${current.title}” settings`} text="Menu name, web address and Google text" open>
        <div><p className="mb-1.5 text-[12.5px] font-medium text-ink-2">Name in the menu</p><input className={input} disabled={!canEdit} value={current.title} onChange={(e) => upd((p) => { p.title = e.target.value.slice(0, 60); }, current.id + ".title")} /></div>
        {current.slug !== "" && <div><p className="mb-1.5 text-[12.5px] font-medium text-ink-2">Web address</p><div className="flex items-center gap-1.5 text-[13px] text-ink-3">/<input className={input} disabled={!canEdit} value={current.slug} onChange={(e) => { const v = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 40); if (v && !doc.pages.some((p) => p.slug === v && p.id !== current.id)) upd((p) => { p.slug = v; }, current.id + ".slug"); }} /></div></div>}
        <div><p className="mb-1.5 text-[12.5px] font-medium text-ink-2">Title in Google</p><input className={input} disabled={!canEdit} value={current.seo.title} placeholder={`${current.title} | ${doc.brand.name}`} maxLength={70} onChange={(e) => upd((p) => { p.seo.title = e.target.value; }, current.id + ".seot")} /></div>
        <div><p className="mb-1.5 text-[12.5px] font-medium text-ink-2">Description in Google</p><textarea className={cn(input, "min-h-20")} disabled={!canEdit} value={current.seo.description} maxLength={170} onChange={(e) => upd((p) => { p.seo.description = e.target.value; }, current.id + ".seod")} /></div>
        {canEdit && current.slug !== "" && (
          <button className="inline-flex items-center gap-1.5 text-[13px] font-medium text-bad hover:underline" onClick={() => { if (confirm(`Delete the "${current.title}" page?`)) { commit((d) => { d.pages = d.pages.filter((p) => p.id !== current.id); return d; }); setPageId(doc.pages[0].id); } }}><Trash2 className="size-3.5" />Delete this page</button>
        )}
      </Group>
    </div>
  );
}

function DesignPanel({ doc, commit, canEdit, fieldCtx }: { doc: SiteDoc; commit: (fn: (d: SiteDoc) => SiteDoc, key?: string) => void; canEdit: boolean; fieldCtx: FieldCtx }) {
  const input = "w-full rounded-[10px] border border-line-2 bg-panel px-3 py-2 text-[13.5px] outline-none transition focus:border-accent focus:ring-3 focus:ring-accent/15";
  const set = (fn: (d: SiteDoc) => void, key?: string) => commit((d) => { fn(d); return d; }, key);
  const colours: [keyof SiteDoc["theme"], string][] = [["primary", "Brand colour"], ["background", "Background"], ["surface", "Soft background"], ["text", "Text"]];
  const PRESETS = [
    { name: "Indigo", primary: "#5a4fc4", background: "#ffffff", surface: "#f5f5fb", text: "#16161d" },
    { name: "Forest", primary: "#2f5d3a", background: "#fbf8f1", surface: "#f1ece0", text: "#1d2a20" },
    { name: "Noir & gold", primary: "#c6a15b", background: "#0c0c0d", surface: "#18181a", text: "#f3f1ec" },
    { name: "Coral", primary: "#e8664f", background: "#fffaf6", surface: "#fbeee8", text: "#22171a" },
    { name: "Ocean", primary: "#0e7490", background: "#ffffff", surface: "#ecf7f9", text: "#0b1f26" },
    { name: "Rose", primary: "#a45d6e", background: "#fdf8f6", surface: "#f5ebe7", text: "#2a1d21" },
  ];
  return (
    <fieldset disabled={!canEdit} className="space-y-3">
      <Group title="Brand" text="Your name, tagline and logo" open>
        <FieldEditor field={{ key: "name", label: "Business name", kind: "text" }} value={doc.brand.name} ctx={fieldCtx} onChange={(v) => set((d) => { d.brand.name = String(v); }, "brand.name")} />
        <FieldEditor field={{ key: "tagline", label: "Tagline", kind: "text" }} value={doc.brand.tagline} ctx={fieldCtx} onChange={(v) => set((d) => { d.brand.tagline = String(v); }, "brand.tagline")} />
        <FieldEditor field={{ key: "logoUrl", label: "Logo (optional)", kind: "image" }} value={doc.brand.logoUrl} ctx={fieldCtx} onChange={(v) => set((d) => { d.brand.logoUrl = String(v); }, "brand.logo")} />
      </Group>
      <Group title="Colours" text="Pick a ready-made palette or set your own" open>
        <div className="grid grid-cols-3 gap-1.5">
          {PRESETS.map((p) => {
            const on = doc.theme.primary === p.primary && doc.theme.background === p.background;
            return (
              <button key={p.name} type="button" onClick={() => set((d) => { Object.assign(d.theme, { primary: p.primary, background: p.background, surface: p.surface, text: p.text }); })}
                className={cn("rounded-xl border p-1.5 text-start transition", on ? "border-accent ring-2 ring-accent/20" : "border-line hover:border-accent/40")}>
                <div className="flex h-6 overflow-hidden rounded-lg"><span className="flex-1" style={{ background: p.background }} /><span className="flex-1" style={{ background: p.primary }} /><span className="flex-1" style={{ background: p.text }} /></div>
                <p className="mt-1 truncate text-[11.5px] font-medium text-ink-2">{p.name}</p>
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {colours.map(([k, label]) => (
            <label key={k} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line p-2 text-[12.5px] transition hover:border-ink/20">
              <input type="color" value={String(doc.theme[k])} onChange={(e) => set((d) => { (d.theme as Record<string, unknown>)[k] = e.target.value; }, "theme." + k)} className="size-7 shrink-0 cursor-pointer rounded-lg border border-line bg-transparent p-0.5" />
              <span className="min-w-0"><span className="block truncate font-medium text-ink-2">{label}</span><span className="block font-mono text-[10.5px] uppercase text-ink-3">{String(doc.theme[k])}</span></span>
            </label>
          ))}
        </div>
      </Group>
      <Group title="Fonts & corners" text="How headings, text and buttons look">
        {(["headingFont", "bodyFont"] as const).map((k) => (
          <div key={k}><p className="mb-1.5 text-[12.5px] font-medium text-ink-2">{k === "headingFont" ? "Headings" : "Body text"}</p>
            <select className={input} value={doc.theme[k]} onChange={(e) => set((d) => { d.theme[k] = e.target.value as SiteDoc["theme"]["headingFont"]; })}>
              {FONT_KEYS.map((f) => <option key={f} value={f}>{FONTS[f].label}</option>)}
            </select>
          </div>
        ))}
        <div><p className="mb-1.5 text-[12.5px] font-medium text-ink-2">Corners</p>
          <div className="grid grid-cols-4 gap-0.5 rounded-xl bg-soft p-0.5">
            {(["none", "sm", "md", "lg"] as const).map((r) => (
              <button key={r} type="button" onClick={() => set((d) => { d.theme.radius = r; })} className={cn("rounded-[9px] py-1.5 text-[12.5px] font-medium transition", doc.theme.radius === r ? "bg-panel text-ink shadow-card" : "text-ink-3 hover:text-ink")}>{{ none: "Square", sm: "Small", md: "Medium", lg: "Round" }[r]}</button>
            ))}
          </div>
        </div>
      </Group>
      <Group title="Animation" text="How your live website moves as people scroll">
        <div className="grid gap-1.5">
          {([["subtle", "Subtle", "Gentle fades as sections appear"], ["lively", "Lively", "Content glides in, cards lift on hover"], ["cinematic", "Cinematic", "Blur-in headlines, slow photo zooms, parallax"]] as const).map(([m, label, hint]) => (
            <button key={m} type="button" onClick={() => set((d) => { d.theme.motion = m; })} aria-pressed={doc.theme.motion === m}
              className={cn("flex items-start gap-2.5 rounded-xl border p-2.5 text-start transition", doc.theme.motion === m ? "border-accent/40 bg-accent-soft/50 ring-1 ring-accent/20" : "border-line hover:border-ink/20")}>
              <span className={cn("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border", doc.theme.motion === m ? "border-accent bg-accent" : "border-line-2")}>{doc.theme.motion === m && <span className="size-1.5 rounded-full bg-white" />}</span>
              <span><span className="block text-[13px] font-medium">{label}</span><span className="block text-[12px] text-ink-3">{hint}</span></span>
            </button>
          ))}
          <p className="text-[11.5px] text-ink-3">Plays on your live site and in Preview. The editor stays still so it&apos;s easy to work in.</p>
        </div>
      </Group>
      <Group title="Menu & footer" text="The button in your menu and your contact details">
        <FieldEditor field={{ key: "showCta", label: "Show button in menu", kind: "boolean" }} value={doc.nav.showCta} ctx={fieldCtx} onChange={(v) => set((d) => { d.nav.showCta = Boolean(v); })} />
        <FieldEditor field={{ key: "cta", label: "Menu button", kind: "link" }} value={doc.nav.cta} ctx={fieldCtx} onChange={(v) => set((d) => { d.nav.cta = v as SiteDoc["nav"]["cta"]; }, "nav.cta")} />
        <FieldEditor field={{ key: "email", label: "Email", kind: "text" }} value={doc.footer.email} ctx={fieldCtx} onChange={(v) => set((d) => { d.footer.email = String(v); }, "footer.email")} />
        <FieldEditor field={{ key: "phone", label: "Phone", kind: "text" }} value={doc.footer.phone} ctx={fieldCtx} onChange={(v) => set((d) => { d.footer.phone = String(v); }, "footer.phone")} />
        <FieldEditor field={{ key: "address", label: "Address", kind: "textarea" }} value={doc.footer.address} ctx={fieldCtx} onChange={(v) => set((d) => { d.footer.address = String(v); }, "footer.address")} />
      </Group>
      <Group title="Search engines" text="What Google shows for your website">
        <FieldEditor field={{ key: "title", label: "Default title", kind: "text" }} value={doc.seo.title} ctx={fieldCtx} onChange={(v) => set((d) => { d.seo.title = String(v); }, "seo.title")} />
        <FieldEditor field={{ key: "description", label: "Default description", kind: "textarea" }} value={doc.seo.description} ctx={fieldCtx} onChange={(v) => set((d) => { d.seo.description = String(v); }, "seo.desc")} />
        <Link href={`/app/apps/seo`} className="inline-flex items-center gap-1 text-[12.5px] font-medium text-accent hover:underline">Get more control with SEO Booster<ArrowUpRight className="size-3.5" /></Link>
      </Group>
    </fieldset>
  );
}

/** A collapsible card in the side panel. */
function Group({ title, text, open: initial = false, children }: { title: string; text: string; open?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(initial);
  return (
    <div className="rounded-2xl border border-line bg-panel">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-start">
        <span><span className="block text-[13.5px] font-semibold">{title}</span><span className="block text-[12px] text-ink-3">{text}</span></span>
        <ChevronDown className={cn("size-4 shrink-0 text-ink-3 transition", open && "rotate-180")} />
      </button>
      {open && <div className="space-y-3.5 border-t border-line p-3.5">{children}</div>}
    </div>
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

/** Every section on the current page, in order: the map of the page. */
function Outline({ page, pages, canEdit, onPick, onAdd, onMove, onPage }: {
  page: Page; pages: Page[]; canEdit: boolean; onPick: (id: string) => void; onAdd: (at: number) => void; onMove: (from: number, to: number) => void; onPage: (id: string) => void;
}) {
  return (
    <div className="p-4">
      <div className="mb-4 rounded-2xl bg-gradient-to-br from-accent-soft to-white p-4 ring-1 ring-inset ring-accent/10">
        <p className="flex items-center gap-2 text-[14px] font-semibold"><MousePointerClick className="size-4 text-accent" />Click any section to edit it</p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-ink-3">Pick one below or click it on the page. Double-click any text to type over it, or a photo to swap it.</p>
      </div>
      {pages.length > 1 && (
        <div className="mb-3 flex gap-1 overflow-x-auto pb-1">
          {pages.map((p) => (
            <button key={p.id} onClick={() => onPage(p.id)} className={cn("shrink-0 rounded-full px-3 py-1 text-[12.5px] font-medium transition", p.id === page.id ? "bg-ink text-white" : "bg-soft text-ink-2 hover:bg-line")}>{p.title}</button>
          ))}
        </div>
      )}
      <p className="mb-2 px-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">{page.title} page · {page.sections.length} section{page.sections.length === 1 ? "" : "s"}</p>
      <ol className="space-y-1.5">
        {page.sections.map((s, i) => {
          const m = SECTION_ICON[s.type];
          const summary = sectionSummary(s);
          return (
            <li key={s.id} className="group relative">
              <button onClick={() => onPick(s.id)} className="flex w-full items-center gap-3 rounded-xl border border-line bg-panel p-2.5 pe-16 text-start transition hover:border-accent/40 hover:shadow-[0_8px_20px_-12px_rgba(80,67,192,.45)]">
                <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[10px]", m.tint)}><m.icon className="size-[18px]" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold">{SECTION_LIBRARY[s.type].label}</span>
                  <span className="block truncate text-[12px] text-ink-3">{summary || SECTION_LIBRARY[s.type].description}</span>
                </span>
              </button>
              <span className="absolute end-2 top-1/2 flex -translate-y-1/2 items-center gap-0.5">
                {canEdit && (
                  <span className="hidden items-center gap-0.5 group-hover:flex">
                    <button aria-label="Move up" disabled={i === 0} onClick={() => onMove(i, i - 1)} className="rounded-md p-1 text-ink-3 hover:bg-soft hover:text-ink disabled:opacity-30"><ArrowUp className="size-3.5" /></button>
                    <button aria-label="Move down" disabled={i === page.sections.length - 1} onClick={() => onMove(i, i + 1)} className="rounded-md p-1 text-ink-3 hover:bg-soft hover:text-ink disabled:opacity-30"><ArrowDown className="size-3.5" /></button>
                  </span>
                )}
                <ChevronRight className="size-4 text-ink-3 group-hover:hidden" />
              </span>
            </li>
          );
        })}
      </ol>
      {canEdit && (
        <button onClick={() => onAdd(page.sections.length)} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-2 py-3 text-[13px] font-medium text-ink-2 transition hover:border-accent/50 hover:bg-accent-soft/40 hover:text-accent">
          <Plus className="size-4" />Add a section
        </button>
      )}
    </div>
  );
}

function SectionInspector({ section, ctx, onProps, onStyle, disabled, onDone, index, count, onMove, onDuplicate, onDelete, onAskAi }: {
  section: Section; ctx: FieldCtx; onProps: (k: string, v: unknown) => void; onStyle: (k: string, v: unknown) => void; disabled: boolean; onDone: () => void;
  index: number; count: number; onMove: (d: number) => void; onDuplicate: () => void; onDelete: () => void; onAskAi: () => void;
}) {
  const lib = SECTION_LIBRARY[section.type];
  const m = SECTION_ICON[section.type];
  const [styleOpen, setStyleOpen] = useState(false);
  const seg = (active: boolean) => cn("rounded-[9px] py-1.5 text-[12.5px] font-medium transition", active ? "bg-panel text-ink shadow-card" : "text-ink-3 hover:text-ink");
  const tool = "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-ink-2 transition hover:bg-soft hover:text-ink disabled:opacity-30";
  return (
    <div>
      <div className="sticky top-0 z-10 border-b border-line bg-panel/95 px-4 pb-3 pt-3 backdrop-blur">
        <button type="button" onClick={onDone} className="-ms-1 inline-flex items-center gap-1 rounded-lg px-1 py-0.5 text-[12.5px] font-medium text-ink-3 hover:text-ink"><ChevronLeft className="size-3.5" />All sections</button>
        <div className="mt-2 flex items-center gap-3">
          <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", m.tint)}><m.icon className="size-5" /></span>
          <div className="min-w-0"><p className="text-[16px] font-semibold leading-tight">{lib.label}</p><p className="truncate text-[12.5px] text-ink-3">{lib.description}</p></div>
        </div>
        {!disabled && (
          <div className="mt-3 flex items-center gap-0.5 rounded-xl bg-soft p-0.5">
            <button type="button" className={tool} disabled={index === 0} onClick={() => onMove(-1)} title="Move up"><ArrowUp className="size-3.5" /><span className="sr-only sm:not-sr-only">Up</span></button>
            <button type="button" className={tool} disabled={index === count - 1} onClick={() => onMove(1)} title="Move down"><ArrowDown className="size-3.5" /><span className="sr-only sm:not-sr-only">Down</span></button>
            <button type="button" className={tool} onClick={onDuplicate} title="Duplicate"><Copy className="size-3.5" />Copy</button>
            <button type="button" className={cn(tool, "ms-auto hover:text-bad")} onClick={() => { if (confirm(`Delete this ${lib.label.toLowerCase()} section?`)) onDelete(); }} title="Delete"><Trash2 className="size-3.5" />Delete</button>
          </div>
        )}
      </div>
      <fieldset disabled={disabled} className="space-y-5 p-4">
        <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-[#f4f2ff] to-white p-3 ring-1 ring-inset ring-accent/10">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-accent text-white"><Type className="size-4" /></span>
          <p className="min-w-0 flex-1 text-[12.5px] leading-snug text-ink-2"><span className="font-semibold text-ink">Tip:</span> double-click any text on the page to type over it, or a photo to swap it.</p>
          <button type="button" onClick={onAskAi} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2 py-1 text-[12px] font-semibold text-accent shadow-sm ring-1 ring-accent/15 hover:bg-accent-soft"><Sparkles className="size-3" />Ask AI</button>
        </div>
        <div>
          <p className="mb-2.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">Content</p>
          <div className="space-y-4">
            {lib.fields.map((f) => <FieldEditor key={f.key} field={f} value={(section.props as Record<string, unknown>)[f.key]} ctx={ctx} onChange={(v) => onProps(f.key, v)} />)}
          </div>
        </div>
        <div className="rounded-2xl border border-line">
          <button type="button" onClick={() => setStyleOpen((o) => !o)} aria-expanded={styleOpen} className="flex w-full items-center justify-between px-3.5 py-3 text-start">
            <span><span className="block text-[13.5px] font-semibold">Look &amp; spacing</span><span className="block text-[12px] text-ink-3">Background, space around it and alignment</span></span>
            <ChevronDown className={cn("size-4 text-ink-3 transition", styleOpen && "rotate-180")} />
          </button>
          {styleOpen && (
            <div className="space-y-3.5 border-t border-line p-3.5">
              <div><p className="mb-1.5 text-[12.5px] font-medium text-ink-2">Background</p>
                <div className="grid grid-cols-4 gap-0.5 rounded-xl bg-soft p-0.5">
                  {(["default", "muted", "primary", "dark"] as const).map((t) => <button key={t} type="button" className={seg(section.style.tone === t)} onClick={() => onStyle("tone", t)}>{{ default: "Plain", muted: "Soft", primary: "Brand", dark: "Dark" }[t]}</button>)}
                </div>
              </div>
              <div><p className="mb-1.5 text-[12.5px] font-medium text-ink-2">Spacing</p>
                <div className="grid grid-cols-3 gap-0.5 rounded-xl bg-soft p-0.5">
                  {(["sm", "md", "lg"] as const).map((t) => <button key={t} type="button" className={seg(section.style.padding === t)} onClick={() => onStyle("padding", t)}>{{ sm: "Compact", md: "Normal", lg: "Spacious" }[t]}</button>)}
                </div>
              </div>
              <div><p className="mb-1.5 text-[12.5px] font-medium text-ink-2">Alignment</p>
                <div className="grid grid-cols-2 gap-0.5 rounded-xl bg-soft p-0.5">
                  {(["left", "center"] as const).map((t) => <button key={t} type="button" className={seg(section.style.align === t)} onClick={() => onStyle("align", t)}>{t === "left" ? "Left" : "Centred"}</button>)}
                </div>
              </div>
            </div>
          )}
        </div>
      </fieldset>
    </div>
  );
}

function SiteCheck({ report, fixed, canFix, onFix, onClose }: { report: QualityReport; fixed: string[] | null; canFix: boolean; onFix: () => void; onClose: () => void }) {
  const groups = [...new Set(report.checks.map((c) => c.group))];
  const designIssues = report.checks.filter((c) => c.status !== "pass" && c.group !== "Before you publish").length;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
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
            {fixed.length > 0 && <ul className="mt-1.5 list-disc space-y-0.5 ps-4">{fixed.map((f) => <li key={f}>{f}</li>)}</ul>}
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
