import { Briefcase, CalendarCheck, House, Mail, MapPinned, QrCode, Rocket, Search, ShoppingBag, Star, Ticket, Users, Workflow } from "lucide-react";
import type { AppDef } from "@/lib/apps/catalog";
import { cn } from "@/lib/utils";

const ICONS = { search: Search, calendar: CalendarCheck, star: Star, mail: Mail, users: Users, workflow: Workflow, qr: QrCode, cart: ShoppingBag, directory: MapPinned, home: House, rocket: Rocket, ticket: Ticket, briefcase: Briefcase };

/**
 * An app's icon tile: one colour family per app (light at the top, deeper at the bottom), a fine edge and a white
 * symbol. Small sizes (menus) get a bigger, slightly bolder symbol and no shine, so they stay crisp at 18–24px.
 */
export function AppIcon({ app, size = 48, className }: { app: Pick<AppDef, "colors" | "icon">; size?: number; className?: string }) {
  const Icon = ICONS[app.icon];
  const small = size <= 26;
  const glyph = Math.round(size * (small ? 0.64 : size <= 40 ? 0.52 : 0.46));
  return (
    <span
      aria-hidden
      className={cn("relative inline-flex shrink-0 items-center justify-center overflow-hidden text-white", !small && "shadow-[0_6px_16px_-8px_rgba(15,23,42,.45)]", className)}
      style={{
        width: size, height: size, borderRadius: size * (small ? 0.3 : 0.26),
        background: `linear-gradient(165deg, ${app.colors[0]} 0%, ${app.colors[1]} 100%)`,
        boxShadow: small ? "inset 0 0 0 .5px rgba(0,0,0,.12)" : "inset 0 0 0 1px rgba(255,255,255,.12), inset 0 1px 0 rgba(255,255,255,.28)",
      }}
    >
      {!small && <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_20%_0%,rgba(255,255,255,.22),transparent_55%)]" />}
      <Icon className="relative drop-shadow-[0_1px_1px_rgba(0,0,0,.18)]" style={{ width: glyph, height: glyph }} strokeWidth={small ? 2.3 : 2.1} />
    </span>
  );
}
