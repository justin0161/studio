import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { showcaseSites } from "@/lib/site/showcase";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Thumbnail } from "@/components/site/Thumbnail";

/** "Made with Caspa Studio": real generated sites, each a one-click starting point. */
export function Showcase() {
  const sites = showcaseSites();
  return (
    <section className="mt-14">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-accent">Made with Caspa Studio</p>
          <h2 className="mt-1.5 text-[1.5rem] font-semibold tracking-[-0.03em] sm:text-[1.75rem]">Need a spark? Start from one of these</h2>
        </div>
        <p className="hidden max-w-xs text-right text-[13px] text-ink-3 md:block">Every one was built by Caspa Studio from a single sentence. Hover to scroll through it.</p>
      </div>
      <div className="-mx-4 mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10">
        {sites.map((s) => (
          <Link key={s.label} href={`/app/create?prompt=${encodeURIComponent(s.prompt)}`}
            className="group w-[270px] shrink-0 snap-start sm:w-[300px]">
            <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-black/[.07] shadow-[0_2px_6px_rgba(17,17,24,.04)] transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_28px_60px_-24px_rgba(17,17,24,.45)]">
              <Thumbnail aspect={1.25} scroll><SiteRenderer doc={s.doc} page={s.doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
            </div>
            <div className="mt-3 flex items-center justify-between px-0.5">
              <span className="text-[14.5px] font-semibold">{s.label}</span>
              <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent opacity-70 transition group-hover:opacity-100">Make one like this<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Slowly drifting columns of real generated sites, used as an ambient backdrop. */
export function ShowcaseBackdrop() {
  const sites = showcaseSites();
  const cols = [sites.slice(0, 2), sites.slice(2, 4), sites.slice(4, 6)];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden [mask-image:radial-gradient(75%_70%_at_50%_35%,transparent_25%,black_80%)]">
      <div className="mx-auto grid h-full max-w-[1500px] grid-cols-3 gap-6 px-6 opacity-[.22]">
        {cols.map((col, c) => (
          <div key={c} className={c === 1 ? "studio-drift-rev" : "studio-drift"} style={{ animationDuration: `${70 + c * 12}s` }}>
            {[...col, ...col].map((s, i) => (
              <div key={i} className="mb-6 overflow-hidden rounded-2xl bg-white ring-1 ring-black/10">
                <Thumbnail aspect={1.4}><SiteRenderer doc={s.doc} page={s.doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(55%_60%_at_50%_42%,#f6f6f8_45%,rgba(246,246,248,.75)_70%,rgba(246,246,248,.2))]" />
    </div>
  );
}
