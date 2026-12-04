import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Tracker } from "@/components/site/Tracker";
import { SiteApps } from "@/components/site/apps/SiteApps";
import { loadPublicSite, requestOrigin } from "@/lib/apps/public";
import { buildJsonLd, jsonLdScript, pageUrl, resolvePageMeta } from "@/lib/apps/seo";

type Params = { slug: string; path?: string[] };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug, path } = await params;
  const site = await loadPublicSite(slug);
  if (!site) return { title: "Not found" };
  const page = site.doc.pages.find((p) => p.slug === (path ?? []).join("/"));
  if (!page) return { title: "Not found" };
  const { title, description, noindex } = resolvePageMeta(site.doc, page, site.seo);
  const base: Metadata = { title: { absolute: title }, description, openGraph: { title, description, siteName: site.doc.brand.name } };
  const seo = site.seo;
  if (!seo) return base;

  // SEO Booster is installed: canonical address, sharing cards, indexing rules and verification.
  const url = pageUrl(`${await requestOrigin()}/s/${site.slug}`, page);
  const image = seo.social.image || undefined;
  return {
    ...base,
    alternates: { canonical: url },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    openGraph: { type: "website", locale: "en_GB", url, title, description, siteName: site.doc.brand.name, images: image ? [{ url: image, width: 1200, height: 630, alt: title }] : undefined },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : undefined, site: seo.social.twitter ? `@${seo.social.twitter}` : undefined },
    verification: {
      google: seo.search.google || undefined,
      other: seo.search.bing ? { "msvalidate.01": seo.search.bing } : undefined,
    },
  };
}

// Public, published customer website.
export default async function PublicSite({ params }: { params: Promise<Params> }) {
  const { slug, path } = await params;
  const site = await loadPublicSite(slug);
  if (!site) notFound();
  const pageSlug = (path ?? []).join("/");
  const page = site.doc.pages.find((p) => p.slug === pageSlug);
  if (!page) notFound();
  const jsonLd = site.seo ? buildJsonLd(site.doc, page, site.seo, `${await requestOrigin()}/s/${site.slug}`, site.reviews?.summary) : null;
  return (
    <>
      {/* Structured data is built from validated settings and escaped for a <script> tag. */}
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />}
      <SiteRenderer doc={site.doc} page={page} basePath={`/s/${site.slug}`} mode="public" siteId={site.id} showBranding={site.showBranding} alts={site.seo?.images} />
      <Tracker siteId={site.id} path={"/" + page.slug} />
      {(site.bookings || site.reviews || site.signups) && (
        <SiteApps slug={site.slug} path={"/" + page.slug} theme={site.doc.theme} brand={site.doc.brand.name} bookings={site.bookings} reviews={site.reviews} signups={site.signups} />
      )}
    </>
  );
}
