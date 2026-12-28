import { Play } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import type { MemberId } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

/**
 * Small drawn pictures used instead of plain icons in tiles: each shows a little of what the
 * thing does (an article, a chart, a stack of photos, where a photo goes on the page).
 * All decorative: give the tile a text label.
 */

const tile = "relative block shrink-0 overflow-hidden rounded-xl ring-1 ring-black/[.06] dark:ring-white/10";

/** A mini blog post: a picture block and lines of text. */
export function ArticleGlyph({ tint = "#8b5cf6", className }: { tint?: string; className?: string }) {
  return (
    <span aria-hidden className={cn(tile, "size-11 bg-panel p-1.5", className)}>
      <i className="block h-3.5 rounded-[4px] transition-transform duration-300 group-hover:scale-x-105" style={{ background: `linear-gradient(135deg, ${tint}, ${tint}99)` }} />
      <i className="mt-1 block h-1 w-full rounded-full bg-ink/20" />
      <i className="mt-[3px] block h-1 w-3/4 rounded-full bg-ink/10" />
      <i className="mt-[3px] block h-1 w-5/6 rounded-full bg-ink/10" />
    </span>
  );
}

/** A mini visitors chart: rising bars and a line. */
export function ChartGlyph({ tint = "#10b981", className }: { tint?: string; className?: string }) {
  return (
    <span aria-hidden className={cn(tile, "flex size-11 items-end gap-[3px] bg-panel px-1.5 pb-1.5 pt-3", className)}>
      {[35, 55, 45, 75, 95].map((h, k) => (
        <i key={k} className="block flex-1 origin-bottom rounded-t-[3px] transition-transform duration-300 group-hover:scale-y-110" style={{ height: `${h}%`, background: k === 4 ? tint : `${tint}55`, transitionDelay: `${k * 30}ms` }} />
      ))}
      <i className="absolute end-1 top-1 size-1.5 rounded-full" style={{ background: tint, boxShadow: `0 0 0 3px ${tint}33` }} />
    </span>
  );
}

/** Teammates' faces, overlapping. */
export function FacesGlyph({ ids = ["pip", "millie", "ace"] as MemberId[], className }: { ids?: MemberId[]; className?: string }) {
  return (
    <span aria-hidden className={cn("relative block h-11 w-[52px] shrink-0", className)}>
      {ids.slice(0, 3).map((id, k) => (
        <span key={id} className="absolute grid size-8 place-items-center rounded-full bg-soft ring-2 ring-panel transition-transform duration-300 group-hover:-translate-y-0.5"
          style={{ left: k * 10, top: k % 2 ? 10 : 2, zIndex: 3 - k, transitionDelay: `${k * 40}ms` }}>
          <EmployeeAvatar id={id} still className="size-10" />
        </span>
      ))}
    </span>
  );
}

/** One teammate in a chat bubble. */
export function ChatGlyph({ id = "maxxe" as MemberId, className }: { id?: MemberId; className?: string }) {
  return (
    <span aria-hidden className={cn("relative block size-11 shrink-0", className)}>
      <span className="absolute inset-0 rounded-[14px] rounded-bl-[4px] bg-accent-soft ring-1 ring-accent/15" />
      <EmployeeAvatar id={id} still className="absolute inset-0.5 size-14 transition-transform duration-300 group-hover:scale-110" />
      <span className="absolute -end-1 -top-1 flex gap-[2px] rounded-full bg-panel px-1 py-[3px] shadow-sm ring-1 ring-line">
        {[0, 1, 2].map((k) => <i key={k} className="size-[3px] rounded-full bg-accent" />)}
      </span>
    </span>
  );
}

/** A little landscape picture: sky, sun and hills. */
function Picture({ hue, className }: { hue: string; className?: string }) {
  return (
    <span className={cn("relative block overflow-hidden", className)} style={{ background: `linear-gradient(180deg, ${hue}33, ${hue}14)` }}>
      <i className="absolute end-[18%] top-[18%] size-[22%] rounded-full bg-[#fbbf24]" />
      <i className="absolute -bottom-[30%] -start-[10%] h-[70%] w-[70%] rotate-45 rounded-[20%]" style={{ background: `${hue}aa` }} />
      <i className="absolute -bottom-[36%] end-[-14%] h-[70%] w-[64%] rotate-45 rounded-[20%]" style={{ background: hue }} />
    </span>
  );
}

