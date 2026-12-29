import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { CHAT_MEMBERS, memberOf } from "@/lib/employees/chat";
import type { MemberId } from "@/lib/employees/roster";

export type TeamCard = { id: MemberId; name: string; job: string; line: string; href: string };

const FALLBACK = { soft: "#f1edff", from: "#8b6dff", to: "#6c47ff" };
const colours = (id: MemberId) => ((CHAT_MEMBERS as string[]).includes(id) ? memberOf(id)?.colors : null) ?? FALLBACK;

/** The top of the Dashboard: everyone working on this website right now, each mascot standing on
 *  a little stage in their own colours. A swipeable row on phones, a tidy grid on bigger screens. */
export function TeamRow({ siteName, cards, canAdd }: { siteName: string; cards: TeamCard[]; canAdd: boolean }) {
  const card = "w-[158px] shrink-0 snap-start sm:w-auto";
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
            <span className="truncate">{cards.length === 1 ? "1 working" : `${cards.length} working`} on {siteName} now</span>
          </p>
        </div>
        <Link href="/app/staff" className="inline-flex shrink-0 items-center gap-1 rounded-full px-1 text-[13px] font-medium text-ink-3 transition hover:text-ink">
          <span className="hidden sm:inline">See everyone</span><span className="sm:hidden">All</span><ArrowRight className="size-3.5" />
        </Link>
      </div>

      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 xl:grid-cols-5 [&::-webkit-scrollbar]:hidden">
        {cards.map((m) => {
          const c = colours(m.id);
          return (
            <li key={m.id} className={card}>
              <Link href={m.href} className="emp-host group flex h-full flex-col overflow-hidden rounded-[22px] bg-panel shadow-card ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink">
                {/* The stage: a soft wash in their colours, a floor shadow, and the mascot standing on it */}
                <span className="relative block h-[132px] overflow-hidden sm:h-[150px]"
                  style={{ background: `radial-gradient(130% 100% at 50% 0%, #ffffff 0%, ${c.soft} 52%, ${c.from}33 100%)` }}>
                  <span aria-hidden className="absolute inset-x-0 bottom-0 h-px" style={{ background: `${c.from}2e` }} />
                  <span aria-hidden className="absolute bottom-2.5 left-1/2 h-3 w-[54%] -translate-x-1/2 rounded-[50%] blur-[6px]" style={{ background: `${c.to}40` }} />
                  <EmployeeAvatar id={m.id} className="absolute bottom-0 left-1/2 size-[128px] -translate-x-1/2 translate-y-[6%] transition-transform duration-300 group-hover:-translate-y-[2%] sm:size-[146px]" />
                  <span className="absolute start-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-[10.5px] font-semibold text-[#0b0d12] shadow-[0_1px_2px_rgba(12,14,20,.08)] ring-1 ring-black/[.05] backdrop-blur">
                    <span className="size-1.5 rounded-full bg-[#10b981]" />Working
                  </span>
                </span>
                <span className="flex flex-1 flex-col px-3.5 pb-3.5 pt-3">
                  <span className="truncate text-[15px] font-semibold leading-tight tracking-[-0.01em] text-ink">{m.name}</span>
                  <span className="mt-0.5 truncate text-[12px] text-ink-3">{m.job}</span>
                  <span className="mt-2.5 line-clamp-2 text-[12.5px] font-medium leading-snug text-good">{m.line}</span>
                </span>
              </Link>
            </li>
          );
        })}
        {canAdd && (
          <li className={card}>
            <Link href="/app/staff" className="group flex h-full min-h-[222px] flex-col items-center justify-center gap-3 rounded-[22px] border border-dashed border-line-2 p-4 text-center transition hover:border-ink-3 hover:bg-panel sm:min-h-[246px]">
              <span className="grid size-12 place-items-center rounded-full bg-panel text-ink-2 shadow-card ring-1 ring-line transition group-hover:scale-105 group-hover:text-ink"><Plus className="size-5" /></span>
              <span className="leading-tight">
                <span className="block text-[14px] font-semibold text-ink">Give someone a job</span>
                <span className="mt-1 block text-[12px] text-ink-3">Free on every plan</span>
              </span>
            </Link>
          </li>
        )}
      </ul>
    </section>
  );
}
