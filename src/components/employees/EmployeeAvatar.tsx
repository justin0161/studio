import { cn } from "@/lib/utils";
import type { MemberId } from "@/lib/employees/roster";

export type AvatarMood = "idle" | "working" | "happy";
export type AvatarId = MemberId;

/** Each character blinks at their own moment, so the team never blinks in unison. */
const BLINK_DELAY: Record<AvatarId, string> = { caspa: "0s", pip: "1.3s", bruno: "3.1s", millie: "4s", dex: "2.2s", ziggy: "0.6s", scout: "2.7s", dot: "1.8s", ace: "3.6s", penny: "2.4s" };

/** How many hover-action frames each character has (Ghozio waves, so he has two). */
const ACT_FRAMES: Record<AvatarId, number> = { caspa: 2, pip: 1, bruno: 1, millie: 1, dex: 1, ziggy: 1, scout: 1, dot: 1, ace: 1, penny: 1 };

/**
 * The AI team, rendered in 3D (see scripts/employees-3d). They float, blink now and then,
 * hop when they finish a job and bob faster while they work. Hover one (or the card or link
 * they sit in) and they act out their job: Ghozio waves, Dot takes a call, Scout looks through
 * the binoculars. All motion is CSS; people who prefer reduced motion see the pose, still.
 */
export function EmployeeAvatar({ id, mood = "idle", className, still }: { id: AvatarId; mood?: AvatarMood; className?: string; still?: boolean }) {
  return (
    <span aria-hidden data-emp={id} className={cn("emp-av relative inline-block aspect-square shrink-0", !still && "emp-live", `emp-${mood}`, className)}>
      <span className="emp-shadow pointer-events-none absolute inset-x-[24%] bottom-[1%] h-[7%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(20,10,40,.28),transparent)]" />
      <span className="emp-bob absolute inset-0">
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
      </span>
    </span>
  );
}
