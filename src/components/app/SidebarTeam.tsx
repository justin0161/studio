"use client";

import Link from "next/link";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { toggleCaspa } from "@/components/helper/CaspaHelper";
import { CASPA, TEAM, type Member } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

/** Where each teammate works: their first job's desk (Bruno runs the workflows). */
export const deskOf = (m: Member) => (m.jobs[0] ? `/app/employees/${m.jobs[0]}` : "/app/workflows");

const isHere = (path: string, m: Member) => {
  const desk = deskOf(m);
  return path === desk || path.startsWith(desk + "/");
};

/**
 * The whole team as little ghosts in the sidebar. Click one to go to their desk;
 * Ghozio opens his chat instead, because he's the one you talk to.
 */
export function SidebarTeam({ path, variant, onNavigate }: { path: string; variant: "panel" | "rail"; onNavigate?: () => void }) {
  if (variant === "rail") {
    const tip = (m: Member) => (
      <span role="tooltip" className="pointer-events-none absolute start-full top-1/2 z-50 ms-3 -translate-x-1 -translate-y-1/2 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1.5 text-[12px] font-medium text-on-ink opacity-0 shadow-pop transition duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
        {m.name} · {m.title}
      </span>
    );
    const cls = (on: boolean) => cn("group relative flex size-7 items-center justify-center rounded-lg transition", on ? "bg-soft ring-1 ring-line" : "hover:bg-soft");
    const face = "size-6 transition-transform duration-200 group-hover:scale-110";
    // Two little columns, so the whole team fits in the narrow rail without scrolling.
    return (
      <>
        <li aria-hidden className="my-1 h-px w-6 bg-line" />
        <li className="grid grid-cols-2 gap-1">
          <button onClick={toggleCaspa} aria-label={`Ask ${CASPA.name}, ${CASPA.title}`} className={cls(false)}>
            <EmployeeAvatar id="caspa" still className={face} />{tip(CASPA)}
          </button>
          {TEAM.map((m) => {
            const on = isHere(path, m);
            return (
              <Link key={m.id} href={deskOf(m)} aria-label={`${m.name}, ${m.title}`} aria-current={on ? "page" : undefined} className={cls(on)}>
                <EmployeeAvatar id={m.id} still className={face} />{tip(m)}
              </Link>
            );
          })}
        </li>
      </>
    );
  }

  const tile = "group flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-0.5 pb-1 pt-1.5 transition";
  const face = "size-9 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-105";
  const name = "w-full truncate text-center text-[10.5px] font-medium leading-tight";
  return (
    <div className="pt-5">
      <div className="flex items-center justify-between gap-2 px-2.5 pb-1.5">
        <p className="text-[11px] font-medium text-ink-3">Your AI team</p>
        <Link href="/app/employees" onClick={onNavigate} className="text-[11px] font-medium text-ink-3 transition hover:text-ink">See all</Link>
      </div>
      <ul className="grid grid-cols-5 gap-0.5">
        <li>
          <button onClick={() => { onNavigate?.(); toggleCaspa(); }} title={`${CASPA.name} · ${CASPA.title}`} aria-label={`Ask ${CASPA.name}, ${CASPA.title}`}
            className={cn(tile, "w-full text-ink-2 hover:bg-soft/70 hover:text-ink")}>
            <EmployeeAvatar id="caspa" still className={face} />
            <span className={name}>{CASPA.name}</span>
          </button>
        </li>
        {TEAM.map((m) => {
          const on = isHere(path, m);
          return (
            <li key={m.id}>
              <Link href={deskOf(m)} onClick={onNavigate} title={`${m.name} · ${m.title}`} aria-label={`${m.name}, ${m.title}`} aria-current={on ? "page" : undefined}
                className={cn(tile, on ? "bg-soft font-semibold text-ink" : "text-ink-2 hover:bg-soft/70 hover:text-ink")}>
                <EmployeeAvatar id={m.id} still className={face} />
                <span className={name}>{m.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
