import { ArrowUpRight } from "lucide-react";
import type { SiteDoc } from "@/lib/site/schema";
import { contrastText } from "@/lib/site/theme";
import { DOMAINS } from "@/lib/domains";

/**
 * The Work Office App address of a connected website (one built elsewhere). The business's real pages live on
 * its own website, so this is a short page pointing there. It also carries the apps the owner switched
 * on, so "Book now" or "Leave a review" links on their website can point here.
 */
export function ConnectedHub({ doc, name, url, host, showBranding }: { doc: SiteDoc; name: string; url: string; host: string; showBranding: boolean }) {
  const t = doc.theme;
  return (
    <main className="flex min-h-[100svh] flex-col items-center justify-center px-6 py-16 text-center" style={{ background: t.background, color: t.text }}>
      {doc.brand.logoUrl
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={doc.brand.logoUrl} alt="" className="mb-6 h-14 w-auto max-w-[200px] object-contain" />
        : <span className="mb-6 flex size-14 items-center justify-center rounded-2xl text-[22px] font-semibold" style={{ background: t.primary, color: contrastText(t.primary) }}>{name.slice(0, 1).toUpperCase()}</span>}
      <h1 className="max-w-xl text-[clamp(1.8rem,5vw,2.6rem)] font-semibold leading-tight tracking-[-0.02em]">{name}</h1>
      <a href={url} rel="noopener" className="mt-8 inline-flex h-12 items-center gap-2 rounded-full px-6 text-[15px] font-semibold transition hover:opacity-90" style={{ background: t.primary, color: contrastText(t.primary) }}>
        {`Visit ${host}`}<ArrowUpRight className="size-4" />
      </a>
      {showBranding && (
        <a href={DOMAINS ? DOMAINS.marketing.origin + "/" : "/"} className="mt-16 text-[12px] opacity-50 hover:opacity-80">Made with Work Office App</a>
      )}
    </main>
  );
}
