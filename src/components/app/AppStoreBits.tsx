import Link from "next/link";
import { AppIcon } from "@/components/app/AppIcon";
import type { AppDef } from "@/lib/apps/catalog";
import { cn } from "@/lib/utils";

/** The rounded "Get" / "Open" button from app stores. Purely visual: the row around it is the link. */
export function GetPill({ open, light, solid, big, className }: { open?: boolean; light?: boolean; solid?: boolean; big?: boolean; className?: string }) {
  return (
    <span className={cn(
      "inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-[-0.01em] transition",
      big ? "h-9 min-w-[96px] px-5 text-[14.5px]" : "h-8 min-w-[72px] px-4 text-[13.5px]",
      solid ? "bg-accent text-white group-hover:opacity-90" : light ? "bg-white/25 text-white backdrop-blur group-hover:bg-white/35" : "bg-soft text-accent ring-1 ring-inset ring-line group-hover:bg-accent group-hover:text-white",
      className,
    )}>{open ? "Open" : "Get"}</span>
  );
}

/** One app in an app-store list: big icon, name, one-line pitch, and a Get / Open pill. Dividers come from the list. */
export function AppRow({ app, href, open, sub, size = 64, external }: { app: AppDef; href: string; open?: boolean; sub?: string; size?: number; external?: boolean }) {
  const inner = (
    <>
      <AppIcon app={app} size={size} className="transition duration-300 group-hover:scale-[1.04]" />
      <span className="min-w-0 flex-1 self-stretch border-b border-line py-1 group-last:border-transparent">
        <span className="flex h-full items-center gap-3">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15.5px] font-semibold tracking-[-0.01em]">{app.name}</span>
            <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-ink-3">{sub ?? app.tagline}</span>
          </span>
          <GetPill open={open} />
        </span>
      </span>
    </>
  );
  const cls = "group flex items-center gap-4 py-2.5";
  return external ? <a href={href} className={cls}>{inner}</a> : <Link href={href} className={cls}>{inner}</Link>;
}
