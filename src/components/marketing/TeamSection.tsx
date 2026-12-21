// The AI team on the marketing site: a line-up in the hero, and a full introduction further down.
import { ArrowRight, Check } from "lucide-react";
import { teamPath } from "@/lib/content/ai-team";
import { marketingHref } from "@/lib/domains";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { AI_TEAM_PLAN, CASPA, TEAM, type Member } from "@/lib/employees/roster";
import { appHref } from "@/lib/domains";
import { SceneStage } from "@/components/app/team/SceneStage";

/** The made-up business the scenes on the marketing site work for. */
export const DEMO = { name: "Bloom Florist", host: "bloomflorist.co.uk" };

const LINE_UP: Member[] = [...TEAM.slice(0, 4), CASPA, ...TEAM.slice(4)];
const LIFT = [12, -2, 4, -6, -14, -6, 4, -2, 6, 12];

/** The team standing together in the hero, Work Office App in the middle. Links down to the full introduction. */
export function HeroTeam() {
  return (
    <a href="#team" className="group emp-many mx-auto mt-12 block max-w-5xl sm:mt-24" aria-label="Meet your AI team">
      <div className="relative">
        {/* a soft stage for them to float above */}
        <div aria-hidden className="absolute inset-x-[4%] bottom-1 h-14 rounded-[50%] bg-[radial-gradient(closest-side,rgba(116,40,234,.2),transparent)]" />
        <ul className="relative flex items-end justify-center gap-0.5 sm:gap-4">
          {LINE_UP.map((m, i) => {
            const caspa = m.id === "caspa";
            return (
              <li key={m.id} className={`emp-host relative flex min-w-0 flex-col items-center sm:flex-none ${caspa ? "flex-[1.6]" : "flex-1"}`} style={{ transform: `translateY(${LIFT[i]}px)` }}>
                {caspa && (
                  <span className="absolute -top-9 start-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-2xl rounded-bl-sm bg-white px-3.5 py-1.5 text-[14px] font-semibold text-[#3a2fb4] shadow-[0_10px_30px_-12px_rgba(57,48,144,.5)] ring-1 ring-[#7428ea]/15 sm:block rtl:translate-x-1/2">
                    {`\u201c${m.catchphrase}\u201d`}
                  </span>
                )}
                <EmployeeAvatar id={m.id} className={`w-full transition duration-300 group-hover:-translate-y-1 ${caspa ? "max-w-[112px] sm:w-[200px] sm:max-w-none" : "max-w-[60px] sm:w-[104px] sm:max-w-none"}`} />
                <span className={`mt-1 font-semibold text-[#151420] ${caspa ? "text-[14px] sm:text-[16px]" : "text-[12px] sm:text-[13.5px]"}`}>{m.name}</span>
                <span className="hidden text-[11.5px] font-medium sm:block" style={{ color: m.colors.rim }}>{m.title}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </a>
  );
}

/** What each teammate actually does today, one card each. */
export function HeroJobs() {
  return (
    <div className="mx-auto mt-14 max-w-5xl text-start">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TEAM.map((m) => (
          <li key={m.id} className="emp-host relative flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/[.06] shadow-[0_12px_30px_-22px_rgba(57,48,144,.35)] transition hover:ring-black/[.12]">
            <a href={marketingHref(teamPath(m.id))} aria-label={`Meet ${m.name}`} className="absolute inset-0 z-10 rounded-2xl" />
            <EmployeeAvatar id={m.id} still className="size-12 shrink-0" />
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold">{m.name} <span className="text-[12.5px] font-medium" style={{ color: m.colors.rim }}>{`· ${m.title}`}</span></span>
              <span className="mt-0.5 block text-[14px] leading-snug text-[#4a4658]">{m.today}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-[13px] leading-relaxed text-[#77748a]">
        {`The AI team comes with the ${AI_TEAM_PLAN} plan. Morgan answers your questions on every plan. AI can make mistakes, so you always check before anything goes out.`}{" "}
        <a href="#pricing" className="font-semibold text-[#3a2fb4] underline decoration-[#7428ea]/30 underline-offset-4">See pricing</a>
      </p>
    </div>
  );
}

/** Who's on the team, what each of them is like, and what they really do for you today. */
export function TeamSection() {
  return (
    <section id="team" className="relative scroll-mt-24 overflow-hidden bg-[radial-gradient(120%_90%_at_50%_0%,#2a1065_0%,#14082f_55%,#0b0618_100%)] py-24 text-white sm:py-32">
      <div aria-hidden className="pointer-events-none absolute -end-32 top-10 size-[28rem] rounded-full bg-[#7428ea]/35 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -start-24 bottom-0 size-96 rounded-full bg-[#db2777]/20 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-[13px] font-semibold tracking-wide text-white/85 ring-1 ring-white/15">
            <span className="size-1.5 rounded-full bg-emerald-400" />{`Included in the ${AI_TEAM_PLAN} plan`}
          </p>
          <h2 className="mt-5 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance sm:text-[3.8rem]">Meet your AI team.</h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-white/75">
            Work Office App and eight teammates who learn your business from your website and get on with the jobs that eat your day. Nothing is sent or posted until you say so.
          </p>
        </div>

        {/* Morgan, the manager */}
        <div className="relative mx-auto mt-14 grid max-w-5xl items-center gap-6 overflow-hidden rounded-[32px] bg-white/[.06] p-6 ring-1 ring-white/10 backdrop-blur sm:grid-cols-[auto_1fr] sm:gap-10 sm:p-10">
          <div aria-hidden className="pointer-events-none absolute -start-20 -top-20 size-80 rounded-full bg-[#7428ea]/40 blur-3xl" />
          <EmployeeAvatar id="caspa" className="relative mx-auto size-48 sm:size-60" />
          <div className="relative text-center sm:text-start">
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#c4a8ff]">{CASPA.title} · {CASPA.nickname}</p>
            <h3 className="mt-2 text-[2.4rem] font-semibold leading-none tracking-[-0.04em] sm:text-[3rem]">{CASPA.name}</h3>
            <p className="mt-3 text-[1.25rem] italic text-white/85">&ldquo;{CASPA.catchphrase}&rdquo;</p>
            <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-white/70">{CASPA.traits} {CASPA.today}</p>
            <a href={marketingHref(teamPath(CASPA.id))} className="mt-5 inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">{`Meet ${CASPA.name}`}<ArrowRight className="size-4" /></a>
          </div>
        </div>

        {/* The teammates (the last row sits in the middle) */}
        <ul className="mx-auto mt-6 flex max-w-5xl flex-wrap justify-center gap-4">
          {TEAM.map((m) => (
            <li key={m.id} className="theme-light group relative flex w-full flex-col overflow-hidden sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-11px)] rounded-[26px] bg-white px-5 pb-5 text-[#151420] shadow-[0_30px_60px_-30px_rgba(0,0,0,.6)] transition duration-300 hover:-translate-y-1">
              {/* Their job, acted out live */}
              <SceneStage member={m} name={DEMO.name} host={DEMO.host} zoom={1.1} className="-mx-5 h-[210px]" />
              <EmployeeAvatar id={m.id} className="relative mx-auto -mt-14 size-28 drop-shadow-lg" />
              <div className="relative mt-1 text-center">
                <h3 className="text-[22px] font-semibold tracking-tight">{m.name}</h3>
                <p className="text-[13.5px] font-semibold" style={{ color: m.colors.rim }}>{m.title}</p>
                <p className="text-[12.5px] text-[#77748a]">{m.nickname}</p>
                <p className="mt-2 text-[14px] italic text-[#4a4658]">&ldquo;{m.catchphrase}&rdquo;</p>
              </div>
              <p className="relative mt-4 flex gap-2 border-t border-black/[.06] pt-4 text-[13.5px] leading-snug text-[#4a4658]">
                <Check className="mt-0.5 size-4 shrink-0" style={{ color: m.colors.rim }} />{m.today}
              </p>
              <span className="relative mt-4 inline-flex items-center gap-1.5 self-center text-[14px] font-semibold text-[#151420]">{`Meet ${m.name}`}<ArrowRight className="size-4 transition group-hover:translate-x-0.5 rtl:-scale-x-100" /></span>
              <a href={marketingHref(teamPath(m.id))} aria-label={`Meet ${m.name}`} className="absolute inset-0 z-10 rounded-[26px]" />
            </li>
          ))}
        </ul>

        <div className="mt-12 flex flex-col items-center gap-3">
          <a href={appHref("/app/create")} className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#151420] transition hover:bg-white/90">
            Create my free website<ArrowRight className="size-4" />
          </a>
          <p className="max-w-2xl text-center text-[13px] leading-relaxed text-white/55">
            {`Your AI team comes with the ${AI_TEAM_PLAN} plan, and Morgan helps on every plan.`}{" "}
            <a href="#pricing" className="font-semibold text-white/80 underline decoration-white/30 underline-offset-4 hover:text-white">See pricing</a>
            {" "}AI can make mistakes, so you always check before anything goes out.
          </p>
        </div>
      </div>
    </section>
  );
}
