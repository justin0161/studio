import { loadAppItems, loadPublicSite, requestOrigin } from "@/lib/apps/public";
import { sitemapXml } from "@/lib/apps/seo";
import { appLinks } from "@/lib/apps/site-pages";
import { COLLECTION_APPS, KINDS, jobOpen } from "@/lib/apps/collections";

// /s/<slug>/sitemap.xml: every indexable page of a published website, including app pages.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await loadPublicSite(slug);
  if (!site || (site.seo && !site.seo.search.sitemap)) return new Response("Not found", { status: 404 });
  const taken = site.doc.pages.map((p) => p.slug);
  const extra: { path: string; lastmod?: string }[] = appLinks(site.apps, taken).map((l) => ({ path: l.slug }));
  const today = new Date().toISOString().slice(0, 10);
  const on = COLLECTION_APPS.filter((a) => site.apps[a]);
  const lists = await Promise.all(on.map((a) => loadAppItems(site.slug, a)));
  for (const items of lists) for (const i of items) {
    const path = KINDS[i.kind].path;
    // Roadmap ideas don't have their own pages, and a page the owner made at that address wins.
    if (i.kind === "roadmap" || taken.includes(path)) continue;
    if (i.kind === "changelog" && !site.apps.saas?.changelog.on) continue;
    if (i.kind === "job" && !jobOpen(i, today)) continue;
    extra.push({ path: `${path}/${i.slug}`, lastmod: i.updated_at });
  }
  const xml = sitemapXml(site.doc, site.seo, `${await requestOrigin()}/s/${site.slug}`, site.seo?.optimisedAt ?? new Date().toISOString(), extra.slice(0, 5000));
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=600" } });
}
