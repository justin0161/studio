"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type CSSProperties } from "react";
import { ArrowRight, Crown, Lock } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { deskOf } from "@/components/app/SidebarTeam";
import { TeamScene } from "@/components/app/team/TeamScenes";
import { setHired } from "@/app/actions/employees";
import { AI_TEAM_PLAN, TEAM, type Member, type MemberId } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

type Props = {
  /** Teammates the owner has fired. */
  fired: MemberId[];
  /** The plan includes the AI team. */
  unlocked: boolean;
  canEdit: boolean;
  /** Drafts each teammate has waiting for you. */
  ready: Partial<Record<MemberId, number>>;
  siteName: string;
  host: string;
};

/**
 * Home: a widget for each teammate, acting out their job, with a switch to hire or fire them.
 * Fired teammates leave the sidebar, their desk closes and they stop working on their own.
 */
export function TeamWidgets({ fired, unlocked, canEdit, ready, siteName, host }: Props) {
  const router = useRouter();
  const [off, setOff] = useState(() => new Set<MemberId>(fired));
  const [news, setNews] = useState<{ id: MemberId; hired: boolean } | null>(null);
  const [error, setError] = useState("");
  const [, start] = useTransition();
  // The "Hired!" burst plays once, then the card settles.
  useEffect(() => {
    if (!news?.hired) return;
    const t = setTimeout(() => setNews(null), 1700);
    return () => clearTimeout(t);
  }, [news]);

  const toggle = (m: Member) => {
    const hire = off.has(m.id);
    const next = new Set(off);
    if (hire) next.delete(m.id); else next.add(m.id);
    setOff(next); setNews({ id: m.id, hired: hire }); setError("");
    start(async () => {
      const r = await setHired(m.id, hire);
      if (!r.ok) {
        setOff((s) => { const back = new Set(s); if (hire) back.add(m.id); else back.delete(m.id); return back; });
        setNews(null); setError(r.error);
        return;
      }
      router.refresh();
    });
  };

  const hiredCount = unlocked ? TEAM.length - off.size : 0;

  return (
    <section aria-labelledby="team-widgets" className="pt-4">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div>
          <h2 id="team-widgets" className="text-[1.15rem] font-semibold tracking-[-0.02em]">Your AI team</h2>
          <p className="mt-0.5 text-[13px] text-ink-3">
            {unlocked
              ? `${hiredCount} of ${TEAM.length} hired. Switch someone off and they stop working until you hire them back.`
              : `Watch what each teammate does. Hire them all with the ${AI_TEAM_PLAN} plan.`}
          </p>
        </div>
        <Link href="/app/employees" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-3 hover:text-ink">Meet the team<ArrowRight className="size-3.5" /></Link>
      </div>
      {error && <p role="alert" className="mt-3 rounded-xl bg-bad-soft px-3 py-2 text-[13px] text-bad">{error}</p>}

      <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {TEAM.map((m) => {
          const hired = unlocked && !off.has(m.id);
          const drafts = hired ? ready[m.id] ?? 0 : 0;
          const justHired = news?.id === m.id && news.hired;
          const style = { "--c1": m.colors.from, "--c2": m.colors.to, "--soft": m.colors.soft } as CSSProperties;
          return (
            <li key={m.id} style={style}
              className={cn("group relative flex flex-col overflow-hidden rounded-[20px] bg-panel shadow-card ring-1 ring-inset transition duration-300",
                hired ? "ring-[color-mix(in_oklab,var(--c1)_30%,transparent)] hover:-translate-y-0.5 hover:shadow-lift" : "ring-line/70",
                unlocked && !hired && "tw-off")}>
              {/* The job, acted out */}
              <div aria-hidden className={cn("tw-stage relative h-[150px] overflow-hidden bg-[linear-gradient(160deg,color-mix(in_oklab,var(--c1)_22%,var(--color-panel))_0%,color-mix(in_oklab,var(--c1)_6%,var(--color-panel))_100%)] transition duration-500",
                unlocked && !hired && "opacity-45 grayscale")}>
                <div className="absolute inset-0 bg-[radial-gradient(var(--c1)_1px,transparent_1px)] bg-[size:14px_14px] opacity-[.18]" />
                <TeamScene id={m.id as Exclude<MemberId, "caspa">} name={siteName} host={host} />
                {hired && <span className="absolute end-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-panel/90 px-2 py-0.5 text-[10px] font-semibold text-ink-2 shadow-sm backdrop-blur"><span className="relative flex size-1.5"><span className="absolute inset-0 animate-ping rounded-full bg-good opacity-70" /><span className="relative size-1.5 rounded-full bg-good" /></span>On the job</span>}
                {unlocked && !hired && <span className="absolute inset-0 flex items-center justify-center"><span className="rounded-full bg-panel px-3 py-1 text-[12px] font-semibold text-ink-2 shadow-card">Off the team</span></span>}
                {justHired && <HiredBurst />}
              </div>

              {/* Who, and the switch */}
              <div className="flex items-center gap-3 px-4 pt-3">
                <EmployeeAvatar id={m.id} mood={justHired ? "happy" : "idle"} still={!hired} className={cn("-mt-9 size-14 shrink-0 transition", !hired && unlocked && "opacity-60 grayscale")} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold tracking-[-0.01em]">{m.name}</p>
                  <p className="truncate text-[12px] text-ink-3">{m.title}</p>
                </div>
                {unlocked ? (
                  <HireSwitch on={hired} name={m.name} disabled={!canEdit} onChange={() => toggle(m)} />
                ) : (
                  <Link href="/app/billing" className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-ink px-3 text-[12px] font-semibold text-on-ink transition hover:bg-ink-hover"><Lock className="size-3" />Hire</Link>
                )}
              </div>
              <p className="px-4 pt-2 text-[13px] leading-snug text-ink-2">{m.today}</p>

              <div className="mt-auto flex items-center justify-between gap-2 px-4 pb-3.5 pt-3">
                {!unlocked
                  ? <span className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-3"><Crown className="size-3.5" />{`${AI_TEAM_PLAN} plan`}</span>
                  : drafts > 0
                    ? <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-[12px] font-semibold text-[var(--c2)] dark:bg-[color-mix(in_oklab,var(--c1)_20%,transparent)] dark:text-[var(--c1)]">{drafts === 1 ? "1 draft ready" : `${drafts} drafts ready`}</span>
                    : <span className="text-[12px] text-ink-3">{hired ? m.catchphrase : m.id === "bruno" ? "Your workflows still run" : "Not working right now"}</span>}
                {hired && (
                  <Link href={deskOf(m)} className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-semibold text-ink-2 transition hover:text-ink">Open desk<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5 rtl:rotate-180" /></Link>
                )}
              </div>
              {news?.id === m.id && (
                <p role="status" className="sr-only">{news.hired ? `${m.name} is back on the team.` : `${m.name} is off the team.`}</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The switch: big, clear and in the teammate's colour when they're hired. */
function HireSwitch({ on, name, disabled, onChange }: { on: boolean; name: string; disabled: boolean; onChange: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={on ? `${name} is hired. Fire ${name}` : `${name} is off the team. Hire ${name}`}
      disabled={disabled} onClick={onChange}
      className="flex shrink-0 items-center gap-2 rounded-full py-1 ps-1 text-[11.5px] font-semibold disabled:cursor-not-allowed disabled:opacity-60">
      <span className={cn("w-9 text-end transition", on ? "text-[var(--c2)] dark:text-[var(--c1)]" : "text-ink-3")}>{on ? "Hired" : "Fired"}</span>
      <span className={cn("relative h-7 w-12 rounded-full transition-colors duration-300", on ? "bg-[var(--c2)]" : "bg-ink/15")}>
        <span className={cn("absolute top-1 size-5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,.3)] transition-all duration-300 ease-[cubic-bezier(.3,1.4,.5,1)]", on ? "start-6" : "start-1")} />
      </span>
    </button>
  );
}

/** A little burst of colour when someone joins the team. */
function HiredBurst() {
  const bits = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return { bx: `${Math.round(Math.cos(a) * 70)}px`, by: `${Math.round(Math.sin(a) * 50)}px`, c: i % 3 === 0 ? "var(--c2)" : i % 3 === 1 ? "var(--c1)" : "#fbbf24" };
  });
  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
      {bits.map((b, i) => (
        <span key={i} className="absolute size-2 rounded-full motion-safe:animate-[tw-burst_.9s_ease-out_both]" style={{ background: b.c, "--bx": b.bx, "--by": b.by } as CSSProperties} />
      ))}
      <span className="rounded-full bg-[var(--c2)] px-3.5 py-1 text-[13px] font-bold text-white shadow-lg motion-safe:animate-[tw-hired_.5s_ease-out_both]">Hired!</span>
    </span>
  );
}
