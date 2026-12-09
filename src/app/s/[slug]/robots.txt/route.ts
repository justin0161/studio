import { loadPublicSite, siteBaseUrl } from "@/lib/apps/public";

// robots.txt on a website's own address (name.caspa.website/robots.txt): open to search engines,
// with the website's sitemap when it has one.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await loadPublicSite(slug);
  if (!site) return new Response("User-agent: *\nDisallow: /\n", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  const lines = ["User-agent: *", "Allow: /", "Disallow: /api/"];
  if (!site.seo || site.seo.search.sitemap) lines.push("", `Sitemap: ${await siteBaseUrl(site.slug)}/sitemap.xml`);
  return new Response(lines.join("\n") + "\n", { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=600" } });
}
