import { cn } from "@/lib/utils";
import type { MemberId } from "@/lib/employees/roster";

export type AvatarMood = "idle" | "working" | "happy";
export type AvatarId = MemberId;

/** Each character blinks at their own moment, so the team never blinks in unison. */
const BLINK_DELAY: Record<AvatarId, string> = { caspa: "0s", pip: "1.3s", bruno: "3.1s", millie: "4s", dex: "2.2s", ziggy: "0.6s", scout: "2.7s", dot: "1.8s" };

/**
 * The AI team, rendered in 3D (see scripts/employees-3d). They float, blink now and then,
 * hop when they finish a job and bob faster while they work. All motion is CSS and stops
 * for people who prefer reduced motion.
 */
export function EmployeeAvatar({ id, mood = "idle", className, still }: { id: AvatarId; mood?: AvatarMood; className?: string; still?: boolean }) {
  return (
    <span aria-hidden className={cn("emp-av relative inline-block aspect-square shrink-0", !still && "emp-live", `emp-${mood}`, className)}>
      <span className="emp-shadow pointer-events-none absolute inset-x-[24%] bottom-[1%] h-[7%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(20,10,40,.28),transparent)]" />
      <span className="emp-bob absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element -- small static renders, already optimised */}
        <img src={`/employees/${id}.webp`} alt="" width={480} height={480} decoding="async" draggable={false} className="size-full select-none object-contain" />
        {!still && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/employees/${id}-blink.webp`} alt="" width={480} height={480} decoding="async" draggable={false}
            className="emp-blink absolute inset-0 size-full select-none object-contain opacity-0" style={{ animationDelay: BLINK_DELAY[id] }} />
        )}
      </span>
    </span>
  );
}
