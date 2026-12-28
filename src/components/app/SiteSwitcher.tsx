"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { ArrowRight, Check, ChevronsUpDown, Loader2, Plus, Search, Settings2, X } from "lucide-react";
import { switchSite } from "@/app/actions/current-site";
import { createWorkspace, switchWorkspace } from "@/app/actions/workspace";
import { siteAddress } from "@/lib/domains";
import { cn } from "@/lib/utils";
import { PlusIc, SitesIc } from "@/components/app/NavIcons";
import { NO_WORKSPACES } from "@/lib/features";
import { OnlineTag } from "@/components/app/OnlineTag";

export type SwitcherSite = { id: string; name: string; slug: string; status: string; /** A connected website (built elsewhere): its own address. */ host?: string | null; look?: Look };

/** A steady colour for each website, so they're easy to tell apart at a glance. */
const TINTS = [
  ["#e6dfff", "#4527c9"], ["#dcfce7", "#166534"], ["#e0f2fe", "#075985"], ["#fef3c7", "#92400e"],
  ["#fce7f3", "#9d174d"], ["#ffedd5", "#9a3412"], ["#e0e7ff", "#3730a3"], ["#ccfbf1", "#115e59"],
];
function tint(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return TINTS[h % TINTS.length];
}

type Look = { color: string | null; logo: string | null; photo: string | null };

/** Unsplash photos are fetched at the size they're shown, not full size. */
function small(url: string, px: number) {
  try {
    const u = new URL(url);
    if (u.hostname !== "images.unsplash.com") return url;
    u.searchParams.set("w", String(px)); u.searchParams.set("h", String(px)); u.searchParams.set("fit", "crop"); u.searchParams.set("q", "70");
    return u.toString();
  } catch { return url; }
}

/**
 * A little picture of the website: its logo, else its main photo, else a tile in its brand colour
 * with its first letter. So each website looks like itself, not like a placeholder.
 */
export function SiteMark({ site, size = 32 }: { site: { id: string; name: string; look?: Look }; size?: number }) {
  const [failed, setFailed] = useState(false);
  const look = site.look;
  const letter = (site.name.trim()[0] ?? "W").toUpperCase();
  const radius = Math.round(size * 0.28);
  const frame = "relative flex shrink-0 items-center justify-center overflow-hidden shadow-[0_1px_2px_rgba(9,9,11,.12),inset_0_0_0_1px_rgba(9,9,11,.08)]";
  const img = !failed && (look?.logo ? { src: look.logo, logo: true } : look?.photo ? { src: small(look.photo, size * 2), logo: false } : null);
  if (img) {
    return (
      <span aria-hidden className={cn(frame, img.logo && "bg-white")} style={{ width: size, height: size, borderRadius: radius }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the website's own picture, tiny */}
        <img src={img.src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)}
          className={cn("size-full", img.logo ? "object-contain p-[12%]" : "object-cover")} />
        <span className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgba(9,9,11,.08)]" />
      </span>
    );
  }
  const c = look?.color ?? tint(site.id)[1];
  return (
    <span aria-hidden className={cn(frame, "font-semibold text-white")}
      style={{
        width: size, height: size, borderRadius: radius, fontSize: Math.round(size * 0.46), letterSpacing: "-0.02em",
        background: `radial-gradient(120% 90% at 20% 0%, rgba(255,255,255,.38), transparent 55%), linear-gradient(145deg, color-mix(in oklab, ${c} 78%, white), ${c} 55%, color-mix(in oklab, ${c} 78%, black))`,
        textShadow: "0 1px 2px rgba(0,0,0,.25)",
      }}>
      {letter}
    </span>
  );
}

function Status({ live }: { live: boolean; connected?: boolean }) {
  return (
    <OnlineTag online={live} size="sm" />
  );
}


/** A workspace in the switcher, with the website that stands for it. */
export type SwitcherWorkspace = {
  id: string; name: string; sites: number;
  site: { id: string; name: string; slug: string; status: string; host?: string | null; look?: Look } | null;
};

