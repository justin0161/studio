"use client";

import { BRAIN_ON, CONNECT_ON, ONE_WEBSITE, TEAM_ON, teamOff } from "@/lib/features";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { CalendarDays,
  ArrowLeftRight, ArrowRight, BarChart3, Blocks, Home, CornerDownLeft, CreditCard, Globe, ImageIcon, Inbox, LayoutGrid, LayoutTemplate, Pencil,
  Search, Server, Settings, Shield, Sparkles, StickyNote,
  Link2, Bot, Brain, Clapperboard, Workflow,
  WandSparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { switchSite } from "@/app/actions/current-site";

export type PaletteSite = { id: string; name: string; slug: string; status: string };
export type PaletteTemplate = { id: string; name: string; kind: string };

type Entry = { id: string; group: string; label: string; hint?: string; href: string; icon: ComponentType<{ className?: string }>; words: string };

const PAGES: Omit<Entry, "group" | "words">[] = [
  { id: "p-home", label: "Chat with Maxxe", hint: "Ask for anything", href: "/app", icon: Home },
  { id: "p-website", label: "Dashboard", hint: "Your website at a glance", href: "/app/website", icon: Globe },
  { id: "p-sites", label: "All websites", href: "/app/sites", icon: LayoutGrid },
  { id: "p-templates", label: "Themes Library", href: "/app/templates", icon: LayoutTemplate },
  { id: "p-hosting", label: "Server & domains", href: "/app/hosting", icon: Server },
  { id: "p-leads", label: "Enquiries", href: "/app/leads", icon: Inbox },
  { id: "p-analytics", label: "Analytics", href: "/app/analytics", icon: BarChart3 },
  { id: "p-team", label: "AI team", hint: "Meet your team", href: "/app/employees", icon: Bot },
  { id: "p-social", label: "Social media", hint: "Ziggy's studio", href: "/app/employees/social", icon: Clapperboard },
  { id: "p-calendar", label: "Calendar", hint: "Days off, special hours and appointments", href: "/app/calendar", icon: CalendarDays },
  { id: "p-studio", label: "AI Studio", hint: "Designs, writing, plans and more", href: "/app/studio", icon: WandSparkles },
  { id: "p-notes", label: "My notes", hint: "Your own sticky notes", href: "/app/notes", icon: StickyNote },
  { id: "p-brain", label: "My business brain", hint: "What your team knows", href: "/app/morgan?tab=brain", icon: Brain },
  { id: "p-workflows", label: "Workflows", href: "/app/workflows", icon: Workflow },
  { id: "p-apps", label: "Employees", hint: "Bookings, reviews, Google and more", href: "/app/staff", icon: Blocks },
  { id: "p-settings", label: "Account settings", href: "/app/settings", icon: Settings },
  { id: "p-billing", label: "Upgrade & plan", hint: "See how to upgrade", href: "/app/billing", icon: CreditCard },
];
const ACTIONS: Omit<Entry, "group" | "words">[] = [
  { id: "a-new", label: "Create a new website", hint: "With Maxxe, a theme or from scratch", href: "/app/website/new", icon: Sparkles },
  { id: "a-connect", label: "Connect a website you already have", hint: "Keep it and add our tools", href: "/app/connect", icon: Link2 },
  { id: "a-url", label: "Redesign an existing website", hint: "Paste its address", href: "/app/create?mode=url", icon: Globe },
  { id: "a-shot", label: "Start from a screenshot", hint: "Upload a design you like", href: "/app/create?mode=image", icon: ImageIcon },
];

/** ⌘K: jump to any page, website or template from the keyboard. */
const STARTS = new Set(["a-new", "a-connect", "a-url", "a-shot"]);

export function CommandPalette({ open, onClose, sites, templates, isAdmin }: { open: boolean; onClose: () => void; sites: PaletteSite[]; templates: PaletteTemplate[]; isAdmin: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  // Start fresh each time the palette opens.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) { setWasOpen(open); if (open) { setQ(""); setSel(0); } }

  useEffect(() => { if (open) input.current?.focus(); }, [open]);

  const all = useMemo<Entry[]>(() => {
    const e: Entry[] = [];
    // One website per account: once it exists, there's no new website to start.
    for (const a of ACTIONS) if (!(ONE_WEBSITE && sites.length && STARTS.has(a.id)) && (CONNECT_ON || a.id !== "a-connect") && (TEAM_ON || (a.id !== "a-url" && a.id !== "a-shot"))) e.push({ ...a, group: "Actions", words: `${a.label} ${a.hint ?? ""} new add build` });
    for (const s of sites) {
      e.push({ id: `s-s-${s.id}`, group: "Switch website", label: `Switch to ${s.name}`, hint: "Show this website's dashboard", href: `switch:${s.id}`, icon: ArrowLeftRight, words: `${s.name} ${s.slug} switch change website dashboard` });
      e.push({ id: `s-e-${s.id}`, group: "Your websites", label: s.name, hint: s.status === "published" ? "Live · open editor" : "Draft · open editor", href: `/app/edit/${s.id}`, icon: Pencil, words: `${s.name} ${s.slug} edit editor website` });
      e.push({ id: `s-h-${s.id}`, group: "Your websites", label: `${s.name} on your server`, hint: "Domain, files and backups", href: `/app/hosting/${s.id}`, icon: Server, words: `${s.name} ${s.slug} hosting server domain publish backup files` });
    }
    for (const p of PAGES) if (!(ONE_WEBSITE && (p.id === "p-sites" || (sites.length && p.id === "p-templates"))) && (BRAIN_ON || p.id !== "p-brain") && !teamOff(p.href)) e.push({ ...p, group: "Go to", words: p.label });
    if (isAdmin) e.push({ id: "p-admin", group: "Go to", label: "Platform admin", href: "/admin", icon: Shield, words: "admin platform users" });
    for (const t of templates) e.push({ id: `t-${t.id}`, group: "Themes", label: t.name, hint: t.kind, href: `/app/templates/${t.id}`, icon: LayoutTemplate, words: `${t.name} ${t.kind} template` });
    return e;
  }, [sites, templates, isAdmin]);

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return all.filter((e) => e.group !== "Themes" && e.group !== "Switch website" && !(e.group === "Your websites" && e.id.startsWith("s-h-"))).slice(0, 14);
    const hits = all.filter((e) => terms.every((t) => e.words.toLowerCase().includes(t)));
    const templatesHit = hits.filter((e) => e.group === "Themes").slice(0, 6);
    return [...hits.filter((e) => e.group !== "Themes").slice(0, 12), ...templatesHit];
  }, [q, all]);

  const go = (e: Entry | undefined) => {
    if (!e) return;
    onClose();
    if (e.href.startsWith("switch:")) {
      switchSite(e.href.slice(7)).then((r) => { if (r.ok) { router.push("/app/website"); router.refresh(); } });
      return;
    }
    router.push(e.href);
  };

  useEffect(() => {
    list.current?.querySelector(`[data-idx="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  if (!open) return null;
  let lastGroup = "";
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search or jump to">
      <div className="absolute inset-0 bg-black/25 backdrop-blur-[3px] animate-fade-in" onClick={onClose} />
      <div className="relative w-full max-w-[620px] overflow-hidden rounded-2xl bg-panel shadow-pop animate-palette">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-[18px] shrink-0 text-ink-3" />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((i) => Math.min(results.length - 1, i + 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setSel((i) => Math.max(0, i - 1)); }
              else if (e.key === "Enter") { e.preventDefault(); go(results[sel]); }
              else if (e.key === "Escape") { e.preventDefault(); onClose(); }
            }}
            role="combobox" aria-expanded="true" aria-controls="palette-list" aria-activedescendant={results[sel] ? `pal-${results[sel].id}` : undefined}
            placeholder="Search websites, pages, templates and actions…"
            className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
          <kbd className="rounded-md border border-line bg-soft px-1.5 py-0.5 font-sans text-[11px] text-ink-3">Esc</kbd>
        </div>
        <div ref={list} id="palette-list" role="listbox" className="max-h-[min(440px,60vh)] overflow-y-auto p-2">
          {results.length === 0 && (
            <p className="px-3 py-10 text-center text-sm text-ink-3">Nothing matches &ldquo;{q}&rdquo;. Try a website name, a page like &ldquo;billing&rdquo;, or a business type like &ldquo;bakery&rdquo;.</p>
          )}
          {results.map((e, i) => {
            const header = e.group !== lastGroup ? e.group : null;
            lastGroup = e.group;
            const I = e.icon;
            return (
              <div key={e.id}>
                {header && <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-3 first:pt-1">{header}</p>}
                <button id={`pal-${e.id}`} data-idx={i} role="option" aria-selected={i === sel} onMouseMove={() => setSel(i)} onClick={() => go(e)}
                  className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors", i === sel ? "bg-accent-soft" : "")}>
                  <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg border", i === sel ? "border-accent/20 bg-panel text-accent" : "border-line bg-soft text-ink-3")}><I className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">{e.label}</span>
                    {e.hint && <span className="block truncate text-[12px] text-ink-3">{e.hint}</span>}
                  </span>
                  {i === sel ? <CornerDownLeft className="size-4 shrink-0 text-accent" /> : <ArrowRight className="size-4 shrink-0 text-transparent" />}
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-4 border-t border-line bg-soft/60 px-4 py-2.5 text-[11.5px] text-ink-3">
          <span><kbd className="font-sans">↑↓</kbd> to move</span>
          <span><kbd className="font-sans">↵</kbd> to open</span>
          <span className="ms-auto hidden sm:inline">Tip: press <kbd className="font-sans font-semibold">/</kbd> anywhere to search</span>
        </div>
      </div>
    </div>
  );
}
