"use client";

import { usePortraits } from "@/components/employees/PortraitsProvider";
import { cn } from "@/lib/utils";
import type { MemberId } from "@/lib/employees/roster";

export type AvatarMood = "idle" | "working" | "happy";
export type AvatarId = MemberId;

/** Each character blinks at their own moment, so the team never blinks in unison. */
const BLINK_DELAY: Record<AvatarId, string> = { caspa: "0s", pip: "1.3s", bruno: "3.1s", millie: "4s", ziggy: "0.6s", dot: "1.8s", ace: "3.6s", penny: "2.4s", maxxe: "2.9s" };

/** Who slowly changes colour: Maxxe (rendered from the caspa model too). */
const SHIFTS: ReadonlySet<AvatarId> = new Set<AvatarId>(["maxxe", "caspa"]);

/** How many hover-action frames each character has (Morgan waves, so he has two). */
const ACT_FRAMES: Record<AvatarId, number> = { caspa: 2, pip: 1, bruno: 1, millie: 1, ziggy: 1, dot: 1, ace: 1, penny: 1, maxxe: 2 };

/**
 * The AI team, rendered in 3D (see scripts/employees-3d). They float, blink now and then,
 * hop when they finish a job and bob faster while they work. Hover one (or the card or link
 * they sit in) and they act out their job: Morgan waves, Dot takes a call, Ace
 * aims his crossbow and hits the bullseye. All motion is CSS; people who prefer reduced motion see the pose, still.
 */
export function EmployeeAvatar({ id, mood = "idle", className, still }: { id: AvatarId; mood?: AvatarMood; className?: string; still?: boolean }) {
  // Once a teammate has a photo, they show as a round portrait; until then, their 3D character.
  const photo = usePortraits()[id];
  const frames = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- small static renders, already optimised */}
      <img src={`/employees/${id}.webp`} alt="" width={480} height={480} decoding="async" draggable={false} className="emp-rest size-full select-none object-contain" />
      <span className="emp-act absolute inset-0">
        {Array.from({ length: ACT_FRAMES[id] }, (_, k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={k} src={`/employees/${id}-act${k ? k + 1 : ""}.webp`} alt="" width={480} height={480} loading="lazy" decoding="async" draggable={false}
            className={cn("absolute inset-0 size-full select-none object-contain", k && "emp-act2")} />
        ))}
      </span>
      {!still && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/employees/${id}-blink.webp`} alt="" width={480} height={480} decoding="async" draggable={false}
          className="emp-blink absolute inset-0 size-full select-none object-contain opacity-0" style={{ animationDelay: BLINK_DELAY[id] }} />
      )}
    </>
  );
  if (photo) {
    return (
      <span aria-hidden data-emp={id} className={cn("emp-av relative inline-block aspect-square shrink-0", !still && "emp-live", `emp-${mood}`, className)}>
        <span className="emp-bob absolute inset-[6%]">
          {/* eslint-disable-next-line @next/next/no-img-element -- the team's own photos, from our storage */}
          <img src={photo} alt="" width={480} height={480} decoding="async" draggable={false} className="size-full select-none rounded-full object-cover shadow-[0_6px_18px_-8px_rgba(20,10,40,.45)] ring-2 ring-white" />
        </span>
      </span>
    );
  }
  return (
    <span aria-hidden data-emp={id} className={cn("emp-av relative inline-block aspect-square shrink-0", !still && "emp-live", `emp-${mood}`, className)}>
      <span className="emp-shadow pointer-events-none absolute inset-x-[24%] bottom-[1%] h-[7%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(20,10,40,.28),transparent)]" />
      <span className="emp-bob absolute inset-0">
        <span className="emp-hue absolute inset-0">{frames}</span>
        {/* Two more copies in other colours, seen through sliding soft bands: Maxxe glows like an LED strip (see globals.css). */}
        {SHIFTS.has(id) && !still && <>
          <span className="emp-hue emp-hue-next absolute inset-0">{frames}</span>
          <span className="emp-hue emp-hue-third absolute inset-0">{frames}</span>
        </>}
      </span>
    </span>
  );
}