/** New accounts get names like "Sam's workspace"; once there's a website, its name reads better. */
const label = (w: SwitcherWorkspace) => (/'s workspace$/i.test(w.name.trim()) && w.site ? w.site.name : w.name);

/** A workspace's picture: its website's, or a tile with the workspace's first letter. */
function WorkspaceMark({ w, size }: { w: SwitcherWorkspace; size: number }) {
  return <SiteMark site={w.site ? { id: w.site.id, name: w.site.name, look: w.site.look } : { id: w.id, name: w.name }} size={size} />;
}

function Where({ w }: { w: SwitcherWorkspace }) {
  if (!w.site) return <span className="truncate text-ink-3">No website yet</span>;
  return (
    <>
      <Status live={w.site.status === "published"} connected={Boolean(w.site.host)} />
      <span className="truncate">{w.site.host ?? siteAddress(w.site.slug)}</span>
    </>
  );
}

type Props = {
  workspaces: SwitcherWorkspace[];
  currentWorkspaceId: string;
  /** The websites in the current workspace, to switch between when there's more than one. */
  sites: SwitcherSite[];
  currentId: string | null;
  /** "panel": the full sidebar. "rail": the icon column. "bar": the phone top bar. */
  variant: "panel" | "rail" | "bar";
  /** The plan a new workspace gets: the same as this one when you own it, otherwise Free. */
  newPlan: string;
  onNavigate?: () => void;
};

const DASHBOARD = "/app/website";

/** The top of the sidebar: a Create New button (no workspaces for now), or the workspace switcher. */
export { CreateNew };
export function SiteSwitcher(props: Props) {
  return NO_WORKSPACES ? <CreateNew {...props} /> : <WorkspaceSwitcher {...props} />;
}

/** A quiet button to start a new website yourself: from a theme or from scratch. Asking Maxxe to make one is in the chat. */
function CreateNew({ variant, onNavigate }: Props) {
  return (
    <Link href="/app/website/new" onClick={onNavigate} aria-label="New website" data-tip={variant === "rail" ? "New website" : undefined}
      className={cn("group inline-flex shrink-0 items-center justify-center gap-2 font-semibold text-ink-2 transition active:scale-[.98]",
        "bg-panel ring-1 ring-line hover:text-ink hover:ring-line-2 hover:shadow-[0_4px_14px_-10px_rgba(12,14,20,.35)]",
        variant === "rail" && "size-8 rounded-xl",
        variant === "panel" && "h-9 w-full rounded-xl px-3 text-[13px]",
        variant === "bar" && "h-8 rounded-lg px-2.5 text-[12.5px]")}>
      <span className={cn("grid place-items-center rounded-full bg-ink text-on-ink transition group-hover:bg-accent group-hover:text-white", "size-[18px]")}>
        <Plus className="size-3" strokeWidth={3} aria-hidden />
      </span>
      {variant !== "rail" && <span>New website</span>}
    </Link>
  );
}

/**
 * The workspace you're in, and every other workspace you belong to. Each workspace is a separate
 * business with its own website, business notes, enquiries, AI team and plan: everything you do
 * saves to the one that's open. Like switching stores in Shopify.
 */
function WorkspaceSwitcher({ workspaces, currentWorkspaceId, sites, currentId, variant, newPlan, onNavigate }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [pending, start] = useTransition();
  const [chosen, setChosen] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [making, setMaking] = useState(false);
  const [name, setName] = useState("");
  const wrap = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const nameBox = useRef<HTMLInputElement>(null);
  const listId = useId();

  // While a switch is on its way the new workspace shows straight away.
  const shownId = pending && chosen ? chosen : currentWorkspaceId;
  const current = workspaces.find((w) => w.id === shownId) ?? workspaces[0];
  const showSearch = workspaces.length > 6;
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? workspaces.filter((w) => `${w.name} ${w.site?.name ?? ""} ${w.site?.slug ?? ""}`.toLowerCase().includes(q)) : workspaces;
  }, [workspaces, query]);

  const close = useCallback(() => { setOpen(false); setQuery(""); setError(""); setMaking(false); setName(""); }, []);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) close(); };
    document.addEventListener("mousedown", down);
    return () => document.removeEventListener("mousedown", down);
  }, [open, close]);
  useEffect(() => {
    if (!open) return;
    if (making) nameBox.current?.focus();
    else if (showSearch) search.current?.focus();
    else list.current?.querySelector<HTMLElement>("[aria-selected=true], [role=option]")?.focus();
  }, [open, showSearch, making]);

  const toggle = () => {
    if (open) return close();
    setActive(Math.max(0, workspaces.findIndex((w) => w.id === currentWorkspaceId)));
    setOpen(true);
  };

  const pickWorkspace = (id: string) => {
    if (id === currentWorkspaceId) { close(); return; }
    setChosen(id);
    setError("");
    close();
    onNavigate?.();
    start(async () => {
      const r = await switchWorkspace(id);
      if (!r.ok) { setError(r.error); setOpen(true); return; }
      // A new workspace has its own websites, so pages about one website go back to Home.
      // A different website: open its dashboard.
      router.push(DASHBOARD);
      router.refresh();
    });
  };

  const pickSite = (id: string) => {
    if (id === currentId) { close(); return; }
    setError("");
    close();
    onNavigate?.();
    start(async () => {
      const r = await switchSite(id);
      if (!r.ok) { setError(r.error); setOpen(true); return; }
      // A different website: open its dashboard.
      router.push(DASHBOARD);
      router.refresh();
    });
  };

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) { setError("Please enter a name."); return; }
    setError("");
    start(async () => {
      const r = await createWorkspace(clean);
      if (!r.ok) { setError(r.error); return; }
      setChosen(r.id);
      close();
      onNavigate?.();
      router.push("/app");
      router.refresh();
    });
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); if (making) { setMaking(false); setError(""); } else close(); return; }
    if (making || !matches.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = (active + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length;
      setActive(n);
      if (!showSearch) list.current?.querySelectorAll<HTMLElement>("[role=option]")[n]?.focus();
    } else if (e.key === "Enter" && showSearch) {
      e.preventDefault();
      const w = matches[Math.min(active, matches.length - 1)];
      if (w) pickWorkspace(w.id);
    }
  };

  if (!current) return null;
  const title = label(current);
  const otherSites = sites.length > 1 ? sites : [];
  return (
    <div ref={wrap} className={cn("relative", variant === "bar" && "min-w-0")} onKeyDown={onKey}>
      {variant === "panel" && <p className="px-1 pb-1.5 text-[11px] font-medium text-ink-3">Workspace</p>}
      <button type="button" onClick={toggle} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-label={`Workspace: ${title}. Switch workspace`}
        data-tip={variant === "rail" && !open ? title : undefined} data-tip-hint={variant === "rail" && !open ? "Switch workspace" : undefined}
        className={cn("group relative flex items-center text-start transition",
          variant === "rail" && "size-10 justify-center rounded-xl hover:bg-soft",
          variant === "panel" && "w-full gap-2.5 rounded-xl bg-panel p-1.5 pe-2 ring-1 ring-inset ring-line hover:bg-soft",
          variant === "bar" && "h-10 min-w-0 max-w-full gap-2 rounded-xl px-1.5 hover:bg-soft",
          open && variant !== "rail" && "bg-soft")}>
        <span className="relative">
          <WorkspaceMark w={current} size={variant === "rail" ? 30 : variant === "bar" ? 28 : 34} />
          {pending && <span className="absolute inset-0 flex items-center justify-center rounded-[9px] bg-panel/70"><Loader2 className="size-4 animate-spin text-accent" /></span>}
        </span>
        {variant !== "rail" && (
          <>
            <span className="min-w-0 flex-1">
              <span className={cn("block truncate font-semibold leading-tight text-ink", variant === "bar" ? "text-[14px]" : "text-[13.5px]")}>{title}</span>
              {variant === "panel" && <span className="mt-0.5 flex items-center gap-1.5 truncate text-[11.5px] leading-tight text-ink-3"><Where w={current} /></span>}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-ink-3 transition group-hover:text-ink-2" />
          </>
        )}
      </button>

      {open && (
        <div className={cn("absolute z-50 w-[312px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl bg-panel shadow-pop ring-1 ring-ink/[.06] animate-palette",
          variant === "rail" ? "start-full top-0 ms-3" : variant === "bar" ? "start-0 top-full mt-1.5" : "inset-x-0 top-full mt-1.5 w-auto")}>
          <div className="flex items-center justify-between px-3.5 pb-1.5 pt-3">
            <p className="text-[11.5px] font-medium text-ink-3">Switch workspace</p>
            <p className="text-[11.5px] tabular-nums text-ink-3">{workspaces.length === 1 ? "1 workspace" : `${workspaces.length} workspaces`}</p>
          </div>
          {showSearch && (
            <div className="px-2.5 pb-1.5">
              <label className="flex h-9 items-center gap-2 rounded-lg bg-soft px-2.5 text-[13px] text-ink-3 focus-within:ring-2 focus-within:ring-accent/30">
                <Search className="size-4 shrink-0" />
                <span className="sr-only">Find a workspace</span>
                <input ref={search} value={query} onChange={(e) => { setQuery(e.target.value); setActive(0); }} placeholder="Find a workspace…"
                  aria-controls={listId} aria-activedescendant={matches[active] ? `${listId}-${matches[active].id}` : undefined}
                  className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-3" />
              </label>
            </div>
          )}
          <ul ref={list} id={listId} role="listbox" aria-label="Your workspaces" className="max-h-[min(320px,45vh)] overflow-y-auto px-1.5 pb-1.5">
            {matches.map((w, i) => {
              const on = w.id === currentWorkspaceId;
              return (
                <li key={w.id} id={`${listId}-${w.id}`} role="option" aria-selected={on} tabIndex={showSearch ? -1 : 0}
                  onClick={() => pickWorkspace(w.id)} onMouseEnter={() => setActive(i)}
                  onKeyDown={(e) => { if (!showSearch && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pickWorkspace(w.id); } }}
                  className={cn("flex cursor-pointer items-center gap-2.5 rounded-xl p-2 outline-none transition", i === active ? "bg-soft" : "", "focus-visible:ring-2 focus-visible:ring-accent/40")}>
                  <WorkspaceMark w={w} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium text-ink">{label(w)}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-ink-3"><Where w={w} /></span>
                  </span>
                  {on && <Check className="size-4 shrink-0 text-accent" strokeWidth={2.5} />}
                </li>
              );
            })}
            {!matches.length && <li className="px-3 py-6 text-center text-[13px] text-ink-3">No workspace matches that.</li>}
          </ul>

          {otherSites.length > 0 && (
            <div className="border-t border-line px-1.5 pb-1.5 pt-2">
              <p className="px-2 pb-1 text-[11.5px] font-medium text-ink-3">{`Websites in ${title}`}</p>
              {otherSites.map((s) => (
                <button key={s.id} type="button" onClick={() => pickSite(s.id)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-start transition hover:bg-soft">
                  <SiteMark site={s} size={24} />
                  <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{s.name}</span>
                  {s.id === currentId && <Check className="size-3.5 shrink-0 text-accent" strokeWidth={2.5} />}
                </button>
              ))}
            </div>
          )}

          {error && <p role="alert" className="mx-3 mb-2 rounded-lg bg-bad-soft px-2.5 py-1.5 text-[12.5px] text-bad">{error}</p>}
          <div className="border-t border-line p-1.5">
            {making ? (
              <form onSubmit={create} className="p-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor={`${listId}-name`} className="text-[13px] font-semibold text-ink">New workspace</label>
                  <button type="button" onClick={() => { setMaking(false); setError(""); }} aria-label="Cancel" className="flex size-7 items-center justify-center rounded-lg text-ink-3 hover:bg-soft hover:text-ink"><X className="size-4" /></button>
                </div>
                <input ref={nameBox} id={`${listId}-name`} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Business or client name" autoComplete="off"
                  className="mt-1.5 h-10 w-full rounded-lg bg-soft px-3 text-[14px] text-ink outline-none ring-1 ring-inset ring-line placeholder:text-ink-3 focus:ring-2 focus:ring-accent/40" />
                <p className="mt-2 text-[12px] leading-snug text-ink-3">{`A separate space with its own website, business notes, enquiries and AI team. It gets the ${newPlan} plan.`}</p>
                <button type="submit" disabled={pending || !name.trim()}
                  className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-ink text-[13px] font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-50">
                  {pending ? <Loader2 className="size-4 animate-spin" /> : <>Create workspace<ArrowRight className="size-3.5 rtl:-scale-x-100" /></>}
                </button>
              </form>
            ) : (
              <>
                <button type="button" onClick={() => { setMaking(true); setError(""); }} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-[13px] font-medium text-ink transition hover:bg-soft"><Plus className="size-4 text-accent" strokeWidth={2.5} />Create a new workspace</button>
                <Link href="/app/settings" onClick={() => { close(); onNavigate?.(); }} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-ink-2 transition hover:bg-soft hover:text-ink"><Settings2 className="size-4 text-ink-3" />Workspace settings</Link>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * The website you're working on, as a dropdown: pick another one to switch to it, or make a new one.
 * Everything under it in the menu (overview, editor, blog, enquiries, apps) is for the one chosen.
 */
export function SitePicker({ sites, currentId, compact, top, onNavigate }: {
  sites: SwitcherSite[]; currentId: string | null; compact?: boolean; onNavigate?: () => void;
  /** In the top bar: "full" shows the name (desktop), "mark" just the picture (phone). The menu opens below. */
  top?: "full" | "mark";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [chosen, setChosen] = useState<string | null>(null);
  const [at, setAt] = useState<{ top: number; left: number } | null>(null);
  const [q, setQ] = useState("");
  const wrap = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = sites.find((s) => s.id === (pending && chosen ? chosen : currentId)) ?? sites[0];

  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);

  const shown = q.trim() ? sites.filter((s) => `${s.name} ${s.host ?? s.slug}`.toLowerCase().includes(q.trim().toLowerCase())) : sites;
  const pick = (id: string) => {
    setOpen(false); setQ("");
    if (id === currentId) return;
    setChosen(id); setError("");
    onNavigate?.();
    start(async () => {
      const r = await switchSite(id);
      if (!r.ok) { setError(r.error); return; }
      // A different website: open its dashboard.
      router.push(DASHBOARD);
      router.refresh();
    });
  };

  if (!current) return null;
  return (
    <div ref={wrap} className="relative">
      <button type="button" aria-haspopup="listbox"
        onClick={(e) => {
          // The icon rail scrolls and clips, so its menu is placed on the screen beside the button.
          if (compact) { const r = e.currentTarget.getBoundingClientRect(); setAt({ top: r.top, left: r.right + 8 }); }
          setOpen((o) => !o);
        }} aria-expanded={open} aria-controls={listId}
        aria-label={`Website: ${current.name}. Choose another website`} data-tip={compact ? current.name : undefined}
        className={cn("group flex items-center text-start transition",
          top === "mark" ? cn("h-10 gap-1 rounded-xl ps-1 pe-1.5 ring-1 ring-line hover:bg-soft", open && "bg-soft ring-accent/40")
          : top === "full" ? cn("h-10 max-w-[18rem] gap-2.5 rounded-xl bg-panel ps-1.5 pe-2.5 shadow-[0_1px_2px_rgba(15,23,42,.06)] ring-1 ring-line hover:ring-accent/35", open && "ring-accent/45")
          : compact ? "size-10 justify-center rounded-xl hover:bg-soft" : cn("w-full gap-3 rounded-2xl bg-panel p-2 pe-1.5 shadow-[0_0_0_1px_rgba(12,14,20,.07),0_1px_2px_rgba(12,14,20,.05),0_4px_12px_-8px_rgba(12,14,20,.2)] transition-shadow hover:shadow-[0_0_0_1px_rgba(12,14,20,.12),0_2px_4px_rgba(12,14,20,.06),0_8px_20px_-10px_rgba(12,14,20,.25)]", open && "shadow-[0_0_0_1.5px_var(--color-accent),0_8px_20px_-10px_rgba(108,71,255,.35)]"))}>
        <MarkDot live={current.status === "published"}><SiteMark site={current} size={top ? 28 : compact ? 30 : 38} /></MarkDot>
        {top === "mark" && (pending ? <Loader2 className="size-3.5 animate-spin text-ink-3" /> : <ChevronsUpDown className="size-3.5 text-ink-3" />)}
        {top === "full" && (
          <>
            <span className="min-w-0">
              <span className="block truncate text-[13.5px] font-semibold leading-tight">{current.name}</span>
              <span className="mt-0.5 flex items-center gap-1 text-[11px] leading-none text-ink-3"><span className={cn("size-1.5 rounded-full", current.status === "published" ? "bg-good" : "bg-ink-3/50")} />{current.status === "published" ? "Online" : "Offline"}</span>
            </span>
            {pending ? <Loader2 className="size-4 shrink-0 animate-spin text-ink-3" /> : <ChevronsUpDown className="size-4 shrink-0 text-ink-3" />}
          </>
        )}
        {!compact && !top && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold leading-tight tracking-[-0.01em]">{current.name}</span>
              <span className="mt-1 flex min-w-0 items-center gap-1.5 text-[11.5px] leading-tight text-ink-3">
                <span className={cn("font-medium", current.status === "published" ? "text-good" : "text-ink-3")}>{current.status === "published" ? "Online" : "Offline"}</span>
                <span aria-hidden className="text-line-2">·</span>
                <span className="truncate">{current.host ?? siteAddress(current.slug)}</span>
              </span>
            </span>
            <span className="grid size-7 shrink-0 place-items-center rounded-lg text-ink-3 transition group-hover:bg-soft group-hover:text-ink">
              {pending ? <Loader2 className="size-4 animate-spin" /> : <ChevronsUpDown className="size-4" />}
            </span>
          </>
        )}
      </button>
      {error && <p role="alert" className="mt-1 px-1 text-[12px] text-bad">{error}</p>}
      {open && (
        <div style={compact && at ? { top: at.top, left: at.left } : undefined}
          className={cn("z-50 overflow-hidden rounded-[18px] bg-panel p-1.5 shadow-[0_0_0_1px_rgba(12,14,20,.07),0_12px_32px_-8px_rgba(12,14,20,.22),0_2px_6px_rgba(12,14,20,.06)] animate-palette",
            top ? cn("absolute top-full mt-2 w-[min(20rem,calc(100vw-1.5rem))]", top === "mark" ? "end-0" : "start-0") : compact ? "fixed w-[18rem]" : "absolute inset-x-0 mt-2")}>
          <div className="flex items-baseline justify-between px-2.5 pb-1.5 pt-2">
            <p className="text-[12.5px] font-semibold text-ink">Switch website</p>
            <p className="text-[11.5px] tabular-nums text-ink-3">{sites.length === 1 ? "1 website" : `${sites.length} websites`}</p>
          </div>
          {sites.length > 5 && (
            <label className="mx-1 mb-1.5 flex h-9 items-center gap-2 rounded-xl bg-soft px-2.5 text-[13px] ring-1 ring-inset ring-transparent focus-within:bg-panel focus-within:ring-accent/40">
              <Search className="size-3.5 shrink-0 text-ink-3" />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a website" aria-label="Find a website" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-3" />
            </label>
          )}
          <ul id={listId} role="listbox" aria-label="Your websites" className="max-h-80 space-y-0.5 overflow-y-auto">
            {shown.map((s) => {
              const on = s.id === current.id;
              return (
                <li key={s.id} role="option" aria-selected={on}>
                  <button type="button" onClick={() => pick(s.id)}
                    className={cn("group/row relative flex w-full items-center gap-3 rounded-xl p-2 text-start transition", on ? "bg-soft" : "hover:bg-soft/70")}>
                    {on && <span aria-hidden className="absolute inset-y-2.5 start-0 w-[3px] rounded-full bg-accent" />}
                    <MarkDot live={s.status === "published"}><SiteMark site={s} size={36} /></MarkDot>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold tracking-[-0.01em]">{s.name}</span>
                      <span className="mt-0.5 block truncate text-[11.5px] text-ink-3">{s.host ?? siteAddress(s.slug)}</span>
                    </span>
                    {on
                      ? <Check className="size-4 shrink-0 text-accent" strokeWidth={2.5} />
                      : <ArrowRight className="size-3.5 shrink-0 -translate-x-1 text-ink-3 opacity-0 transition group-hover/row:translate-x-0 group-hover/row:opacity-100 rtl:-scale-x-100" />}
                  </button>
                </li>
              );
            })}
            {!shown.length && <li className="px-3 py-4 text-center text-[13px] text-ink-3">No websites match</li>}
          </ul>
          <div className="mt-1.5 space-y-0.5 border-t border-line/70 pt-1.5">
            <Link href="/app/sites" onClick={() => { setOpen(false); onNavigate?.(); }}
              className="group/t flex items-center gap-2.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-[13px] font-semibold text-ink-2 transition hover:bg-soft hover:text-ink">
              <SitesIc className="size-[18px] text-ink-3 group-hover/t:text-ink" />All websites
            </Link>
            <Link href="/app/website/new" onClick={() => { setOpen(false); onNavigate?.(); }}
              className="group/t flex items-center gap-2.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-[13px] font-semibold text-accent transition hover:bg-accent-soft">
              <PlusIc className="size-[18px]" data-on />New website
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

/** A website's picture with a small status dot on its corner: green when online, grey when not. */
function MarkDot({ live, children }: { live: boolean; children: React.ReactNode }) {
  return (
    <span className="relative shrink-0">
      {children}
      <span aria-hidden title={live ? "Online" : "Offline"}
        className={cn("absolute -bottom-0.5 -end-0.5 size-2.5 rounded-full ring-2 ring-panel", live ? "bg-good" : "bg-[#c4c7cf]")} />
    </span>
  );
}
