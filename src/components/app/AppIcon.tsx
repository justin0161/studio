import { Briefcase, CalendarCheck, House, Mail, Newspaper, MapPinned, QrCode, Rocket, Search, ShoppingBag, Star, Ticket, Users, Workflow, MessageCircle, Megaphone, ReceiptText } from "lucide-react";
import type { AppDef } from "@/lib/apps/catalog";
import { cn } from "@/lib/utils";

const ICONS = { search: Search, calendar: CalendarCheck, star: Star, mail: Mail, users: Users, workflow: Workflow, qr: QrCode, cart: ShoppingBag, directory: MapPinned, home: House, rocket: Rocket, ticket: Ticket, briefcase: Briefcase, pen: Newspaper, chat: MessageCircle, megaphone: Megaphone, receipt: ReceiptText };

/**
 * An app's icon in the style of a phone home screen: a squircle (corner radius about 22% of the
 * size), a colour gradient that is lighter at the top, a soft gloss, a hairline inner edge and a
 * shadow that lifts it off the page. Small sizes (menus) drop the gloss and shadow so they stay
 * crisp at 18–24px.
 */
export function AppIcon({ app, size = 48, className }: { app: Pick<AppDef, "colors" | "icon">; size?: number; className?: string }) {
  const Icon = ICONS[app.icon];
  const small = size <= 26;
  const glyph = Math.round(size * (small ? 0.62 : size <= 40 ? 0.5 : 0.46));
  const [a, b] = app.colors;
  return (
    <span
      aria-hidden
      className={cn("relative inline-flex shrink-0 items-center justify-center overflow-hidden text-white", className)}
      style={{
        width: size, height: size, borderRadius: size * (small ? 0.28 : 0.2237),
        background: `linear-gradient(180deg, ${a} 0%, ${b} 100%)`,
        boxShadow: small
          ? "inset 0 0 0 .5px rgba(0,0,0,.12)"
          : `inset 0 0 0 .5px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.35), 0 ${Math.max(2, size * 0.06)}px ${Math.max(6, size * 0.22)}px -${Math.max(2, size * 0.08)}px ${b}aa, 0 1px 2px rgba(15,23,42,.18)`,
      }}
    >
      {!small && (
        <>
          {/* Gloss: a soft light from the top, and a faint glow behind the symbol */}
          <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent" />
          <span className="pointer-events-none absolute inset-[18%] rounded-full bg-white/15 blur-md" />
        </>
      )}
      <Icon className="relative drop-shadow-[0_1px_1.5px_rgba(0,0,0,.25)]" style={{ width: glyph, height: glyph }} strokeWidth={small ? 2.3 : 2.2} />
    </span>
  );
}
