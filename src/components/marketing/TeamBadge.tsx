import { memberById, type MemberId } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

/**
 * A teammate in their action pose (doing their job), standing on a round badge in their own
 * colour and popping out of the top. Size it with a font size or width: everything is in em.
 */
export function TeamBadge({ id, className, float }: { id: MemberId; className?: string; float?: boolean }) {
  const c = memberById(id)!.colors;
  return (
    <span aria-hidden className={cn("relative inline-block size-[1em]", className)}>
      <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle at 50% 28%, ${c.soft} 0%, ${c.from}99 70%, ${c.from} 100%)`, boxShadow: `0 0 0 .05em #ffffff, 0 .16em .36em -.14em ${c.rim}aa` }} />
      <span className={cn("absolute inset-x-[-14%] bottom-[-4%] top-[-32%]", float && "mh-face-float")}>
        {/* eslint-disable-next-line @next/next/no-img-element -- small static renders */}
        <img src={`/employees/${id}-act.webp`} alt="" width={480} height={480} loading="lazy" decoding="async" draggable={false} className="size-full select-none object-contain drop-shadow-[0_.06em_.08em_rgba(15,23,42,.25)]" />
      </span>
    </span>
  );
}
