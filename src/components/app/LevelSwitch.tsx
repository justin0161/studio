"use client";

import { LEVEL_INFO, LEVELS, type Level } from "@/lib/modes";
import { cn } from "@/lib/utils";

/** Beginner or Advanced: how much of Ghozio the menu shows. */
export function LevelSwitch({ level, onLevel, className }: { level: Level; onLevel: (l: Level) => void; className?: string }) {
  return (
    <div role="radiogroup" aria-label="How much to show" className={cn("grid grid-cols-2 gap-0.5 rounded-[10px] bg-soft p-0.5", className)}>
      {LEVELS.map((l) => {
        const on = l === level;
        return (
          <button key={l} type="button" role="radio" aria-checked={on} title={LEVEL_INFO[l].about} onClick={() => onLevel(l)}
            className={cn("flex h-7 items-center justify-center rounded-lg text-[12px] font-medium transition", on ? "bg-panel text-ink shadow-card" : "text-ink-3 hover:text-ink")}>
            {LEVEL_INFO[l].label}
          </button>
        );
      })}
    </div>
  );
}
