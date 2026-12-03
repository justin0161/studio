import { loadPublicSite, requestOrigin } from "@/lib/apps/public";
import { sitemapXml } from "@/lib/apps/seo";

// /s/<slug>/sitemap.xml: every indexable page of a published website.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await loadPublicSite(slug);
  if (!site || (site.seo && !site.seo.search.sitemap)) return new Response("Not found", { status: 404 });
  const xml = sitemapXml(site.doc, site.seo, `${await requestOrigin()}/s/${site.slug}`, site.seo?.optimisedAt ?? new Date().toISOString());
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=600" } });
}