/** A fanned stack of photos, with a video on top. Spreads a little on hover. */
export function PhotoStackGlyph({ className, size = 56 }: { className?: string; size?: number }) {
  const card = "absolute inset-[14%] overflow-hidden rounded-[22%] bg-panel p-[6%] shadow-[0_6px_14px_-8px_rgba(12,14,20,.45)] ring-1 ring-black/[.06] transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)]";
  return (
    <span aria-hidden className={cn("relative block shrink-0", className)} style={{ width: size, height: size }}>
      <span className={cn(card, "-rotate-[14deg] -translate-x-[16%] group-hover:-translate-x-[24%] group-hover:-rotate-[20deg]")}><Picture hue="#10b981" className="size-full rounded-[18%]" /></span>
      <span className={cn(card, "rotate-[14deg] translate-x-[16%] group-hover:translate-x-[24%] group-hover:rotate-[20deg]")}><Picture hue="#f59e0b" className="size-full rounded-[18%]" /></span>
      <span className={cn(card, "z-10 group-hover:-translate-y-[6%]")}>
        <Picture hue="#6c47ff" className="size-full rounded-[18%]" />
        <span className="absolute inset-0 grid place-items-center"><span className="grid size-[36%] place-items-center rounded-full bg-white/90 text-[#6c47ff] shadow"><Play className="size-[55%] fill-current" /></span></span>
      </span>
    </span>
  );
}

/** Where a photo goes on the page: a tiny page with that spot filled in. */
export function SpotGlyph({ spot, className }: { spot: "banner" | "about" | "gallery" | "logo"; className?: string }) {
  const on = "bg-accent";
  const off = "bg-ink/10";
  return (
    <span aria-hidden className={cn("relative block h-8 w-10 shrink-0 overflow-hidden rounded-md bg-panel p-[3px] ring-1 ring-line", className)}>
      <span className="flex items-center gap-[2px]">
        <i className={cn("block size-[5px] rounded-[1.5px]", spot === "logo" ? on : off)} />
        <i className="ms-auto block h-[2px] w-3 rounded-full bg-ink/15" />
      </span>
      {spot === "banner" && <i className={cn("mt-[3px] block h-[11px] rounded-[2px]", on)} />}
      {spot !== "banner" && <i className={cn("mt-[3px] block h-[5px] rounded-[2px]", off)} />}
      {spot === "about" ? (
        <span className="mt-[3px] flex gap-[3px]"><i className={cn("block h-[10px] w-[13px] rounded-[2px]", on)} /><span className="flex-1 space-y-[2px] pt-[1px]"><i className="block h-[2px] rounded-full bg-ink/15" /><i className="block h-[2px] w-2/3 rounded-full bg-ink/15" /></span></span>
      ) : spot === "gallery" ? (
        <span className="mt-[3px] grid grid-cols-3 gap-[2px]">{[0, 1, 2, 3, 4, 5].map((k) => <i key={k} className={cn("block h-[4px] rounded-[1px]", on)} />)}</span>
      ) : spot === "logo" ? (
        <span className="mt-[3px] block space-y-[2px]"><i className="block h-[2px] rounded-full bg-ink/15" /><i className="block h-[2px] w-2/3 rounded-full bg-ink/15" /></span>
      ) : null}
    </span>
  );
}

/** A tiny website in a theme's colours: a menu bar, a coloured banner with a button, and a few lines. */
function MiniSite({ hue, dark = false }: { hue: string; dark?: boolean }) {
  return (
    <span className={cn("flex size-full flex-col gap-[7%] rounded-[16%] p-[9%]", dark ? "bg-[#17171c]" : "bg-white")}>
      <span className="flex items-center gap-[6%]"><i className="block size-[12%] rounded-full" style={{ background: hue }} /><i className={cn("ms-auto block h-[6%] w-[34%] rounded-full", dark ? "bg-white/25" : "bg-black/12")} /></span>
      <span className="relative block flex-[1.3] rounded-[14%]" style={{ background: `linear-gradient(140deg, ${hue}, color-mix(in srgb, ${hue} 60%, #000))` }}>
        <i className="absolute bottom-[16%] start-[12%] block h-[18%] w-[38%] rounded-full bg-white/90" />
      </span>
      <span className="grid flex-1 grid-cols-3 gap-[7%]">{[0, 1, 2].map((k) => <i key={k} className="block rounded-[18%]" style={{ background: `color-mix(in srgb, ${hue} ${dark ? 45 : 22}%, ${dark ? "#17171c" : "#fff"})` }} />)}</span>
    </span>
  );
}

/** The Themes Library: three ready-made websites fanned out like cards, each in its own colours. */
export function ThemesGlyph({ className, size = 56 }: { className?: string; size?: number }) {
  const card = "absolute inset-[12%] overflow-hidden rounded-[18%] shadow-[0_8px_18px_-10px_rgba(12,14,20,.5)] ring-1 ring-black/[.07] transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)]";
  return (
    <span aria-hidden className={cn("relative block shrink-0", className)} style={{ width: size, height: size }}>
      <span className={cn(card, "-rotate-[13deg] -translate-x-[17%] translate-y-[3%] group-hover:-translate-x-[24%] group-hover:-rotate-[18deg]")}><MiniSite hue="#f97316" /></span>
      <span className={cn(card, "rotate-[13deg] translate-x-[17%] translate-y-[3%] group-hover:translate-x-[24%] group-hover:rotate-[18deg]")}><MiniSite hue="#10b981" dark /></span>
      <span className={cn(card, "z-10 group-hover:-translate-y-[6%]")}><MiniSite hue="#6c47ff" /></span>
    </span>
  );
}
