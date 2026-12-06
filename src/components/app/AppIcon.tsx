import { Briefcase, CalendarCheck, House, Mail, MapPinned, QrCode, Rocket, Search, ShoppingBag, Star, Ticket, Users, Workflow } from "lucide-react";
import type { AppDef } from "@/lib/apps/catalog";
import { cn } from "@/lib/utils";

const ICONS = { search: Search, calendar: CalendarCheck, star: Star, mail: Mail, users: Users, workflow: Workflow, qr: QrCode, cart: ShoppingBag, directory: MapPinned, home: House, rocket: Rocket, ticket: Ticket, briefcase: Briefcase };

/** An app's icon tile: its own gradient, a glossy top edge and a crisp white glyph. */
export function AppIcon({ app, size = 48, className }: { app: Pick<AppDef, "colors" | "icon">; size?: number; className?: string }) {
  const Icon = ICONS[app.icon];
  return (
    <span
      aria-hidden
      className={cn("relative inline-flex shrink-0 items-center justify-center overflow-hidden text-white shadow-[0_1px_0_rgba(255,255,255,.35)_inset,0_8px_20px_-10px_rgba(0,0,0,.45)]", className)}
      style={{ width: size, height: size, borderRadius: size * 0.27, background: `linear-gradient(140deg, ${app.colors[0]}, ${app.colors[1]})` }}
    >
      <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent" />
      <Icon className="relative" style={{ width: size * 0.46, height: size * 0.46 }} strokeWidth={2.4} />
    </span>
  );
}
