import { ArrowRight } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { ChatDemo } from "@/components/marketing/ChatDemo";
import { DEMOS } from "@/lib/marketing/demos";
import { SHOW } from "@/lib/marketing/team-show";
import { teamPath } from "@/lib/content/ai-team";
import { marketingHref } from "@/lib/domains";

/** UK businesses Maxxe is made for. Those with their own page link to it. */
export const TRADES: [string, string?][] = [
  ["Plumbers", "plumbers"], ["Hairdressers", "hairdressers"], ["Dentists"], ["Solicitors"], ["Electricians", "electricians"],
  ["Builders", "builders"], ["Barbers", "barbers"], ["Accountants", "accountants-and-bookkeepers"], ["Cafés", "cafes-and-coffee-shops"],
  ["Personal trainers", "personal-trainers"], ["Estate agents", "estate-and-letting-agents"], ["Beauty salons", "beauty-salons"],
  ["Cleaners", "cleaners"], ["Roofers"], ["Florists", "florists"], ["Physios"], ["Garages", "mechanics-and-garages"], ["Restaurants", "restaurants"],
  ["Dog groomers", "dog-groomers"], ["Tutors", "tutors"], ["Photographers", "photographers"], ["Vets"], ["Gardeners", "gardeners-and-landscapers"], ["Therapists", "therapists-and-counsellors"],
];

/**
 * The homepage after the top: the whole AI team, then one simple section for each teammate
 * with a heading, a line about what they do and an example chat that plays like a recording.
 */
export function TeamShowcase({ startHref }: { startHref: string }) {
  return (
    <div className="bg-[#f7f7f8]">
      {/* the team, and who it's for */}
      <section id="team" aria-labelledby="team-title" className="mx-auto max-w-4xl scroll-mt-24 px-5 pb-6 pt-4 text-center sm:px-8">
        <h2 id="team-title" className="mk-reveal text-balance text-[2rem] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[2.8rem]">An AI team for your business</h2>
        <p className="mx-auto mt-4 max-w-2xl text-[17px] leading-relaxed text-[#6b6b76]">
          Maxxe builds your website. The rest of the team gets you bookings, reviews, customers and quotes. Each one has one job and does it well, and you check everything before it goes out.
        </p>
        <ul className="mt-10 grid grid-cols-4 gap-x-2 gap-y-5 sm:grid-cols-6 lg:grid-cols-11">
          {SHOW.map((s) => (
            <li key={s.id}>
              <a href={`#meet-${s.id}`} className="group flex flex-col items-center">
                <span className="grid size-16 place-items-center overflow-hidden rounded-full bg-white shadow-[0_8px_22px_-12px_rgba(15,23,42,.4)] ring-1 ring-black/[.05] transition group-hover:-translate-y-1">
                  <EmployeeAvatar id={s.id} still className="size-[58px] translate-y-1" />
                </span>
                <span className="mt-2 text-[13.5px] font-semibold">{s.name}</span>
                <span className="text-[11.5px] leading-tight text-[#8b8b96]">{s.job}</span>
              </a>
            </li>
          ))}
        </ul>

        <p className="mt-14 text-[13px] font-semibold uppercase tracking-[0.14em] text-[#8b8b96]">Made for UK businesses of every kind</p>
        <ul className="mx-auto mt-4 flex max-w-3xl flex-wrap justify-center gap-2">
          {TRADES.map(([label, slug]) => (
            <li key={label}>
              {slug
                ? <a href={marketingHref(`/websites-for/${slug}`)} className="inline-block rounded-full bg-white px-3.5 py-1.5 text-[14px] text-[#374151] ring-1 ring-black/[.07] transition hover:text-[#2563eb] hover:ring-[#2563eb]/40">{label}</a>
                : <span className="inline-block rounded-full bg-white px-3.5 py-1.5 text-[14px] text-[#374151] ring-1 ring-black/[.07]">{label}</span>}
            </li>
          ))}
          <li><span className="inline-block px-2 py-1.5 text-[14px] text-[#8b8b96]">and everything in between</span></li>
        </ul>
      </section>

      {/* one section each */}
      {DEMOS.map((d, i) => {
        const s = SHOW.find((x) => x.id === d.id)!;
        return (
          <section key={d.id} id={`meet-${d.id}`} aria-labelledby={`h-${d.id}`} className={`mt-12 scroll-mt-20 rounded-t-[40px] ${i % 2 ? "bg-[#f7f7f8]" : "bg-white"} sm:rounded-t-[56px]`}>
            <div className="mx-auto max-w-5xl px-5 pb-16 pt-12 sm:px-8 sm:pt-16">
              <div className="mk-reveal mx-auto max-w-2xl text-center">
                <p className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#2563eb]">
                  <s.icon className="size-4" />{s.name}, {s.job}
                </p>
                <h2 id={`h-${d.id}`} className="mt-3 text-balance text-[1.85rem] font-semibold leading-[1.12] tracking-[-0.03em] sm:text-[2.5rem]">{d.heading}</h2>
                <p className="mt-4 text-[16.5px] leading-relaxed text-[#6b6b76] sm:text-[17px]">{d.text}</p>
              </div>
              <div className="mt-10">
                <ChatDemo demo={d} />
              </div>
              <p className="mt-8 text-center">
                <a href={marketingHref(teamPath(d.id))} className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-[15px] font-medium shadow-[0_8px_30px_-14px_rgba(15,23,42,.3)] ring-1 ring-black/[.05] transition hover:text-[#2563eb]">
                  Meet {s.name}<ArrowRight className="size-4" />
                </a>
              </p>
            </div>
          </section>
        );
      })}

      <section className="bg-white">
        <div className="mx-auto max-w-2xl px-5 pb-24 text-center sm:px-8">
          <h2 className="text-balance text-[1.85rem] font-semibold tracking-[-0.03em] sm:text-[2.5rem]">Start with your website. The team is ready when you are.</h2>
          <a href={startHref} className="mt-7 inline-flex h-14 items-center gap-2 rounded-full bg-[#2563eb] px-8 text-[17px] font-semibold text-white transition hover:bg-[#1d4ed8]">Build my free website<ArrowRight className="size-4" /></a>
          <p className="mt-3 text-[13px] text-[#8b8b96]">Free to start · No card needed</p>
        </div>
      </section>
    </div>
  );
}
