import { cn } from "@/lib/utils";

/**
 * Whether a website is online. A small raised chip: online has a glossy green light with a slow
 * "on air" ripple; offline has an empty ring, like a light that's switched off. Calm, readable,
 * and the same everywhere in the app.
 */
export function OnlineTag({ online, size = "md", className }: { online: boolean; size?: "sm" | "md"; className?: string }) {
  return (
    <span
      className={cn("status-chip inline-flex shrink-0 items-center rounded-full font-semibold",
        size === "sm" ? "h-5 gap-1.5 pe-2 ps-1.5 text-[10.5px]" : "h-6 gap-1.5 pe-2.5 ps-2 text-[12px]",
        online ? "text-ink" : "text-ink-3", className)}
      data-on={online || undefined}>
      <span aria-hidden className={cn("status-light", size === "sm" && "status-light-sm")} />
      {online ? "Online" : "Offline"}
    </span>
  );
}
