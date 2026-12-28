"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { SB_TONES, type SbTone } from "@/lib/sidebar-tone";

/** Sets the sidebar colour for the whole app and remembers it for next time. */
export function applySbTone(tone: SbTone) {
  const root = document.querySelector<HTMLElement>(".app-ui");
  if (root) { if (tone === "mist") delete root.dataset.sb; else root.dataset.sb = tone; }
  document.cookie = `sbtone=${tone}; path=/; max-age=31536000; samesite=lax`;
}

/** A tiny swatch button in the sidebar's top bar that opens seven colours to choose from. */
export function SidebarTone({ initial }: { initial: SbTone }) {
  const [tone, setTone] = useState<SbTone>(initial);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const current = SB_TONES.find((t) => t.id === tone)!;
  const pick = (t: SbTone) => { setTone(t); applySbTone(t); };
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Sidebar colour" aria-expanded={open} data-tip={open ? undefined : "Sidebar colour"} data-tip-side="bottom"
        className="flex size-8 items-center justify-center rounded-lg transition hover:bg-soft">
        <span className="size-[15px] rounded-full shadow-[inset_0_0_0_1px_rgba(12,14,20,.18),0_1px_2px_rgba(12,14,20,.12)]"
          style={{ background: tone === "mist" ? "conic-gradient(#f3f0ff 0 25%, #ecf4ff 0 50%, #edf4ef 0 75%, #f7f2e9 0)" : current.fill }} />
      </button>
      {open && (
        <div role="radiogroup" aria-label="Sidebar colour" className="absolute end-0 top-full z-50 mt-1.5 w-[212px] rounded-2xl bg-white p-2.5 text-[#0b0d12] shadow-[0_0_0_1px_rgba(12,14,20,.07),0_16px_36px_-12px_rgba(12,14,20,.28)] animate-palette">
          <p className="px-1 pb-2 text-[11.5px] font-semibold text-[#6b7080]">Sidebar colour</p>
          <div className="grid grid-cols-7 gap-1">
            {SB_TONES.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={tone === t.id} aria-label={t.name} title={t.name} onClick={() => pick(t.id)}
                className={cn("grid size-[24px] place-items-center rounded-full transition hover:scale-110", tone === t.id && "ring-2 ring-[#6c47ff] ring-offset-2")}
                style={{ background: t.fill, boxShadow: "inset 0 0 0 1px rgba(12,14,20,.14)" }}>
                {tone === t.id && <Check className={cn("size-3", t.id === "midnight" ? "text-white" : "text-[#0b0d12]")} strokeWidth={3} />}
              </button>
            ))}
          </div>
          <p className="px-1 pt-2 text-[11.5px] text-[#6b7080]">{current.name}</p>
        </div>
      )}
    </div>
  );
}
