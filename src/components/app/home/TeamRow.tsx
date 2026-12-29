import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { CHAT_MEMBERS, memberOf } from "@/lib/employees/chat";
import type { MemberId } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

/** idle: on the team but not given a job on this website yet, so shown greyed out. */
export type TeamCard = { id: MemberId; name: string; job: string; line: string; href: string; idle?: boolean };

const FALLBACK = { soft: "#f1edff", from: "#8b6dff", to: "#6c47ff" };
const colours = (id: MemberId) => ((CHAT_MEMBERS as string[]).includes(id) ? memberOf(id)?.colors : null) ?? FALLBACK;

/** The top of the Dashboard: the whole team, each mascot standing on a little stage in their own
 *  colours. Those working on this website come first; the rest are greyed out until they're given
 *  a job (hover brings their colour back). A swipeable row on phones, a tidy grid on bigger screens. */
export function TeamRow({ siteName, cards }: { siteName: string; cards: TeamCard[] }) {
  const card = "w-[150px] shrink-0 snap-start sm:w-auto";
  const working = cards.filter((c) => !c.idle).length;
  return (
    <section aria-labelledby="team-title" className="dash-in mt-5 sm:mt-7">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="team-title" className="text-[17px] font-semibold tracking-[-0.02em] text-ink sm:text-[19px]">Your team</h2>
          <p className="mt-0.5 flex min-w-0 items-center gap-2 text-[13px] text-ink-3">
            <span aria-hidden className="relative flex size-2 shrink-0">
              <span className="absolute inset-0 animate-ping rounded-full bg-[#10b981] opacity-50 motion-reduce:hidden" />
              <span className="relative size-2 rounded-full bg-[#10b981]" />
            </span>
            <span className="truncate">{working} of {cards.length} working on {siteName}</span>
          </p>
        </div>
        <Link href="/app/staff" className="inline-flex shrink-0 items-center gap-1 rounded-full px-1 text-[13px] font-medium text-ink-3 transition hover:text-ink">
          <span className="hidden sm:inline">See everyone</span><span className="sm:hidden">All</span><ArrowRight className="size-3.5" />
        </Link>
      </div>

      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-3.5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-5 xl:grid-cols-6 [&::-webkit-scrollbar]:hidden">
        {cards.map((m) => {
          const c = colours(m.id);
          const idle = !!m.idle;
          return (
            <li key={m.id} className={card}>
              <Link href={m.href} aria-label={idle ? `${m.name}, ${m.job}: not working yet` : undefined}
                className={cn("emp-host group flex h-full flex-col overflow-hidden rounded-[22px] ring-1 transition duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink",
                  idle ? "bg-panel/60 ring-line/80 hover:bg-panel hover:shadow-card" : "bg-panel shadow-card ring-line hover:shadow-lift")}>
                {/* The stage: a soft wash in their colours (plain grey while they're idle), a floor shadow, and the mascot on it */}
                <span className="relative block h-[120px] overflow-hidden sm:h-[136px]">
                  <span aria-hidden className={cn("absolute inset-0 transition-opacity duration-300", idle && "opacity-0 group-hover:opacity-100")}
                    style={{ background: `radial-gradient(130% 100% at 50% 0%, #ffffff 0%, ${c.soft} 52%, ${c.from}33 100%)` }} />
                  {idle && <span aria-hidden className="absolute inset-0 bg-[radial-gradient(130%_100%_at_50%_0%,#ffffff_0%,#f1f1f4_55%,#e4e4ea_100%)] transition-opacity duration-300 group-hover:opacity-0 dark:bg-[radial-gradient(130%_100%_at_50%_0%,#22222b_0%,#1a1a22_60%,#15151c_100%)]" />}
                  <span aria-hidden className="absolute inset-x-0 bottom-0 h-px" style={{ background: idle ? "rgba(12,14,20,.06)" : `${c.from}2e` }} />
                  <span aria-hidden className="absolute bottom-2.5 left-1/2 h-3 w-[54%] -translate-x-1/2 rounded-[50%] blur-[6px]" style={{ background: idle ? "rgba(12,14,20,.12)" : `${c.to}40` }} />
                  <EmployeeAvatar id={m.id} still={idle}
                    className={cn("absolute bottom-0 left-1/2 size-[116px] -translate-x-1/2 translate-y-[6%] transition duration-300 group-hover:-translate-y-[2%] sm:size-[132px]",
                      idle && "opacity-55 grayscale group-hover:opacity-100 group-hover:grayscale-0")} />
                  <span className={cn("absolute start-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold shadow-[0_1px_2px_rgba(12,14,20,.08)] ring-1 backdrop-blur",
                    idle ? "bg-white/70 text-[#6b6b78] ring-black/[.04] dark:bg-white/10 dark:text-white/60" : "bg-white/85 text-[#0b0d12] ring-black/[.05]")}>
                    <span className={cn("size-1.5 rounded-full", idle ? "bg-[#b4b4bf]" : "bg-[#10b981]")} />{idle ? "Not working" : "Working"}
                  </span>
                </span>
                <span className="flex flex-1 flex-col px-3.5 pb-3.5 pt-3">
                  <span className={cn("truncate text-[15px] font-semibold leading-tight tracking-[-0.01em]", idle ? "text-ink-2" : "text-ink")}>{m.name}</span>
                  <span className="mt-0.5 truncate text-[12px] text-ink-3">{m.job}</span>
                  {idle
                    ? <span className="mt-2.5 inline-flex items-center gap-1 text-[12.5px] font-medium leading-snug text-ink-3 transition group-hover:text-accent"><Plus className="size-3.5" />Give a job</span>
                    : <span className="mt-2.5 line-clamp-2 text-[12.5px] font-medium leading-snug text-good">{m.line}</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
