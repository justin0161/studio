import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Chrome";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { pageHref } from "@/components/marketing/ArticleView";

/** Header, footer and visit counter around a marketing page. */
export function ContentShell({ section, children }: { section: { label: string; href: string }; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      <MarketingHeader section={{ label: section.label, href: pageHref(section.href) }} />
      <main>{children}</main>
      <MarketingFooter />
    </div>
  );
}

/** The big heading at the top of an index page. */
export function IndexHero({ eyebrow, title, text, children }: { eyebrow: string; title: string; text: string; children?: ReactNode }) {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-10 pt-16 sm:px-8 sm:pt-24">
      <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#77748a]">{eyebrow}</p>
      <h1 className="mt-4 max-w-3xl text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.045em] text-balance sm:text-[3.6rem]">{title}</h1>
      <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-[#4a4658]">{text}</p>
      {children}
    </section>
  );
}

export type CardItem = { href: string; title: string; text: string; meta?: string };

/** A grid of linked cards. */
export function CardGrid({ items, cols = 3 }: { items: CardItem[]; cols?: 2 | 3 }) {
  return (
    <ul className={`grid gap-4 sm:grid-cols-2 ${cols === 3 ? "lg:grid-cols-3" : ""}`}>
      {items.map((c) => (
        <li key={c.href}>
          <a href={pageHref(c.href)} className="group flex h-full flex-col rounded-[22px] border border-black/[.08] p-6 transition hover:border-black/20 hover:bg-[#faf9f6]">
            {c.meta && <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#77748a]">{c.meta}</p>}
            <h3 className="mt-1.5 text-[1.12rem] font-semibold leading-snug tracking-[-0.01em] group-hover:underline group-hover:underline-offset-4">{c.title}</h3>
            <p className="mt-2 flex-1 text-[15px] leading-relaxed text-[#4a4658]">{c.text}</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold">Read more<ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
          </a>
        </li>
      ))}
    </ul>
  );
}
