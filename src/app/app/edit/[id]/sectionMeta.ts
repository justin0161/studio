import {
  BarChart3, Box, GalleryHorizontal, SplitSquareHorizontal, ListOrdered, Columns4, ListCollapse, Image as ImageIc, Boxes, CircleHelp, Clapperboard, Orbit, Rocket, Columns2, Images, LayoutGrid, Mail, Megaphone, MoveHorizontal, PanelTop, Quote, Tag, Users, type LucideIcon,
} from "lucide-react";
import type { Section, SectionType } from "@/lib/site/schema";

/** An icon and a colour for each kind of section, so the outline reads at a glance. */
export const SECTION_ICON: Record<SectionType, { icon: LucideIcon; tint: string }> = {
  hero: { icon: PanelTop, tint: "bg-[#eef3ff] text-[#5b4cff]" },
  features: { icon: LayoutGrid, tint: "bg-[#e0f2fe] text-[#0369a1]" },
  textImage: { icon: Columns2, tint: "bg-[#ecfdf5] text-[#047857]" },
  stats: { icon: BarChart3, tint: "bg-[#fff7ed] text-[#c2410c]" },
  gallery: { icon: Images, tint: "bg-[#fdf2f8] text-[#be185d]" },
  testimonials: { icon: Quote, tint: "bg-[#fefce8] text-[#a16207]" },
  pricing: { icon: Tag, tint: "bg-[#f0fdf4] text-[#15803d]" },
  team: { icon: Users, tint: "bg-[#eff5ff] text-[#6d28d9]" },
  faq: { icon: CircleHelp, tint: "bg-[#f5f2ff] text-[#5a35e8]" },
  cta: { icon: Megaphone, tint: "bg-[#fff1f2] text-[#be123c]" },
  contact: { icon: Mail, tint: "bg-[#f0f9ff] text-[#0e7490]" },
  marquee: { icon: MoveHorizontal, tint: "bg-[#f4f4f5] text-[#52525b]" },
  story: { icon: Clapperboard, tint: "bg-[#1c1917] text-[#fbbf24]" },
  showcase: { icon: Box, tint: "bg-[#1e1b4b] text-[#a5b4fc]" },
  orbit: { icon: Orbit, tint: "bg-[#082f49] text-[#7dd3fc]" },
  depth: { icon: Rocket, tint: "bg-[#2e1065] text-[#e9d5ff]" },
  space: { icon: Boxes, tint: "bg-[#0f172a] text-[#99f6e4]" },
  banner: { icon: ImageIc, tint: "bg-[#fef3c7] text-[#b45309]" },
  slider: { icon: GalleryHorizontal, tint: "bg-[#fae8ff] text-[#a21caf]" },
  compare: { icon: SplitSquareHorizontal, tint: "bg-[#ecfeff] text-[#0e7490]" },
  steps: { icon: ListOrdered, tint: "bg-[#eef2ff] text-[#4338ca]" },
  panels: { icon: Columns4, tint: "bg-[#ffe4e6] text-[#be123c]" },
  reveal: { icon: ListCollapse, tint: "bg-[#f0fdfa] text-[#0f766e]" },
};

/** A one-line reminder of what a section says, e.g. its headline. */
export function sectionSummary(s: Section): string {
  const p = s.props as unknown as Record<string, unknown>;
  for (const k of ["heading", "eyebrow", "subheading", "text"]) {
    const v = p[k];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  const items = (p.items ?? p.images ?? p.members ?? p.plans ?? p.scenes) as unknown[] | undefined;
  if (Array.isArray(items) && items.length) return `${items.length} item${items.length === 1 ? "" : "s"}`;
  return "";
}
