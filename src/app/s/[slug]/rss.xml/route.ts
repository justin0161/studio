import { loadAppItems, loadPublicSite, siteBaseUrl } from "@/lib/apps/public";
import { list, t } from "@/lib/apps/collections";
import { sortPosts, postSummary } from "@/lib/apps/blog";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");

// /s/<slug>/rss.xml (or /rss.xml on the website's own address): the Blog's latest posts, so
// readers can follow it in a feed reader and other sites can pick up new posts.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await loadPublicSite(slug);
  if (!site?.apps.blog) return new Response("Not found", { status: 404 });
  const base = await siteBaseUrl(site.slug);
  const blog = site.apps.blog;
  const posts = sortPosts(await loadAppItems(site.slug, "blog")).slice(0, 50);
  const day = (d: string) => new Date(`${d.slice(0, 10)}T09:00:00Z`).toUTCString();
  const items = posts.map((i) => {
    const url = `${base}/blog/${i.slug}`;
    const cover = list(i, "images")[0];
    return `<item><title>${esc(t(i, "title"))}</title><link>${esc(url)}</link><guid isPermaLink="true">${esc(url)}</guid>`
      + `<pubDate>${day(t(i, "date") || i.created_at)}</pubDate><description>${esc(postSummary(i, 400))}</description>`
      + (t(i, "category") ? `<category>${esc(t(i, "category"))}</category>` : "")
      + (cover ? `<enclosure url="${esc(cover)}" type="image/${/\.png(\?|$)/i.test(cover) ? "png" : /\.webp(\?|$)/i.test(cover) ? "webp" : "jpeg"}" length="0"/>` : "")
      + `</item>`;
  }).join("");
  const name = site.doc.brand.name;
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>`
    + `<title>${esc(`${blog.title} | ${name}`)}</title><link>${esc(`${base}/blog`)}</link><description>${esc(blog.intro || `The latest posts from ${name}.`)}</description>`
    + `<language>en</language><atom:link href="${esc(`${base}/rss.xml`)}" rel="self" type="application/rss+xml"/>`
    + (posts[0] ? `<lastBuildDate>${new Date(posts[0].updated_at || posts[0].created_at).toUTCString()}</lastBuildDate>` : "")
    + items + `</channel></rss>`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=600" } });
}
