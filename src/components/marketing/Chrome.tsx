import { ArrowRight, ChevronDown, ChevronRight, Menu } from "lucide-react";
import { Logo } from "@/components/ui";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { TEAM_ORDER, teamPageFor, teamPath } from "@/lib/content/ai-team";
import { appHref, marketingHref } from "@/lib/domains";
import { RESOURCES } from "@/lib/resources";
import { TEAM_ON } from "@/lib/features";

/** The AI team dropdown: every teammate, with a link to their own page. Works without JavaScript (a native <details>). */
export function TeamMenu({ className = "", align = "center" }: { className?: string; align?: "center" | "start" }) {
  if (!TEAM_ON) return null;
  const [boss, ...team] = TEAM_ORDER;
  return (
    <details name="mk-nav" className={`group relative ${className}`}>
      <summary className="flex cursor-pointer list-none items-center gap-1 rounded-full px-3.5 py-2 transition hover:bg-black/[.05] hover:text-[#0f172a] [&::-webkit-details-marker]:hidden">
        AI team<ChevronDown className="size-3.5 transition group-open:rotate-180" />
      </summary>
      <div className={`absolute top-11 z-40 w-[min(700px,calc(100vw-2rem))] rounded-3xl ${align === "start" ? "start-0" : "left-1/2 -translate-x-1/2"} bg-white p-2.5 text-start shadow-[0_24px_60px_-20px_rgba(19,16,41,.35),0_0_0_1px_rgba(19,16,41,.06)]`}>
        <a href={marketingHref(teamPath(boss.id))} className="emp-host flex items-center gap-3.5 rounded-2xl bg-[linear-gradient(120deg,#f1edff,#faf8ff)] p-3 transition hover:bg-[#e8f0ff]">
          <EmployeeAvatar id={boss.id} still className="size-14" />
          <span className="min-w-0">
            <span className="block text-[15.5px] font-semibold text-[#0f172a]">{boss.name} <span className="text-[12.5px] font-semibold text-[#6c47ff]">{`· ${teamPageFor(boss.id).role}`}</span></span>
            <span className="block text-[13px] text-[#475569]">Plans your next steps and hands jobs to the team. Free on every plan.</span>
          </span>
        </a>
        <ul className="mt-1.5 grid grid-cols-1 gap-0.5 sm:grid-cols-3">
          {team.map((m) => (
            <li key={m.id}>
              <a href={marketingHref(teamPath(m.id))} className="emp-host flex items-center gap-2.5 rounded-xl p-2 transition hover:bg-[#f4f2ee]">
                <EmployeeAvatar id={m.id} still className="size-10" />
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold leading-tight text-[#0f172a]">{m.name}</span>
                  <span className="block text-[12.5px] leading-tight text-[#64748b]">{m.short}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <a href={marketingHref("/ai-team")} className="mt-1.5 flex items-center justify-between rounded-2xl border-t border-black/[.06] px-3 pb-1.5 pt-3 text-[14px] font-semibold text-[#5a35e8] hover:text-[#0f172a]">
          Meet the whole AI team<ArrowRight className="size-4" />
        </a>
      </div>
    </details>
  );
}

/** The AI team as a compact list, for phone menus. */
export function TeamMenuList() {
  if (!TEAM_ON) return null;
  return (
    <>
      <p className="px-4 pb-1 pt-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">AI team</p>
      <ul className="grid grid-cols-2 gap-0.5 px-1">
        {TEAM_ORDER.map((m) => (
          <li key={m.id}>
            <a href={marketingHref(teamPath(m.id))} className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-[14.5px] font-medium hover:bg-[#f4f2ee]">
              <EmployeeAvatar id={m.id} still className="size-8" />{m.name}
            </a>
          </li>
        ))}
      </ul>
      <a href={marketingHref("/ai-team")} className="mx-1 mt-0.5 flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-[14.5px] font-semibold text-[#5a35e8] hover:bg-[#f4f2ee]">Meet the whole team<ArrowRight className="size-3.5" /></a>
    </>
  );
}

/** The Resources dropdown. Works without JavaScript (a native <details>). */
export function ResourcesMenu({ className = "" }: { className?: string }) {
  return (
    <details name="mk-nav" className={`group relative ${className}`}>
      <summary className="flex h-8 cursor-pointer list-none items-center gap-1 rounded-full px-3.5 text-[13.5px] font-medium tracking-[-0.01em] text-[#3f4350] transition hover:bg-white hover:text-[#0c0e14] hover:shadow-[0_0_0_1px_rgba(12,14,20,.05),0_1px_3px_rgba(12,14,20,.08)] group-open:bg-white group-open:text-[#0c0e14] group-open:shadow-[0_0_0_1px_rgba(12,14,20,.05),0_1px_3px_rgba(12,14,20,.08)] [&::-webkit-details-marker]:hidden">
        Resources<ChevronDown className="size-3.5 opacity-60 transition group-open:rotate-180" />
      </summary>
      <div className="absolute end-0 top-11 z-40 w-[min(30rem,calc(100vw-2rem))] whitespace-normal rounded-[20px] bg-white p-2 shadow-[0_0_0_1px_rgba(12,14,20,.06),0_24px_48px_-16px_rgba(19,16,41,.28),0_2px_6px_rgba(19,16,41,.05)]">
        <ul className="grid grid-cols-2 gap-0.5">
          {RESOURCES.map((r) => (
            <li key={r.label}>
              <a href={r.href()} className="group/r block rounded-xl px-3 py-2.5 transition hover:bg-[#f5f5f8]">
                <span className="flex items-center gap-1 text-[13.5px] font-semibold tracking-[-0.01em] text-[#0c0e14]">{r.label}<ChevronRight className="size-3.5 -translate-x-1 text-[#6c47ff] opacity-0 transition group-hover/r:translate-x-0 group-hover/r:opacity-100" /></span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-[#6b7080]">{r.text}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

/** Header for the public resource pages (blog, compare, alternatives, tools, press). */
export function MarketingHeader({ section }: { section?: { label: string; href: string } }) {
  return (
    <header className="sticky top-0 z-30 border-b border-black/[.06] bg-white">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <a href={marketingHref("/")} aria-label="Maxxe home" className="shrink-0"><Logo mark className="text-[18px]" /></a>
          {section && <a href={section.href} className="hidden truncate border-s border-black/10 ps-3 text-[15px] font-semibold text-[#0f172a] sm:block">{section.label}</a>}
        </div>
        <nav className="hidden items-center whitespace-nowrap text-[14.5px] text-[#475569] lg:flex">
          <TeamMenu />
          <ResourcesMenu />
          <a href={marketingHref("/#pricing")} className="rounded-full px-3.5 py-2 transition hover:bg-black/[.05] hover:text-[#0f172a]">Pricing</a>
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          
          <a href={appHref("/login")} className="hidden h-10 items-center rounded-full px-4 text-sm font-medium text-[#475569] hover:text-[#0f172a] sm:inline-flex">Log in</a>
          <a href={appHref("/app/create")} className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full btn-night px-4 text-sm font-semibold text-white sm:px-5">Start free<ArrowRight className="size-3.5" /></a>
          <details className="group relative lg:hidden">
            <summary aria-label="Menu" className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full text-[#0f172a] hover:bg-black/[.05] [&::-webkit-details-marker]:hidden"><Menu className="size-5" /></summary>
            <div className="absolute end-0 top-12 max-h-[80vh] w-72 overflow-y-auto rounded-2xl bg-white p-2 shadow-[0_24px_60px_-20px_rgba(19,16,41,.35),0_0_0_1px_rgba(19,16,41,.06)]">
              <TeamMenuList />
              <p className="px-4 pb-1 pt-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">Resources</p>
              {RESOURCES.map((r) => <a key={r.label} href={r.href()} className="block rounded-xl px-4 py-2.5 text-[15px] font-medium hover:bg-[#f4f2ee]">{r.label}</a>)}
              <div className="my-1 border-t border-black/[.06]" />
              <a href={marketingHref("/#pricing")} className="block rounded-xl px-4 py-3 text-[15px] font-medium hover:bg-[#f4f2ee]">Pricing</a>
              <a href={appHref("/login")} className="block rounded-xl px-4 py-3 text-[15px] font-medium hover:bg-[#f4f2ee]">Log in</a>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-black/[.06]">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row">
          <div>
            <Logo className="text-[17px]" />
            <p className="mt-3 max-w-xs text-sm text-[#64748b]">Maxxe builds your website for you. Made in the UK.</p>
          </div>
          <div className="grid grid-cols-2 gap-x-12 gap-y-2.5 text-sm sm:grid-cols-3">
            {TEAM_ON && <a href={marketingHref("/ai-team")} className="text-[#475569] hover:text-[#0f172a]">AI team</a>}
            {RESOURCES.map((r) => <a key={r.label} href={r.href()} className="text-[#475569] hover:text-[#0f172a]">{r.label}</a>)}
            <a href={marketingHref("/")} className="text-[#475569] hover:text-[#0f172a]">Home</a>
            <a href={marketingHref("/#pricing")} className="text-[#475569] hover:text-[#0f172a]">Pricing</a>
            <a href={marketingHref("/about")} className="text-[#475569] hover:text-[#0f172a]">About</a>
            <a href={marketingHref("/privacy")} className="text-[#475569] hover:text-[#0f172a]">Privacy policy</a>
          </div>
        </div>
        <p className="mt-10 border-t border-black/[.06] pt-6 text-sm text-[#64748b]">© {new Date().getFullYear()} Maxxe. All rights reserved.</p>
      </div>
    </footer>
  );
}

/** A simple dark call to action used at the foot of resource pages. */
export function StartCta({ title, text, label = "Build my website", href }: { title: string; text: string; label?: string; href?: string }) {
  return (
    <section className="px-5 pb-20 sm:px-8">
      <div className="mx-auto max-w-6xl rounded-[28px] bg-[#100e0b] px-6 py-14 text-center text-white sm:px-12">
        <h2 className="mx-auto max-w-2xl text-[1.9rem] font-semibold leading-tight tracking-[-0.03em] text-balance sm:text-[2.4rem]">{title}</h2>
        <p className="mx-auto mt-4 max-w-lg text-[16px] text-white/60">{text}</p>
        <a href={href ?? appHref("/app/create")} className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#0f172a] transition hover:bg-white/90">{label}<ArrowRight className="size-4" /></a>
        <p className="mt-4 text-[13px] text-white/45">Free plan and free .caspa.website address, no card needed. Already have an account? <a href={appHref("/login")} className="underline underline-offset-2 hover:text-white/80">Log in</a></p>
      </div>
    </section>
  );
}

/** Safe JSON-LD script. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
