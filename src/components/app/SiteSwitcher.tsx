"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { Check, ChevronsUpDown, Crown, LayoutGrid, Link2, Loader2, Plus, Search } from "lucide-react";
import { switchSite } from "@/app/actions/current-site";
import { pathAfterSwitch } from "@/lib/site-switch";
import { siteAddress } from "@/lib/domains";
import { cn } from "@/lib/utils";

export type SwitcherSite = { id: string; name: string; slug: string; status: string; /** A connected website (built elsewhere): its own address. */ host?: string | null; look?: Look };

/** A steady colour for each website, so they're easy to tell apart at a glance. */
const TINTS = [
  ["#ede9fe", "#5b21b6"], ["#dcfce7", "#166534"], ["#e0f2fe", "#075985"], ["#fef3c7", "#92400e"],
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

function Status({ live, connected }: { live: boolean; connected?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-[11px] font-medium", live ? "text-good" : "text-ink-3")}>
      <span className={cn("size-1.5 rounded-full", live ? "bg-good" : "bg-[#f59e0b]")} />{connected ? (live ? "Connected" : "Not connected") : live ? "Live" : "Draft"}
    </span>
  );
}

type Props = {
  sites: SwitcherSite[];
  currentId: string | null;
  /** "panel": the full sidebar. "rail": the icon column. "bar": the phone top bar. */
  variant: "panel" | "rail" | "bar";
  /** The plan has no room for another website. */
  full: boolean;
  canCreate: boolean;
  onNavigate?: () => void;
};

/**
 * Like switching stores in Shopify: shows the website the dashboard is looking at, and lists
 * every website in the workspace. Picking one makes the whole dashboard about that website.
 */
export function SiteSwitcher({ sites, currentId, variant, full, canCreate, onNavigate }: Props) {
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [pending, start] = useTransition();
  const [chosen, setChosen] = useState<string | null>(null);
  const [error, setError] = useState("");
  const wrap = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();

  // While a switch is on its way the new website shows straight away.
  const shownId = pending && chosen ? chosen : currentId;
  const current = sites.find((s) => s.id === shownId) ?? null;
  const showSearch = sites.length > 5;
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? sites.filter((s) => `${s.name} ${s.slug}`.toLowerCase().includes(q)) : sites;
  }, [sites, query]);

  const close = useCallback(() => { setOpen(false); setQuery(""); setError(""); }, []);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) close(); };
    document.addEventListener("mousedown", down);
    return () => document.removeEventListener("mousedown", down);
  }, [open, close]);
  useEffect(() => {
    if (!open) return;
    if (showSearch) search.current?.focus();
    else list.current?.querySelector<HTMLElement>("[aria-selected=true], [role=option]")?.focus();
  }, [open, showSearch]);

  const toggle = () => {
    if (open) return close();
    setActive(Math.max(0, sites.findIndex((s) => s.id === currentId)));
    setOpen(true);
  };

  const pick = (id: string) => {
    if (id === currentId) { close(); return; }
    setChosen(id);
    setError("");
    close();
    onNavigate?.();
    start(async () => {
      const r = await switchSite(id);
      if (!r.ok) { setError(r.error); setOpen(true); return; }
      const next = pathAfterSwitch(path);
      if (next !== path) router.push(next);
      router.refresh();
    });
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (!matches.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = (active + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length;
      setActive(n);
      if (!showSearch) list.current?.querySelectorAll<HTMLElement>("[role=option]")[n]?.focus();
    } else if (e.key === "Enter" && showSearch) {
      e.preventDefault();
      const s = matches[Math.min(active, matches.length - 1)];
      if (s) pick(s.id);
    }
  };

  // No websites yet: one clear way to make the first.
  if (!current) {
    if (variant === "rail") return null;
    return (
      <Link href="/app/create" onClick={onNavigate}
        className={cn("flex items-center gap-2.5 rounded-xl border border-dashed border-line-2 text-start transition hover:border-accent/50 hover:bg-accent-soft/30", variant === "bar" ? "h-10 min-w-0 px-2.5" : "w-full p-2")}>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-accent-soft text-accent"><Plus className="size-4" strokeWidth={2.5} /></span>
        <span className="min-w-0 truncate text-[13px] font-semibold">Create your first website</span>
      </Link>
    );
  }

  const live = current.status === "published";
  return (
    <div ref={wrap} className={cn("relative", variant === "bar" && "min-w-0")} onKeyDown={onKey}>
      {variant === "panel" && <p className="px-1 pb-1.5 text-[11px] font-medium text-ink-3">Working on</p>}
      <button type="button" onClick={toggle} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-label={`Website: ${current.name}. Switch website`}
        className={cn("group relative flex items-center text-start transition",
          variant === "rail" && "size-10 justify-center rounded-xl hover:bg-soft",
          variant === "panel" && "w-full gap-2.5 rounded-xl bg-panel p-1.5 pe-2 ring-1 ring-inset ring-line hover:bg-soft",
          variant === "bar" && "h-10 min-w-0 max-w-full gap-2 rounded-xl px-1.5 hover:bg-soft",
          open && variant !== "rail" && "bg-soft")}>
        <span className="relative">
          <SiteMark site={current} size={variant === "rail" ? 30 : variant === "bar" ? 28 : 34} />
          {pending && <span className="absolute inset-0 flex items-center justify-center rounded-[9px] bg-panel/70"><Loader2 className="size-4 animate-spin text-accent" /></span>}
        </span>
        {variant !== "rail" && (
          <>
            <span className="min-w-0 flex-1">
              <span className={cn("block truncate font-semibold leading-tight text-ink", variant === "bar" ? "text-[14px]" : "text-[13.5px]")}>{current.name}</span>
              {variant === "panel" && <span className="mt-0.5 flex items-center gap-1.5 truncate text-[11.5px] leading-tight text-ink-3"><Status live={live} connected={Boolean(current.host)} /><span className="truncate">{current.host ?? siteAddress(current.slug)}</span></span>}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-ink-3 transition group-hover:text-ink-2" />
          </>
        )}
        {variant === "rail" && !open && (
          <span role="tooltip" className="pointer-events-none absolute start-full top-1/2 z-50 ms-3 -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[12px] font-medium text-on-ink opacity-0 shadow-pop transition duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
            {`${current.name} · Switch website`}
          </span>
        )}
      </button>

      {open && (
        <div className={cn("absolute z-50 w-[300px] max-w-[calc(100vw-24px)] overflow-hidden rounded-2xl bg-panel shadow-pop ring-1 ring-ink/[.06] animate-palette",
          variant === "rail" ? "start-full top-0 ms-3" : variant === "bar" ? "start-0 top-full mt-1.5" : "inset-x-0 top-full mt-1.5 w-auto")}>
          <div className="flex items-center justify-between px-3.5 pb-1.5 pt-3">
            <p className="text-[11.5px] font-medium text-ink-3">Switch website</p>
            <p className="text-[11.5px] tabular-nums text-ink-3">{sites.length === 1 ? "1 website" : `${sites.length} websites`}</p>
          </div>
          {showSearch && (
            <div className="px-2.5 pb-1.5">
              <label className="flex h-9 items-center gap-2 rounded-lg bg-soft px-2.5 text-[13px] text-ink-3 focus-within:ring-2 focus-within:ring-accent/30">
                <Search className="size-4 shrink-0" />
                <span className="sr-only">Find a website</span>
                <input ref={search} value={query} onChange={(e) => { setQuery(e.target.value); setActive(0); }} placeholder="Find a website…"
                  aria-controls={listId} aria-activedescendant={matches[active] ? `${listId}-${matches[active].id}` : undefined}
                  className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-3" />
              </label>
            </div>
          )}
          <ul ref={list} id={listId} role="listbox" aria-label="Your websites" className="max-h-[min(340px,50vh)] overflow-y-auto px-1.5 pb-1.5">
            {matches.map((s, i) => {
              const on = s.id === currentId;
              return (
                <li key={s.id} id={`${listId}-${s.id}`} role="option" aria-selected={on} tabIndex={showSearch ? -1 : 0}
                  onClick={() => pick(s.id)} onMouseEnter={() => setActive(i)}
                  onKeyDown={(e) => { if (!showSearch && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(s.id); } }}
                  className={cn("flex cursor-pointer items-center gap-2.5 rounded-xl p-2 outline-none transition", i === active ? "bg-soft" : "", "focus-visible:ring-2 focus-visible:ring-accent/40")}>
                  <SiteMark site={s} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium text-ink">{s.name}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-ink-3"><Status live={s.status === "published"} connected={Boolean(s.host)} /><span className="truncate">{s.host ?? siteAddress(s.slug)}</span></span>
                  </span>
                  {on && <Check className="size-4 shrink-0 text-accent" strokeWidth={2.5} />}
                </li>
              );
            })}
            {!matches.length && <li className="px-3 py-6 text-center text-[13px] text-ink-3">No website matches that.</li>}
          </ul>
          {error && <p role="alert" className="mx-3 mb-2 rounded-lg bg-bad-soft px-2.5 py-1.5 text-[12.5px] text-bad">{error}</p>}
          <div className="border-t border-line p-1.5">
            {canCreate && (full
              ? <Link href="/app/billing" onClick={() => { close(); onNavigate?.(); }} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-ink-2 transition hover:bg-soft hover:text-ink"><Crown className="size-4 text-accent" />Upgrade for more websites</Link>
              : <Link href="/app/create" onClick={() => { close(); onNavigate?.(); }} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-ink transition hover:bg-soft"><Plus className="size-4 text-accent" strokeWidth={2.5} />Create a new website</Link>)}
            {canCreate && !full && <Link href="/app/connect" onClick={() => { close(); onNavigate?.(); }} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-ink-2 transition hover:bg-soft hover:text-ink"><Link2 className="size-4 text-ink-3" />Connect a website you already have</Link>}
            <Link href="/app/sites" onClick={() => { close(); onNavigate?.(); }} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-ink-2 transition hover:bg-soft hover:text-ink"><LayoutGrid className="size-4 text-ink-3" />See all websites</Link>
          </div>
        </div>
      )}
    </div>
  );
}
