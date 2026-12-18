"use client";

import Link from "next/link";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { CASPA, type Member, type MemberId } from "@/lib/employees/roster";
import { deskFor, teamInOrder } from "./SidebarAgent";
import { cn } from "@/lib/utils";

/** Where each teammate works (Bruno runs the workflows, Maxxe looks after the website). */
export const deskOf = (m: Member) => deskFor(m.id);

const isHere = (path: string, m: Member) => {
  const desk = deskOf(m);
  return path === desk || path.startsWith(desk + "/");
};

/**
 * The whole team as little ghosts in the sidebar. Click one to go to their desk, and the
 * sidebar opens their own corner (see SidebarAgent). Ghozio's page is his chat and
 * everything he knows about your business.
 */
export function SidebarTeam({ path, variant, onNavigate, onPick, fired = [] }: { path: string; variant: "panel" | "rail"; onNavigate?: () => void; onPick?: (id: MemberId, desk: string) => void; fired?: string[] }) {
  // In the sidebar's order; fired teammates leave the sidebar until they're hired back.
  const team = teamInOrder(fired);
  if (variant === "rail") {
    const cls = (on: boolean) => cn("group relative flex size-10 items-center justify-center rounded-xl transition", on ? "bg-soft ring-1 ring-line" : "hover:bg-soft");
    const face = "size-8 transition-transform duration-200 group-hover:scale-110";
    // One column of faces: the team is the main thing in the sidebar.
    return (
      <>
        <li aria-hidden className="my-1 h-px w-6 bg-line" />
        <li className="flex flex-col items-center gap-1">
          <Link href="/app/ghozio" aria-label={`${CASPA.name}, ${CASPA.title}`} data-tip={`${CASPA.name} · ${CASPA.title}`} data-tip-hint={CASPA.short} aria-current={path === "/app/ghozio" ? "page" : undefined} className={cls(path === "/app/ghozio")}>
            <EmployeeAvatar id="caspa" still className={face} />
          </Link>
          {team.map((m) => {
            const on = isHere(path, m);
            return (
              <Link key={m.id} href={deskOf(m)} aria-label={`${m.name}, ${m.title}`} data-tip={`${m.name} · ${m.title}`} data-tip-hint={m.short} aria-current={on ? "page" : undefined} className={cls(on)}>
                <EmployeeAvatar id={m.id} still className={face} />
              </Link>
            );
          })}
        </li>
      </>
    );
  }

  const row = "group flex w-full min-w-0 items-center gap-2.5 rounded-xl px-1.5 py-1 text-start transition";
  const face = "size-9 shrink-0 transition-transform duration-200 group-hover:scale-110";
  const label = (name: string, title: string) => (
    <span className="min-w-0 flex-1 leading-tight">
      <span className="block truncate text-[13.5px] font-semibold text-ink">{name}</span>
      <span className="block truncate text-[11.5px] text-ink-3">{title}</span>
    </span>
  );
  return (
    <div className="pt-4">
      <div className="flex items-center justify-between gap-2 px-2.5 pb-1.5">
        <p className="text-[11px] font-medium text-ink-3">Your AI team</p>
        <Link href="/app/employees" onClick={onNavigate} className="text-[11px] font-medium text-ink-3 transition hover:text-ink">See all</Link>
      </div>
      <ul className="space-y-0.5">
        <li>
          <Link href="/app/ghozio" onClick={() => (onPick ? onPick("caspa", "/app/ghozio") : onNavigate?.())} aria-label={`${CASPA.name}, ${CASPA.title}`} data-tip={CASPA.short} data-tip-side="right"
            aria-current={path === "/app/ghozio" ? "page" : undefined} className={cn(row, path === "/app/ghozio" ? "bg-soft" : "hover:bg-soft/70")}>
            <EmployeeAvatar id="caspa" still className={face} />
            {label(CASPA.name, CASPA.title)}
          </Link>
        </li>
        {team.map((m) => {
          const on = isHere(path, m);
          return (
            <li key={m.id}>
              <Link href={deskOf(m)} onClick={() => (onPick ? onPick(m.id, deskOf(m)) : onNavigate?.())} aria-label={`${m.name}, ${m.title}`} data-tip={m.short} data-tip-side="right" aria-current={on ? "page" : undefined}
                className={cn(row, on ? "bg-soft" : "hover:bg-soft/70")}>
                <EmployeeAvatar id={m.id} still className={face} />
                {label(m.name, m.title)}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
