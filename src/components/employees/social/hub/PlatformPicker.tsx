"use client";

import { Check } from "lucide-react";
import { PlatformIcon } from "./PlatformIcon";
import { PLATFORMS, type AccountPlatform } from "@/lib/social/platforms";
import { cn } from "@/lib/utils";

/** What Ziggy makes for each platform, in a few words. */
const WHAT: Record<AccountPlatform, string> = {
  instagram: "Posts, Reels and Stories",
  facebook: "Posts for your Page",
  tiktok: "Short videos",
  linkedin: "Business updates",
  youtube: "Shorts and videos",
  x: "Quick updates",
  pinterest: "Pins people save",
};

/** Pick the platforms the business posts on. Big, tappable tiles, like choosing apps on a phone. */
export function PlatformPicker({ value, onChange, disabled }: { value: AccountPlatform[]; onChange: (next: AccountPlatform[]) => void; disabled?: boolean }) {
  const toggle = (p: AccountPlatform) => {
    if (value.includes(p)) { if (value.length > 1) onChange(value.filter((x) => x !== p)); }
    else onChange(PLATFORMS.map((x) => x.id).filter((x) => x === p || value.includes(x)));
  };
  return (
    <ul className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 sm:grid-cols-[repeat(3,minmax(0,1fr))] lg:grid-cols-[repeat(4,minmax(0,1fr))]">
      {PLATFORMS.map((p) => {
        const on = value.includes(p.id);
        return (
          <li key={p.id}>
            <button type="button" onClick={() => toggle(p.id)} disabled={disabled || (on && value.length === 1)} aria-pressed={on}
              title={on && value.length === 1 ? "Keep at least one platform" : undefined}
              className={cn("relative flex w-full items-center gap-2 rounded-2xl p-2 sm:gap-2.5 sm:p-2.5 text-start ring-1 transition disabled:cursor-default",
                on ? "bg-panel shadow-card ring-2" : "bg-panel/60 ring-line hover:bg-panel hover:ring-ink/20")}
              style={on ? { ["--tw-ring-color" as string]: p.color } : undefined}>
              <PlatformIcon platform={p.id} tile className={cn("size-8 shrink-0 text-[17px] transition sm:size-10 sm:text-[21px]", !on && "opacity-60 grayscale-[.6]")} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold sm:text-[14px]">{p.label}</span>
                <span className="hidden truncate text-[12px] text-ink-3 sm:block">{WHAT[p.id]}</span>
              </span>
              <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full ring-1 transition", on ? "text-white ring-transparent" : "ring-line")} style={on ? { background: p.color } : undefined}>
                {on && <Check className="size-3.5" strokeWidth={3} />}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
