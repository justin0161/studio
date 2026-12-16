import { ScanSearch } from "lucide-react";

/**
 * Laid over a picture of the owner's website on Home: a faint grid, scanner corner marks and a glowing
 * line sweeping down it, so the website always looks like it's being looked after. The badge says only
 * what's true: when Ghozio last read the website, or that this is his view of it.
 */
export function ScanOverlay({ label }: { label: string }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className="absolute inset-0 bg-[linear-gradient(rgba(124,58,237,.06)_1px,transparent_1px),linear-gradient(90deg,rgba(124,58,237,.06)_1px,transparent_1px)] bg-[size:22px_22px]" />
      {["start-2 top-2 border-s-2 border-t-2", "end-2 top-2 border-e-2 border-t-2", "start-2 bottom-2 border-s-2 border-b-2", "end-2 bottom-2 border-e-2 border-b-2"].map((c) => (
        <span key={c} className={`absolute size-4 rounded-[3px] border-violet-500/80 ${c}`} />
      ))}
      <span className="thumb-scan-line absolute inset-x-0 h-[14%]">
        <span className="absolute inset-0 bg-gradient-to-b from-transparent to-violet-500/[.16]" />
        <span className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-violet-500 to-transparent shadow-[0_0_14px_3px_rgba(139,92,246,.55)]" />
      </span>
      <span className="absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#16151d]/80 px-2.5 py-1 text-[11px] font-semibold text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md">
        <span className="thumb-blink size-1.5 rounded-full bg-violet-400 shadow-[0_0_6px_1px_rgba(167,139,250,.9)]" />
        <ScanSearch className="size-3 text-white/80" />{label}
      </span>
    </span>
  );
}
