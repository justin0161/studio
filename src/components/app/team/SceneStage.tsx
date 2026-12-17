import type { CSSProperties } from "react";
import { TeamScene } from "@/components/app/team/TeamScenes";
import type { Member, MemberId } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

/**
 * A teammate's live scene in its coloured stage: the same loop as the dashboard widgets, at any size.
 * `zoom` scales the scene (drawn at about 320x150) to fill bigger stages. Illustrative only: nothing
 * in it is real data apart from the business name passed in.
 */
export function SceneStage({ member, name, host, label, zoom, big, className }: {
  member: Member; name: string; host: string;
  /** The pill in the corner, e.g. "Live · replying to an enquiry". */
  label?: string;
  zoom?: number;
  /** A hero-sized stage: the scene grows with the screen (small on phones, twice the size on desktops). */
  big?: boolean;
  className?: string;
}) {
  const style = { "--c1": member.colors.from, "--c2": member.colors.to, "--soft": member.colors.soft } as CSSProperties;
  return (
    <div aria-hidden style={style}
      className={cn("tw-stage relative isolate overflow-hidden bg-[linear-gradient(160deg,color-mix(in_oklab,var(--c1)_24%,var(--color-panel,#fff))_0%,color-mix(in_oklab,var(--c1)_6%,var(--color-panel,#fff))_100%)]", className)}>
      <div className="absolute inset-0 bg-[radial-gradient(var(--c1)_1px,transparent_1px)] bg-[size:16px_16px] opacity-[.18]" />
      <div className={cn("tw-zoom absolute start-1/2", big && "tw-zoom-xl")} style={zoom && !big ? ({ "--tw-z": zoom } as CSSProperties) : undefined}>
        <TeamScene id={member.id as Exclude<MemberId, "caspa">} name={name} host={host} />
      </div>
      <span className="absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[12px] font-semibold text-[#047857] shadow-sm">
        <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-[#10b981] opacity-70" /><span className="relative size-2 rounded-full bg-[#10b981]" /></span>
        {label ?? `${member.name} at work`}
      </span>
      <span className="tw-work absolute inset-x-0 bottom-0 h-[3px]" />
    </div>
  );
}
