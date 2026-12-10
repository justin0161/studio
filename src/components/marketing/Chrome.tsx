import { ArrowRight, ChevronDown } from "lucide-react";
import { Logo } from "@/components/ui";
import { LanguageButton } from "@/i18n/LanguagePicker";
import { appHref, marketingHref } from "@/lib/domains";
import { RESOURCES } from "@/lib/resources";

/** The Resources dropdown. Works without JavaScript (a native <details>). */
export function ResourcesMenu({ className = "" }: { className?: string }) {
  return (
    <details className={`group relative ${className}`}>
      <summary className="flex cursor-pointer list-none items-center gap-1 rounded-full px-3.5 py-2 transition hover:bg-black/[.05] hover:text-[#151420] [&::-webkit-details-marker]:hidden">
        Resources<ChevronDown className="size-3.5 transition group-open:rotate-180" />
      </summary>
      <div className="absolute start-0 top-11 z-40 w-72 rounded-2xl bg-white p-2 shadow-[0_24px_60px_-20px_rgba(19,16,41,.35),0_0_0_1px_rgba(19,16,41,.06)]">
        {RESOURCES.map((r) => (
          <a key={r.label} href={r.href()} className="block rounded-xl px-3.5 py-2.5 hover:bg-[#f4f2ee]">
            <span className="block text-[14.5px] font-semibold text-[#151420]">{r.label}</span>
            <span className="block text-[13px] text-[#77748a]">{r.text}</span>
          </a>
        ))}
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
          <a href={marketingHref("/")} aria-label="Caspa Studio home" className="shrink-0"><Logo className="text-[18px]" /></a>
          {section && <a href={section.href} className="hidden truncate border-s border-black/10 ps-3 text-[15px] font-semibold text-[#151420] sm:block">{section.label}</a>}
        </div>
        <nav className="hidden items-center text-[14.5px] text-[#4a4658] md:flex">
          <ResourcesMenu />
          <a href={marketingHref("/#pricing")} className="rounded-full px-3.5 py-2 transition hover:bg-black/[.05] hover:text-[#151420]">Pricing</a>
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          <LanguageButton className="hidden h-10 rounded-full px-3 sm:inline-flex" />
          <a href={appHref("/login")} className="hidden h-10 items-center rounded-full px-4 text-sm font-medium text-[#4a4658] hover:text-[#151420] sm:inline-flex">Log in</a>
          <a href={appHref("/app/create")} className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#151420] px-4 text-sm font-semibold text-white transition hover:bg-[#2b2938] sm:px-5">Start free<ArrowRight className="size-3.5" /></a>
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
            <p className="mt-3 max-w-xs text-sm text-[#77748a]">Build your website with AI, then run your business from it. Made in the UK.</p>
          </div>
          <div className="grid grid-cols-2 gap-x-12 gap-y-2.5 text-sm sm:grid-cols-3">
            {RESOURCES.map((r) => <a key={r.label} href={r.href()} className="text-[#4a4658] hover:text-[#151420]">{r.label}</a>)}
            <a href={marketingHref("/")} className="text-[#4a4658] hover:text-[#151420]">Home</a>
            <a href={marketingHref("/#pricing")} className="text-[#4a4658] hover:text-[#151420]">Pricing</a>
            <a href={marketingHref("/about")} className="text-[#4a4658] hover:text-[#151420]">About</a>
            <a href={marketingHref("/privacy")} className="text-[#4a4658] hover:text-[#151420]">Privacy policy</a>
          </div>
        </div>
        <p className="mt-10 border-t border-black/[.06] pt-6 text-sm text-[#77748a]">© {new Date().getFullYear()} Caspa Studio. All rights reserved.</p>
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
        <a href={href ?? appHref("/app/create")} className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#151420] transition hover:bg-white/90">{label}<ArrowRight className="size-4" /></a>
        <p className="mt-4 text-[13px] text-white/45">Free plan and free .caspa.website address, no card needed. Already have an account? <a href={appHref("/login")} className="underline underline-offset-2 hover:text-white/80">Log in</a></p>
      </div>
    </section>
  );
}

/** Safe JSON-LD script. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
