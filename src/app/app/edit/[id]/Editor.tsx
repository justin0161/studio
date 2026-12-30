"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  ArrowDown, ArrowLeft, ArrowUp, Check, ChevronDown, Copy, Eye, FileText, History, ImageIcon, Loader2, Monitor, MousePointerClick,
  Palette, Plus, Redo2, Rocket, Smartphone, Sparkles, Trash2, Undo2, X, ExternalLink, CloudOff, Wand2, Type, PartyPopper,
  ShieldCheck, AlertTriangle, CircleCheck, CircleX, Globe, ArrowUpRight, ChevronLeft, ChevronRight, MoreHorizontal,
  ChevronUp,
} from "lucide-react";
import { SectionPicker } from "./SectionPicker";
import { AiChat, useAiChat, type ChatTarget, type Proposal } from "./AiChat";
import { SECTION_ICON, sectionSummary } from "./sectionMeta";
import { assessSite, polishSite, type QualityReport } from "@/lib/site/quality";
import { SectionView, SiteShell, type RenderCtx } from "@/components/site/SiteRenderer";
import { SECTION_LIBRARY, createSection } from "@/lib/site/sections";
import { BACKDROPS, EFFECTS, FONT_KEYS, newId, type Backdrop, type Effect, type Page, type Section, type SiteDoc } from "@/lib/site/schema";
import { FONTS } from "@/lib/site/theme";
import { PublishAddressDialog } from "@/components/app/SiteAddress";
import { listVersions, publishSite, restoreVersion, saveDraft, unpublishSite } from "@/app/actions/sites";
import { cn, slugify, timeAgo } from "@/lib/utils";
import { FieldEditor, type FieldCtx } from "./fields";
import { siteAddress } from "@/lib/domains";
import { OnlineTag } from "@/components/app/OnlineTag";

