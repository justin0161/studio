import { cn } from "@/lib/utils";

// Calm, distinct colour pairs for people without a photo, picked from their name so it never changes.
const TONES: [string, string][] = [
  ["#6366f1", "#4338ca"], ["#0ea5e9", "#0369a1"], ["#14b8a6", "#0f766e"], ["#22c55e", "#15803d"], ["#f59e0b", "#b45309"],
  ["#f97316", "#c2410c"], ["#ef4444", "#b91c1c"], ["#8b5cf6", "#6d28d9"], ["#64748b", "#334155"], ["#06b6d4", "#0e7490"],
];

export function initials(name: string) {
  const parts = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

function tone(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

/** A person's photo, or their initials on a colour picked from their name. */
export function UserAvatar({ name, photo, size = 36, online, className }: { name: string; photo?: string | null; size?: number; online?: boolean; className?: string }) {
  const [a, b] = tone(name || "?");
  return (
    <span className={cn("relative inline-flex shrink-0", className)} style={{ width: size, height: size }}>
      {photo ? (
        <img src={photo} alt="" className="size-full rounded-full object-cover ring-2 ring-panel shadow-[0_2px_8px_-2px_rgba(15,23,42,.35)]" />
      ) : (
        <span aria-hidden className="flex size-full items-center justify-center rounded-full font-semibold tracking-[0.02em] text-white ring-2 ring-panel shadow-[0_2px_8px_-2px_rgba(15,23,42,.35)]"
          style={{ background: `linear-gradient(150deg, ${a}, ${b})`, fontSize: Math.round(size * 0.38) }}>
          {initials(name)}
        </span>
      )}
      {online && <span aria-hidden className="absolute -bottom-px -end-px rounded-full bg-[#22c55e] ring-2 ring-panel" style={{ width: Math.max(8, size * 0.28), height: Math.max(8, size * 0.28) }} />}
    </span>
  );
}
