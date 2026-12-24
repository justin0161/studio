import { cn } from "@/lib/utils";

/**
 * Whether a website is online: a calm pill with a live green dot that gently pulses,
 * or a grey dot when it's offline (a draft, or a connected site that hasn't checked in).
 */
export function OnlineTag({ online, size = "md", className }: { online: boolean; size?: "sm" | "md"; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full font-medium ring-1 ring-inset",
      size === "sm" ? "px-1.5 py-px text-[10.5px]" : "px-2 py-0.5 text-[11.5px]",
      online ? "bg-good-soft/70 text-good ring-good/20" : "bg-soft text-ink-3 ring-line", className)}>
      <span className="relative flex size-1.5">
        {online && <span className="absolute inline-flex size-full animate-ping rounded-full bg-good opacity-60" />}
        <span className={cn("relative inline-flex size-1.5 rounded-full", online ? "bg-good shadow-[0_0_6px_var(--good)]" : "bg-ink-3/50")} />
      </span>
      {online ? "Online" : "Offline"}
    </span>
  );
}
