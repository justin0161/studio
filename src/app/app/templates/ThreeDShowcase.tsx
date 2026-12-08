import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRight, Box } from "lucide-react";
import { unsplash } from "@/lib/site/photos";
import { DIMENSIONS, type DimensionKey } from "@/lib/site/three-d";
import { cn } from "@/lib/utils";
import { DIMENSION_LABELS } from "./labels";

export type DimensionTile = { key: DimensionKey; count: number; href: string; photos: string[] };

const img = (id: string) => unsplash(id, 240, 300);

/** A tiny, looping version of each kind of 3D, made from real photos from a theme that uses it. */
function Mini({ kind, photos }: { kind: DimensionKey; photos: string[] }) {
  const p = (i: number) => img(photos[i % photos.length]);
  const card = (i: number, cls: string, style?: CSSProperties) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={i} src={p(i)} alt="" decoding="async" className={cn("absolute object-cover", cls)} style={style} />
  );
  switch (kind) {
    case "cube":
      return <div className="d3-cube">{[0, 1, 2, 3].map((i) => card(i, "d3-cube-face", { "--k": i } as CSSProperties))}<span className="d3-cube-lid" /></div>;
    case "helix":
      return <div className="d3-helix">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => card(i, "d3-helix-card", { "--k": i } as CSSProperties))}</div>;
    case "orbit":
      return <div className="d3-ring">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => card(i, "d3-ring-card", { "--k": i } as CSSProperties))}</div>;
    case "stack":
      return <div className="d3-deck">{[3, 2, 1, 0].map((i) => card(i, "d3-deck-card", { "--k": i } as CSSProperties))}</div>;
    case "wall":
      return (
        <div className="d3-wall">
          {[0, 1, 2, 3].map((c) => <div key={c} className={c % 2 ? "d3-wall-col d3-wall-up" : "d3-wall-col"}>{[0, 1, 2, 3].map((r) => card(c * 2 + r, "d3-wall-tile"))}</div>)}
        </div>
      );
    case "depth":
      return <div className="d3-depth">{[0, 1, 2, 3, 4].map((i) => card(i, "d3-fly", { "--k": i, left: `${[22, 70, 36, 62, 48][i]}%`, top: `${[34, 62, 68, 30, 50][i]}%` } as CSSProperties))}</div>;
    case "showcase":
      return (
        <div className="d3-coin">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <span key={k} className="d3-coin-edge" style={{ transform: `translateZ(${(k - 3.5) * 1.4}px)` }} />)}
          {card(0, "d3-coin-face")}
          {card(1, "d3-coin-face d3-coin-back")}
        </div>
      );
    case "story":
      return <div className="d3-story">{[0, 1, 2].map((i) => card(i, "d3-scene", { "--k": i } as CSSProperties))}</div>;
  }
}

/** The "3D themes" section of the theme library: one tile per kind of 3D, each playing a small demo. */
export function ThreeDShowcase({ tiles, active, allHref, total }: { tiles: DimensionTile[]; active?: string; allHref: string; total: number }) {
  return (
    <section aria-labelledby="d3-title" className="mt-6 overflow-hidden rounded-3xl bg-[#0f0e14] p-5 text-white ring-1 ring-white/10 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-semibold uppercase tracking-[0.14em] text-white/80"><Box className="size-3.5" />New</p>
          <h2 id="d3-title" className="mt-3 text-[1.6rem] font-semibold tracking-[-0.02em] sm:text-[1.9rem]">3D themes</h2>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-white/65">
            Websites with real depth. Your own photos become objects that turn, climb, deal and fly as visitors scroll. Built with plain CSS, so they stay quick, and they hold still for visitors who prefer less motion.
          </p>
        </div>
        <Link href={allHref} scroll={false} className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold transition", active === "any" ? "bg-white text-zinc-950" : "bg-white/10 text-white hover:bg-white/20")}>
          All 3D themes <span className="tabular-nums opacity-60">{total}</span><ArrowRight className="size-4 rtl:rotate-180" />
        </Link>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((t) => {
          const d = DIMENSIONS.find((x) => x.key === t.key)!;
          const on = active === t.key;
          return (
            <Link key={t.key} href={t.href} scroll={false} aria-pressed={on}
              className={cn("group rounded-2xl p-2 ring-1 transition", on ? "bg-white/[.12] ring-white/60" : "bg-white/[.04] ring-white/10 hover:bg-white/[.08] hover:ring-white/25", !t.count && "pointer-events-none opacity-40")}>
              <div className="d3-tile relative h-32 overflow-hidden rounded-xl bg-[radial-gradient(120%_90%_at_50%_0%,#2a2640,#121019)] sm:h-36">
                {t.photos.length > 0 && <Mini kind={t.key} photos={t.photos} />}
              </div>
              <div className="px-1.5 pb-1 pt-3">
                <p className="flex items-center justify-between gap-2 text-[14px] font-semibold">{DIMENSION_LABELS[t.key]?.label ?? d.label}<span className="text-[12px] font-medium tabular-nums text-white/50">{t.count}</span></p>
                <p className="mt-0.5 text-[12.5px] leading-snug text-white/55">{DIMENSION_LABELS[t.key]?.text ?? d.text}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