/** A published link as a full address (websites on their own domain already are). */
const absolute = (href: string) => (/^https?:\/\//.test(href) ? href : (typeof window !== "undefined" ? window.location.origin : "") + href);

type Props = {
  site: { id: string; name: string; slug: string; status: string; workspaceId: string };
  initialDoc: SiteDoc;
  canEdit: boolean;
  live: boolean;
  isNew: boolean;
  /** Open on this side panel tab (from links like "Change design"). */
  startTab?: "edit" | "design";
  showBranding: boolean;
  /** A change Maxxe was asked for in the team chat: the AI starts on it straight away. */
  ask?: string;
};

type Device = "desktop" | "tablet" | "mobile";
const onPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches;
/** The width each device is laid out at. The canvas is then scaled to fit the space between the panels. */
const DEVICE_WIDTH: Record<Device, number> = { desktop: 1280, tablet: 820, mobile: 390 };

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
  const colours = ["#5a35e8", "#a594ff", "#16140f", "#f5b041", "#0f8a5f", "#e8e4da"];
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

type Tab = "ai" | "edit" | "design";

export function Editor({ site, initialDoc, canEdit, live, isNew, showBranding, ask, startTab }: Props) {
  const { doc, commit, undo, redo, canUndo, canRedo } = useHistoryState(initialDoc);
  const [pageId, setPageId] = useState(initialDoc.pages[0].id);
  const [selected, setSelected] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>("mobile");
  const [tab, setTab] = useState<Tab>(startTab ?? "ai");
  const [savedDoc, setSavedDoc] = useState(initialDoc);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState("");
  const [status, setStatus] = useState(site.status);
  const [slug, setSlug] = useState(site.slug);
  const [pickAddress, setPickAddress] = useState(false);
  const [published, setPublished] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [compare, setCompare] = useState(false);
  const [decided, setDecided] = useState<Record<string, { before: SiteDoc; after: SiteDoc }>>({});
  const chat = useAiChat(site.id);
  const composer = useRef<HTMLTextAreaElement>(null);
  const [moreMenu, setMoreMenu] = useState(false);
  const [pagesOpen, setPagesOpen] = useState(false);
  const [avail, setAvail] = useState(0);
  const [remount, setRemount] = useState<Record<string, number>>({});
  const [imageEdit, setImageEdit] = useState<{ sectionId: string; path: (string | number)[]; value: string } | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const [welcome, setWelcome] = useState(isNew);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [pageMenu, setPageMenu] = useState(false);
  const [sheet, setSheet] = useState(false);
  /** Phones: the editing panel sits on the bottom half so the page stays in view above it; it can be pulled up to full height. */
  const [sheetFull, setSheetFull] = useState(false);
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

  // A change asked for in the team chat: start on it once, then drop ?ask= so a refresh doesn't ask again.
  const asked = useRef(false);
  useEffect(() => {
    if (!ask || asked.current) return;
    asked.current = true;
    window.history.replaceState(null, "", `/app/edit/${site.id}`);
    if (!canEdit) return;
    requestAnimationFrame(() => {
      setTab("ai"); setSheet(window.matchMedia("(max-width: 1023px)").matches);
      chat.send(ask, { doc: initialDoc, pageId: initialDoc.pages[0].id, target: null, live, onProposal: (p) => { setProposal(p); setCompare(false); } });
    });
  }, [ask, canEdit, chat, initialDoc, live, site.id]);

  // Drop ?new=1 so a refresh doesn't show the welcome again.
  useEffect(() => { if (isNew) window.history.replaceState(null, "", `/app/edit/${site.id}`); }, [isNew, site.id]);

  const openTab = (t: Tab) => { setTab(t); setSheet(true); setSheetFull(false); };
  /** Put the cursor in the AI chat, opening it first on smaller screens. */
  const askAi = () => {
    setTab("ai"); setSheet(window.matchMedia("(max-width: 1023px)").matches);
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
    if (onPhone()) { setSheet(true); setSheetFull(false); }
    // wait for the panel to open (and the page's extra space below) before scrolling the section to the top
    setTimeout(() => document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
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
  const insertSection = (s: Section, at: number) => {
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

  async function doPublish() {
    setSaveState("saving");
    const r = await publishSite(site.id, doc);
    if (!r.ok) { setSaveState("error"); setSaveError(r.error); return r; }
    setSavedDoc(doc); setSaveState("saved"); setStatus("published"); setPublished(r.url); setCopied(false); setPickAddress(false);
    return r;
  }
  function publish() {
    // Going live (first time, or after being taken offline): choose the web address first.
    if (status !== "published") { setPickAddress(true); return; }
    start(async () => { await doPublish(); });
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
  const scale = !avail ? 1 : Math.min(1, avail / baseWidth);
  const unzoom = scale < 1 ? ({ zoom: 1 / scale } as React.CSSProperties) : undefined;
  const firstOffset = Math.round(88 * scale);

  const canvas = (
    <div className={cn("mx-auto shrink-0 overflow-hidden bg-white shadow-[0_0_0_1px_rgba(0,0,0,.06),0_30px_80px_-30px_rgba(21,17,51,.35)]", device === "desktop" ? "rounded-xl" : "rounded-[28px] ring-[6px] ring-ink")}
      style={{ width: baseWidth * scale }}>
      {device === "desktop" && (
        <div className="flex items-center gap-1.5 border-b border-black/5 bg-soft px-3.5 py-2">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ms-3 flex-1 truncate rounded-md bg-white px-2.5 py-0.5 text-center text-[11px] text-ink-3">{siteAddress(slug)}{page.slug ? "/" + page.slug : ""}</span>
        </div>
      )}
      <div onClickCapture={onCanvasClick} style={{ width: baseWidth, zoom: scale }}>
        <SiteShell doc={shown} page={page} ctx={ctx} showBranding={showBranding}>
          {page.sections.map((s, i) => (
            <div key={s.id} id={`sec-${s.id}`} onClick={() => { if (!proposal && selected !== s.id) focusSection(s.id); else if (!proposal) { setTab("edit"); if (onPhone()) setSheet(true); } }}
              onDoubleClick={(e) => onCanvasDoubleClick(e, s)}
              className={cn("group/sec relative scroll-mt-4", !proposal && "cursor-pointer", selected === s.id && !proposal ? "outline-[3px] -outline-offset-[3px] outline-accent" : !proposal && "hover:outline-2 hover:-outline-offset-2 hover:outline-accent/40")}>
              <SectionView key={remount[s.id] ?? 0} section={s} ctx={ctx} />
              {!proposal && canEdit && (
                <>
                  {/* Section label and tools, drawn at screen size however far the page is zoomed out. The first section sits under the site's menu, so they drop below it. */}
                  <span className={cn("pointer-events-none absolute start-3 z-20 items-center gap-1.5 rounded-lg bg-accent px-2 py-1 text-[11.5px] font-semibold text-white shadow-lg", selected === s.id ? "flex" : "hidden group-hover/sec:flex")}
                    style={{ ...unzoom, top: i === 0 ? firstOffset : 12 }}>
                    {(() => { const I = SECTION_ICON[s.type].icon; return <I className="size-3.5" />; })()}{SECTION_LIBRARY[s.type].label}
                  </span>
                  <div className={cn("absolute end-3 z-20 items-center gap-0.5 rounded-xl bg-ink/95 p-1 text-white shadow-xl backdrop-blur", selected === s.id ? "flex" : "hidden group-hover/sec:flex")} onClick={(e) => e.stopPropagation()}
                    style={{ ...unzoom, top: i === 0 ? firstOffset : 12 }}>
                    <button className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-br from-accent to-[#a594ff] px-2 py-1.5 text-[12px] font-semibold hover:opacity-90" onClick={() => { setSelected(s.id); askAi(); }} title="Ask Maxxe to change this section"><Sparkles className="size-3.5" />Ask Maxxe</button>
                    <span className="mx-0.5 h-4 w-px bg-white/15" />
                    <button className="rounded-lg p-1.5 hover:bg-white/15 disabled:opacity-30" disabled={i === 0} onClick={() => moveSection(i, i - 1)} title="Move up" aria-label="Move section up"><ArrowUp className="size-3.5" /></button>
                    <button className="rounded-lg p-1.5 hover:bg-white/15 disabled:opacity-30" disabled={i === page.sections.length - 1} onClick={() => moveSection(i, i + 1)} title="Move down" aria-label="Move section down"><ArrowDown className="size-3.5" /></button>
                    <button className="rounded-lg p-1.5 hover:bg-white/15 hover:text-red-300" onClick={() => removeSection(s.id)} title="Delete" aria-label="Delete section"><Trash2 className="size-3.5" /></button>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); setAdding(i + 1); }} style={unzoom} className="absolute -bottom-4 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-[12px] font-semibold text-white shadow-[0_8px_20px_-6px_rgba(90,53,232,.7)] group-hover/sec:flex">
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
    { id: "ai", label: "Maxxe", icon: Sparkles },
    { id: "edit", label: "Edit", icon: MousePointerClick },
    { id: "design", label: "Design", icon: Palette },
  ];
  const aiChat = (
    <AiChat chat={chat} live={live} canEdit={canEdit} doc={doc} pageId={pageId}
      target={chatTarget} onClearTarget={() => setSelected(null)}
      proposal={proposal} onProposal={(p) => { setProposal(p); setCompare(false); }}
      onKeep={keepProposal} onDiscard={discardProposal} onRevert={revertAi} canRevert={(id) => decided[id]?.after === doc}
      composerRef={composer} />
  );
  /** One panel, three plain choices: ask the AI, edit what you clicked, or change the look. */
  const panel = (
    <div className="flex h-full flex-col">
      <div role="tablist" aria-label="Editor tools" className="flex h-12 shrink-0 items-stretch gap-5 border-b border-line px-5">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={cn("relative -mb-px inline-flex items-center gap-1.5 border-b-2 text-[13.5px] font-semibold transition",
              tab === t.id ? "border-ink text-ink" : "border-transparent text-ink-3 hover:text-ink")}>
            {t.label}
          </button>
        ))}
      </div>
      <div className={cn("min-h-0 flex-1 flex-col", tab === "ai" ? "flex" : "hidden")}>{aiChat}</div>
      <div className={cn("min-h-0 flex-1 overflow-y-auto", tab !== "edit" && "hidden")}>
        {section ? (
          <SectionInspector key={section.id} section={section} ctx={fieldCtx} disabled={!canEdit || !!proposal} onDone={() => setSelected(null)}
            index={page.sections.findIndex((x) => x.id === section.id)} count={page.sections.length}
            onMove={(d) => { const i = page.sections.findIndex((x) => x.id === section.id); moveSection(i, i + d); }}
            onDuplicate={() => duplicateSection(section.id)} onDelete={() => removeSection(section.id)}
            onProps={(key, v) => updateSection(section.id, (s) => { (s.props as Record<string, unknown>)[key] = v; }, `${section.id}.${key}`)}
            onStyle={(key, v) => { updateSection(section.id, (s) => { (s.style as Record<string, unknown>)[key] = v; }); if (key === "effect") setRemount((r) => ({ ...r, [section.id]: (r[section.id] ?? 0) + 1 })); }} />
        ) : (
          <Outline page={page} canEdit={canEdit && !proposal} onPick={focusSection} onAdd={(at) => setAdding(at)} />
        )}
      </div>
      <div className={cn("min-h-0 flex-1 overflow-y-auto p-4", tab !== "design" && "hidden")}>
        <DesignPanel doc={doc} commit={commit} canEdit={canEdit && !proposal} fieldCtx={fieldCtx} />
      </div>
    </div>
  );

  const saveText = saveState === "saving" ? "Saving…" : saveState === "error" ? `Not saved: ${saveError}` : dirty ? "Unsaved changes" : "Saved";
  const iconBtn = "size-9 items-center justify-center rounded-xl text-ink-2 transition hover:bg-soft hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";

  return (
    <div className="theme-light flex h-[calc(100dvh-var(--app-top))] flex-col overflow-clip bg-[#f0f0f3] text-ink">
      {/* top bar */}
      <header className="relative z-30 flex h-16 shrink-0 items-center gap-2 border-b border-line bg-panel px-2 sm:px-4">
        <Link href="/app/website" className={cn(iconBtn, "inline-flex")} title="Back to My website" aria-label="Back to My website"><ArrowLeft className="size-[18px]" /></Link>
        <div className="min-w-0 ps-1">
          <p className="flex items-center gap-2 truncate text-[15px] font-semibold">
            <span className="truncate">{site.name}</span>
            <OnlineTag online={status === "published"} className="hidden sm:inline-flex" />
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
                  {canEdit && <button onClick={() => { setPageMenu(false); setPagesOpen(true); }} className="mt-1 flex w-full items-center gap-2 border-t border-line px-3 pb-1.5 pt-2.5 text-start text-[13px] text-ink-2 hover:text-ink"><Plus className="size-3.5" />Add or manage pages</button>}
                </div>
              </>
            )}
          </div>
          <div className="flex items-center gap-0.5 rounded-xl bg-soft p-1">
            {([["desktop", Monitor, "Computer"], ["mobile", Smartphone, "Phone"]] as const).map(([d, Icon, label]) => (
              <button key={d} onClick={() => setDevice(d)} className={cn("rounded-lg p-1.5", device === d ? "bg-panel text-ink shadow-sm" : "text-ink-3 hover:text-ink")} title={label} aria-label={`${label} view`}><Icon className="size-4" /></button>
            ))}
          </div>
        </div>

        <div className="ms-auto flex items-center gap-1 lg:ms-0">
          <button onClick={undo} disabled={!canUndo || !!proposal} className={cn(iconBtn, "hidden sm:inline-flex")} title="Undo (Ctrl+Z)" aria-label="Undo"><Undo2 className="size-[18px]" /></button>
          <button onClick={redo} disabled={!canRedo || !!proposal} className={cn(iconBtn, "hidden sm:inline-flex")} title="Redo (Ctrl+Shift+Z)" aria-label="Redo"><Redo2 className="size-[18px]" /></button>
          <div className="relative">
            <button onClick={() => setMoreMenu((o) => !o)} className={cn(iconBtn, "relative inline-flex")} title="More" aria-label="More options" aria-expanded={moreMenu}>
              <MoreHorizontal className="size-[18px]" />
              {designIssues.length > 0 && <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-warn ring-2 ring-panel" />}
            </button>
            {moreMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMoreMenu(false)} />
                <div className="absolute end-0 z-50 mt-2 w-60 rounded-2xl border border-line bg-panel p-1.5 shadow-xl animate-fade-up">
                  {[
                    { icon: designIssues.length ? AlertTriangle : ShieldCheck, label: "Site check", hint: `${report.passed} of ${report.total} passed`, go: () => { setAutoFixed(null); setCheckOpen(true); } },
                    { icon: History, label: "Version history", hint: "Go back to an earlier version", go: () => setHistoryOpen(true) },
                    { icon: FileText, label: "Pages", hint: "Add, rename or remove pages", go: () => setPagesOpen(true) },
                  ].map((x) => (
                    <button key={x.label} onClick={() => { setMoreMenu(false); x.go(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start hover:bg-soft">
                      <x.icon className="size-4 shrink-0 text-ink-3" />
                      <span><span className="block text-[13.5px] font-medium">{x.label}</span><span className="block text-[12px] text-ink-3">{x.hint}</span></span>
                    </button>
                  ))}
                  <Link href={`/app/hosting/${site.id}`} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start hover:bg-soft">
                    <Globe className="size-4 shrink-0 text-ink-3" />
                    <span><span className="block text-[13.5px] font-medium">Domain &amp; server</span><span className="block text-[12px] text-ink-3">Use your own web address</span></span>
                  </Link>
                </div>
              </>
            )}
          </div>
          <a href={previewHref} target="_blank" rel="noopener" onClick={openPreview} className="ms-1 hidden h-10 items-center gap-1.5 rounded-xl border border-line-2 px-3.5 text-[13.5px] font-medium hover:bg-soft sm:inline-flex"><Eye className="size-4" />Preview</a>
          <button onClick={publish} disabled={!canEdit || pending || !!proposal}
            className="ms-1 inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-50">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />}{status === "published" ? <><span className="sm:hidden">Update</span><span className="hidden sm:inline">Update site</span></> : "Publish"}
          </button>
        </div>
      </header>

      {!canEdit && <div className="bg-warn-soft px-4 py-1.5 text-center text-xs text-warn">You have view-only access to this workspace.</div>}

      <div className="relative flex min-h-0 flex-1">
        <main className={`relative min-w-0 flex-1 overflow-auto bg-[#f0f0f3] px-3 pt-4 sm:px-8 sm:pt-6 lg:pb-10 ${sheet ? "pb-[calc(50dvh+1rem)]" : "pb-24"}`} ref={mainRef} onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
          {proposal && (
            <div className="sticky top-0 z-40 mx-auto mb-4 flex max-w-2xl flex-wrap items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-white shadow-[0_20px_50px_-15px_rgba(0,0,0,.5)] animate-fade-up">
              <span className="flex size-8 items-center justify-center rounded-xl bg-white/10"><Eye className="size-4" /></span>
              <span className="min-w-0 flex-1 font-medium">{compare ? "This is your page before" : "This is a preview"}</span>
              <button onClick={() => setCompare((c) => !c)} className="rounded-xl px-3 py-1.5 text-[13px] font-medium text-white/70 hover:bg-white/10 hover:text-white">{compare ? "Show the change" : "Show before"}</button>
              <button onClick={discardProposal} className="rounded-xl px-3 py-1.5 text-[13px] font-medium text-white/70 hover:bg-white/10 hover:text-white">Discard</button>
              <button onClick={keepProposal} className="rounded-xl bg-white px-3.5 py-1.5 text-[13px] font-semibold text-ink hover:bg-white/90">Keep</button>
            </div>
          )}
          {canvas}
        </main>
        {/* The page you're editing on the left; tools and the AI chat on the right. */}
        <aside className="hidden w-[360px] shrink-0 border-s border-line bg-panel lg:block 2xl:w-[400px]">{panel}</aside>


        {/* phones and tablets: a bottom bar that opens the same panel as a sheet */}
        <div className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-3 gap-1 rounded-2xl bg-ink p-1.5 shadow-2xl lg:hidden">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => openTab(t.id)} className={cn("flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition", sheet && tab === t.id ? "bg-white text-ink" : "text-white/80 hover:bg-white/10")}>
              <t.icon className="size-4" />{t.label}
            </button>
          ))}
        </div>
        {/* Docked at the bottom with no backdrop: the page stays visible (and tappable) above it, and changes show as you type. */}
        <div role="dialog" aria-label="Edit your website" aria-hidden={!sheet}
          className={cn("fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-[24px] bg-panel shadow-[0_-18px_50px_-18px_rgba(15,23,42,.35)] ring-1 ring-line transition-[height,transform] duration-300 ease-[cubic-bezier(.32,.72,0,1)] lg:hidden",
            sheetFull ? "h-[88dvh]" : "h-[50dvh]", sheet ? "translate-y-0" : "pointer-events-none translate-y-full")}>
          <div className="flex shrink-0 items-center gap-2 px-3 pt-1.5">
            <button onClick={() => setSheetFull((f) => !f)} className="flex flex-1 flex-col items-center gap-1 py-1.5" aria-label={sheetFull ? "Show more of the page" : "Make the panel bigger"} aria-expanded={sheetFull}>
              <span aria-hidden className="h-1.5 w-10 rounded-full bg-ink/15" />
            </button>
          </div>
          <div className="absolute end-2.5 top-2 flex gap-1">
            <button onClick={() => setSheetFull((f) => !f)} className="grid size-8 place-items-center rounded-full bg-soft text-ink-2" aria-label={sheetFull ? "Show more of the page" : "Make the panel bigger"}>
              {sheetFull ? <ChevronDown className="size-4" /> : <ChevronUp className="size-4" />}
            </button>
            <button onClick={() => setSheet(false)} className="grid size-8 place-items-center rounded-full bg-soft text-ink-2" aria-label="Close"><X className="size-4" /></button>
          </div>
          <div className="min-h-0 flex-1 [&>div>div:first-child]:pe-[4.75rem] [&>div>div:first-child]:pt-0">{panel}</div>
        </div>
      </div>

      {adding !== null && (
        <Modal onClose={() => setAdding(null)} className="max-w-6xl overflow-hidden p-0">
          <SectionPicker doc={doc} onClose={() => setAdding(null)} onPick={(sec) => insertSection(sec, adding)} />
        </Modal>
      )}

      {pagesOpen && (
        <Modal onClose={() => setPagesOpen(false)} className="max-w-md p-5">
          <div className="mb-3 flex items-center justify-between"><p className="text-lg font-semibold">Pages</p><button onClick={() => setPagesOpen(false)} className={cn(iconBtn, "inline-flex")} aria-label="Close"><X className="size-4" /></button></div>
          <PagesPanel doc={doc} pageId={pageId} setPageId={(id) => { setPageId(id); setSelected(null); }} commit={commit} canEdit={canEdit && !proposal} />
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
            <div className="relative bg-gradient-to-br from-[#14120e] via-accent to-[#a594ff] px-7 pb-7 pt-9 text-white">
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
                { icon: Wand2, title: "Ask Maxxe to change anything", text: "“Make it more premium”, “add a pricing section”…", go: () => { setTab("ai"); setWelcome(false); } },
                { icon: Type, title: "Double-click any text or photo to edit it", text: "Type straight onto the page, or use the panel.", go: () => { setTab("edit"); setWelcome(false); } },
                { icon: Rocket, title: "Publish when you're happy", text: "Your site goes live straight away with HTTPS.", go: () => setWelcome(false) },
              ].map((x, i) => (
                <button key={x.title} onClick={x.go} className="flex w-full items-center gap-3.5 rounded-2xl p-3 text-start transition hover:bg-soft animate-build-in" style={{ animationDelay: `${200 + i * 90}ms` }}>
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl ic-tile"><x.icon className="size-[18px]" /></span>
                  <span><span className="block text-[14px] font-semibold">{x.title}</span><span className="block text-[13px] text-ink-3">{x.text}</span></span>
                </button>
              ))}
              <button onClick={() => setWelcome(false)} className="mt-2 flex h-12 w-full items-center justify-center rounded-2xl bg-ink text-[15px] font-semibold text-white hover:bg-black">Start editing</button>
            </div>
          </div>
        </Modal>
      )}

      {pickAddress && (
        <PublishAddressDialog siteId={site.id} slug={slug} onClose={() => setPickAddress(false)}
          publish={async (name) => { setSlug(name); return doPublish(); }} />
      )}
      {published && (
        <Modal onClose={() => setPublished(null)} className="max-w-md overflow-visible p-0">
          <Confetti />
          <div className="p-8 text-center">
            <span className="mx-auto flex size-16 items-center justify-center rounded-[20px] bg-good text-white shadow-[0_12px_30px_-10px_rgba(15,159,110,.7)] animate-pop"><Check className="size-8" strokeWidth={2.5} /></span>
            <p className="mt-5 text-[1.7rem] font-semibold tracking-[-0.02em]">You&apos;re live!</p>
            <p className="mt-1 text-[15px] text-ink-2">{doc.brand.name} is on the internet. Share the link:</p>
            <div className="mt-5 flex items-center gap-2 rounded-2xl bg-soft p-1.5 ps-4">
              <a href={published} target="_blank" rel="noopener" className="min-w-0 flex-1 truncate text-start text-[13px] font-medium text-accent hover:underline">{absolute(published).replace(/^https?:\/\//, "")}</a>
              <button onClick={async () => { try { await navigator.clipboard.writeText(absolute(published)); setCopied(true); } catch { setCopied(false); } }}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 text-[13px] font-medium shadow-sm hover:bg-white/80">
                {copied ? <><Check className="size-3.5 text-good" />Copied</> : <><Copy className="size-3.5" />Copy</>}
              </button>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <button onClick={() => setPublished(null)} className="h-11 rounded-xl border border-line-2 text-sm font-medium hover:bg-soft">Keep editing</button>
              <a href={published} target="_blank" rel="noopener" className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-ink text-sm font-semibold text-white hover:bg-black"><ExternalLink className="size-4" />Visit site</a>
            </div>
            <Link href={`/app/hosting/${site.id}?tab=domains`} className="mt-3 flex items-center justify-between rounded-2xl border border-line p-3.5 text-start transition hover:border-accent/40 hover:bg-accent-soft/40">
              <span className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl ic-tile"><Globe className="size-4" /></span><span><span className="block text-[14px] font-semibold">Use your own domain</span><span className="block text-[12.5px] text-ink-3">Connect it on your server</span></span></span>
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
  const input = "w-full rounded-xl bg-soft px-3 py-2.5 text-[13.5px] outline-none ring-1 ring-inset ring-transparent transition hover:ring-line-2 focus:bg-panel focus:ring-2 focus:ring-ink";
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
  const input = "w-full rounded-xl bg-soft px-3 py-2.5 text-[13.5px] outline-none ring-1 ring-inset ring-transparent transition hover:ring-line-2 focus:bg-panel focus:ring-2 focus:ring-ink";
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
    <fieldset disabled={!canEdit} className="-mt-1">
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
                className={cn("rounded-xl p-1.5 text-start ring-1 ring-inset transition", on ? "ring-2 ring-ink" : "ring-line hover:ring-line-2")}>
                <div className="flex h-6 overflow-hidden rounded-lg"><span className="flex-1" style={{ background: p.background }} /><span className="flex-1" style={{ background: p.primary }} /><span className="flex-1" style={{ background: p.text }} /></div>
                <p className="mt-1 truncate text-[11.5px] font-medium text-ink-2">{p.name}</p>
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {colours.map(([k, label]) => (
            <label key={k} className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-soft p-2 text-[12.5px] transition hover:bg-black/[.05]">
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
    <div className="border-b border-line last:border-b-0">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 py-3.5 text-start">
        <span><span className="block text-[13.5px] font-semibold">{title}</span><span className="block text-[12px] text-ink-3">{text}</span></span>
        <ChevronDown className={cn("size-4 shrink-0 text-ink-3 transition", open && "rotate-180")} />
      </button>
      {open && <div className="space-y-4 pb-5">{children}</div>}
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
function Outline({ page, canEdit, onPick, onAdd }: { page: Page; canEdit: boolean; onPick: (id: string) => void; onAdd: (at: number) => void }) {
  return (
    <div className="px-3 py-4">
      <div className="mb-2 flex items-baseline justify-between px-2">
        <p className="text-[13px] font-semibold">Sections <span className="font-medium text-ink-3">{page.sections.length}</span></p>
        <p className="text-[12px] text-ink-3">Click one, or click the page</p>
      </div>
      <ol>
        {page.sections.map((s, i) => {
          const m = SECTION_ICON[s.type];
          const summary = sectionSummary(s);
          return (
            <li key={s.id}>
              <button onClick={() => onPick(s.id)} className="group flex w-full items-center gap-3 rounded-xl px-2 py-2 text-start transition hover:bg-soft">
                <span className="w-5 shrink-0 text-end text-[11.5px] font-medium tabular-nums text-ink-3">{String(i + 1).padStart(2, "0")}</span>
                <span className="ic-tile flex size-9 shrink-0 items-center justify-center rounded-[10px]"><m.icon className="size-[17px]" strokeWidth={1.75} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold leading-tight">{SECTION_LIBRARY[s.type].label}</span>
                  <span className="mt-0.5 block truncate text-[12.5px] text-ink-3">{summary || SECTION_LIBRARY[s.type].description}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink" />
              </button>
            </li>
          );
        })}
      </ol>
      {canEdit && (
        <button onClick={() => onAdd(page.sections.length)} className="mx-2 mt-3 flex w-[calc(100%-1rem)] items-center justify-center gap-1.5 rounded-xl bg-ink py-2.5 text-[13.5px] font-semibold text-on-ink transition hover:bg-ink-hover">
          <Plus className="size-4" />Add a section
        </button>
      )}
    </div>
  );
}

function SectionInspector({ section, ctx, onProps, onStyle, disabled, onDone, index, count, onMove, onDuplicate, onDelete }: {
  section: Section; ctx: FieldCtx; onProps: (k: string, v: unknown) => void; onStyle: (k: string, v: unknown) => void; disabled: boolean; onDone: () => void;
  index: number; count: number; onMove: (d: number) => void; onDuplicate: () => void; onDelete: () => void;
}) {
  const lib = SECTION_LIBRARY[section.type];
  const m = SECTION_ICON[section.type];
  const [styleOpen, setStyleOpen] = useState(false);
  const seg = (active: boolean) => cn("rounded-[9px] py-1.5 text-[12.5px] font-medium transition", active ? "bg-panel text-ink shadow-card" : "text-ink-3 hover:text-ink");
  const tool = "grid size-8 place-items-center rounded-lg text-ink-2 transition hover:bg-soft hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent";
  return (
    <div>
      <div className="sticky top-0 z-10 border-b border-line bg-panel/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <button type="button" onClick={onDone} aria-label="All sections" title="All sections" className="-ms-1.5 grid size-8 shrink-0 place-items-center rounded-lg text-ink-2 transition hover:bg-soft hover:text-ink"><ChevronLeft className="size-4" /></button>
          <span className="ic-tile hidden size-9 shrink-0 items-center justify-center rounded-[10px] lg:flex"><m.icon className="size-[17px]" strokeWidth={1.75} /></span>
          <div className="min-w-0 flex-1 ps-0.5">
            <p className="truncate text-[15px] font-semibold leading-tight">{lib.label}</p>
            <p className="truncate text-[12px] text-ink-3">{`Section ${index + 1} of ${count}`}</p>
          </div>
          {!disabled && (
            <div className="flex shrink-0 items-center">
              <button type="button" className={tool} disabled={index === 0} onClick={() => onMove(-1)} title="Move up" aria-label="Move up"><ArrowUp className="size-4" /></button>
              <button type="button" className={tool} disabled={index === count - 1} onClick={() => onMove(1)} title="Move down" aria-label="Move down"><ArrowDown className="size-4" /></button>
              <button type="button" className={tool} onClick={onDuplicate} title="Duplicate" aria-label="Duplicate"><Copy className="size-4" /></button>
              <button type="button" className={cn(tool, "hover:bg-bad-soft hover:text-bad")} onClick={() => { if (confirm(`Delete this ${lib.label.toLowerCase()} section?`)) onDelete(); }} title="Delete" aria-label="Delete"><Trash2 className="size-4" /></button>
            </div>
          )}
        </div>
      </div>
      <fieldset disabled={disabled} className="space-y-6 px-4 pb-6 pt-4">
        <p className="hidden items-center gap-1.5 text-[12px] text-ink-3 lg:flex"><Type className="size-3.5 shrink-0" />Double-click any words on the page to type over them.</p>
        <div>
          <p className="mb-3 text-[13px] font-semibold">Content</p>
          <div className="space-y-4">
            {lib.fields.map((f) => <FieldEditor key={f.key} field={f} value={(section.props as Record<string, unknown>)[f.key]} ctx={ctx} onChange={(v) => onProps(f.key, v)} />)}
          </div>
        </div>
        <EffectsPicker section={section} onStyle={onStyle} />
        <div className="border-t border-line pt-1">
          <button type="button" onClick={() => setStyleOpen((o) => !o)} aria-expanded={styleOpen} className="flex w-full items-center justify-between py-3 text-start">
            <span><span className="block text-[13.5px] font-semibold">Look &amp; spacing</span><span className="block text-[12px] text-ink-3">Background, space around it and alignment</span></span>
            <ChevronDown className={cn("size-4 text-ink-3 transition", styleOpen && "rotate-180")} />
          </button>
          {styleOpen && (
            <div className="space-y-4 pb-1">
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

const EFFECT_LABEL: Record<Effect, string> = { none: "None", fade: "Fade in", rise: "Rise up", zoom: "Zoom in", blur: "Blur in", slide: "Slide in", tilt: "Tilt up" };
const BACKDROP_LABEL: Record<Backdrop, string> = { none: "None", mesh: "Colour mesh", glow: "Soft glow", dots: "Dots", grid: "Grid", grain: "Film grain" };
const PINNED = ["story", "showcase", "orbit", "depth", "space"];

/** Entrance animation and decorative background for one section, picked from small visual tiles. */
function EffectsPicker({ section, onStyle }: { section: Section; onStyle: (k: string, v: unknown) => void }) {
  const effect = section.style.effect ?? "none", bg = section.style.bg ?? "none";
  const tile = (on: boolean) => cn("group flex flex-col items-center gap-1.5 rounded-xl p-1.5 text-[11.5px] font-medium transition", on ? "bg-accent/10 text-accent ring-2 ring-accent" : "text-ink-2 ring-1 ring-line hover:ring-line-2");
  return (
    <div className="border-t border-line pt-4">
      <p className="text-[13.5px] font-semibold">Effects</p>
      <p className="mb-3 text-[12px] text-ink-3">Plays on your live site and in Preview.</p>
      {!PINNED.includes(section.type) && (
        <>
          <p className="mb-1.5 text-[12.5px] font-medium text-ink-2">How it appears</p>
          <div className="mb-4 grid grid-cols-4 gap-1.5">
            {EFFECTS.map((e) => (
              <button key={e} type="button" onClick={() => onStyle("effect", e)} className={tile(effect === e)} aria-pressed={effect === e}>
                <span className="relative grid h-9 w-full place-items-center overflow-hidden rounded-lg bg-soft">
                  <span className={cn("block h-4 w-7 rounded-[5px] bg-current opacity-70", e !== "none" && `fx-demo fx-demo-${e}`)} />
                </span>
                {EFFECT_LABEL[e]}
              </button>
            ))}
          </div>
        </>
      )}
      <p className="mb-1.5 text-[12.5px] font-medium text-ink-2">Background</p>
      <div className="grid grid-cols-3 gap-1.5">
        {BACKDROPS.map((b) => (
          <button key={b} type="button" onClick={() => onStyle("bg", b)} className={tile(bg === b)} aria-pressed={bg === b}>
            <span className="relative h-10 w-full overflow-hidden rounded-lg bg-panel ring-1 ring-line" style={{ ["--s-primary" as string]: "var(--accent)", ["--t-fg" as string]: "var(--ink)" }}>
              {b !== "none" && <span className={`s-bg-${b} absolute inset-0`} />}
            </span>
            {BACKDROP_LABEL[b]}
          </button>
        ))}
      </div>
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
        {canFix && <button onClick={onFix} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink hover:bg-ink-hover"><Wand2 className="size-4" />Fix automatically</button>}
        <button onClick={onClose} className="h-10 rounded-xl border border-line-2 px-4 text-[13.5px] font-medium hover:bg-soft">Done</button>
      </div>
    </div>
  );
}
