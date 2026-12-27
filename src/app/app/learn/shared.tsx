import { BarChart3, CalendarCheck, Files, Ghost, Globe, Link2, Palette, PencilLine, Rocket, Search, Sparkles, Star, Users, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  rocket: Rocket, pencil: PencilLine, sparkles: Sparkles, palette: Palette, files: Files, globe: Globe, link: Link2,
  search: Search, calendar: CalendarCheck, star: Star, users: Users, chart: BarChart3, ghost: Ghost,
};

// Written out in full so Tailwind sees every class.
const TONES: Record<string, { className: string }> = {
  violet: { className: "from-violet-500 to-slate-600" }, sky: { className: "from-sky-500 to-violet-500" }, fuchsia: { className: "from-violet-400 to-violet-700" },
  rose: { className: "from-rose-500 to-orange-500" }, amber: { className: "from-amber-500 to-orange-500" }, emerald: { className: "from-emerald-500 to-teal-500" },
  cyan: { className: "from-cyan-500 to-sky-500" }, teal: { className: "from-violet-500 to-emerald-500" }, blue: { className: "from-violet-500 to-violet-500" },
  orange: { className: "from-orange-500 to-amber-600" }, indigo: { className: "from-violet-500 to-violet-600" }, lime: { className: "from-lime-500 to-emerald-500" },
  purple: { className: "from-slate-600 to-violet-600" },
};

export function CourseIcon({ icon, tone, className }: { icon: string; tone: string; className?: string }) {
  const I = ICONS[icon] ?? Sparkles;
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-[0_6px_16px_-8px_rgba(23,37,84,.6)]", (TONES[tone] ?? TONES.violet).className, className ?? "size-10")}>
      <I className="size-[45%]" aria-hidden />
    </span>
  );
}
