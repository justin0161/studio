import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { SiteRenderer, SiteShell } from "@/components/site/SiteRenderer";
import { AppView, appMeta, type SP } from "@/components/site/apps/pages/views";
import { AutoSubmit, ShopBasket } from "@/components/site/apps/pages/client";
import { appLinks, matchAppRoute, type AppRoute } from "@/lib/apps/site-pages";
import type { Page } from "@/lib/site/schema";
import { Tracker } from "@/components/site/Tracker";
import { SiteApps } from "@/components/site/apps/SiteApps";
import { AnnouncementBar, WhatsAppButton } from "@/components/site/apps/SiteExtras";
import { SitePopups } from "@/components/site/apps/Popups";
import { SiteChat } from "@/components/site/apps/SiteChat";
import { suggestedQuestions } from "@/lib/apps/site-chat";
import { announcementShowing } from "@/lib/apps/announcement";
import { loadAppItems, loadPublicSite, requestOrigin, requestTime, siteBaseUrl, sitePathBase } from "@/lib/apps/public";
import { buildJsonLd, jsonLdScript, pageUrl, resolvePageMeta } from "@/lib/apps/seo";
import { ConnectedHub } from "@/components/site/ConnectedHub";
import { siteHost } from "@/lib/connect";

type Params = { slug: string; path?: string[] };
type Site = NonNullable<Awaited<ReturnType<typeof loadPublicSite>>>;

/** The page the owner made at this address, or else the app page (Shop, Events...) that lives there. */
function resolve(site: Site, path: string[] = []): { page: Page; route: null } | { page: null; route: AppRoute } | null {
  const page = site.doc.pages.find((p) => p.slug === path.join("/"));
  if (page) return { page, route: null };
  const route = matchAppRoute(site.apps, path);
  return route ? { page: null, route } : null;
}

async function appMetadata(site: Site, route: AppRoute, path: string[]): Promise<Metadata> {
  const items = await loadAppItems(site.slug, route.app);
  const m = appMeta(route, site.apps, items, site.doc.brand.name);
  if (!m.found) return { title: "Not found" };
  const url = `${await siteBaseUrl(site.slug)}/${path.join("/")}`;
  const image = m.image || site.seo?.social.image || undefined;
  return {
    title: { absolute: m.title }, description: m.description || undefined,
    alternates: {
      ...(site.seo || route.app === "blog" ? { canonical: url } : {}),
      ...(route.app === "blog" ? { types: { "application/rss+xml": [{ url: `${await siteBaseUrl(site.slug)}/rss.xml`, title: `${site.apps.blog?.title ?? "Blog"} | ${site.doc.brand.name}` }] } } : {}),
    },
    openGraph: m.article
      ? { type: "article", url, title: m.title, description: m.description || undefined, siteName: site.doc.brand.name, images: image ? [{ url: image, alt: m.title }] : undefined,
        publishedTime: m.article.published, modifiedTime: m.article.modified, authors: m.article.author ? [m.article.author] : undefined, tags: m.article.tags, section: m.article.section || undefined }
      : { type: "website", url, title: m.title, description: m.description || undefined, siteName: site.doc.brand.name, images: image ? [{ url: image, alt: m.title }] : undefined },
    twitter: { card: image ? "summary_large_image" : "summary", title: m.title, description: m.description || undefined, images: image ? [image] : undefined },
  };
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug, path } = await params;
  const site = await loadPublicSite(slug);
  if (!site) return { title: "Not found" };
  const found = resolve(site, path);
  if (!found) return { title: "Not found" };
  if (found.route) return appMetadata(site, found.route, path ?? []);
  if (site.externalUrl) return { title: { absolute: site.name || site.doc.brand.name }, alternates: { canonical: site.externalUrl } };
  const page = found.page;
  const { title, description, noindex } = resolvePageMeta(site.doc, page, site.seo);
  const base: Metadata = { title: { absolute: title }, description, openGraph: { title, description, siteName: site.doc.brand.name } };
  const seo = site.seo;
  if (!seo) return base;

  // SEO Booster is installed: canonical address, sharing cards, indexing rules and verification.
  const url = pageUrl(await siteBaseUrl(site.slug), page);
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
export default async function PublicSite({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<SP> }) {
  const { slug, path } = await params;
  const site = await loadPublicSite(slug);
  if (!site) notFound();
  const found = resolve(site, path);
  // A connected website keeps its own pages: anything that isn't an app page goes there.
  if (site.externalUrl && (!found || (found.page && found.page.slug !== ""))) redirect(site.externalUrl);
  if (!found) notFound();
  const base = await sitePathBase(site.slug);
  const extraLinks = appLinks(site.apps, site.doc.pages.map((p) => p.slug));
  const basket = site.apps.store ? <ShopBasket slug={site.slug} base={base} store={site.apps.store} /> : null;
  const wa = site.whatsapp?.number ? site.whatsapp : null;
  const chat = site.popups?.chat.on ? site.popups.chat : null;
  const apps = (pagePath: string) => (
    <>
      {(site.bookings || site.reviews || site.signups) && (
        <SiteApps slug={site.slug} path={pagePath} theme={site.doc.theme} brand={site.doc.brand.name} bookings={site.bookings} reviews={site.reviews} signups={site.signups} />
      )}
      {site.popups && site.popups.popups.some((p) => p.on) && <SitePopups slug={site.slug} path={pagePath} s={site.popups} primary={site.doc.theme.primary} />}
      {chat && (
        <SiteChat slug={site.slug} path={pagePath} s={chat} brand={site.doc.brand.name || site.name} logo={site.doc.brand.logoUrl || undefined} primary={site.doc.theme.primary}
          suggestions={suggestedQuestions(site.doc, chat)} base={base}
          raise={(wa && wa.side === chat.side ? 1 : 0) + (site.bookings && (site.bookings.position ?? "right") === chat.side ? 1 : 0)} />
      )}
      {wa && <WhatsAppButton s={wa} stacked={Boolean(site.bookings && (site.bookings.position ?? "right") === wa.side)} />}
    </>
  );
  // The announcement bar sits above the website, on every page, until its last day.
  const bar = site.announcement && announcementShowing(site.announcement, new Date(requestTime()).toISOString().slice(0, 10))
    ? <AnnouncementBar s={site.announcement} primary={site.doc.theme.primary} /> : null;

  if (found.route) {
    const route = found.route;
    const pagePath = "/" + (path ?? []).join("/");
    const [items, sp, origin] = await Promise.all([loadAppItems(site.slug, route.app), searchParams, requestOrigin()]);
    const first = (path ?? [])[0];
    const shell: Page = { id: `app:${first}`, slug: first, title: extraLinks.find((l) => l.slug === first)?.title ?? first, seo: { title: "", description: "" }, sections: [] };
    return (
      <>
        {bar}
        <SiteShell doc={site.doc} page={shell} ctx={{ basePath: base, mode: "public", siteId: site.id, pagePath }} showBranding={site.showBranding} extraLinks={extraLinks} after={<>{basket}<AutoSubmit /></>}>
          <AppView route={route} ctx={{ slug: site.slug, base, apps: site.apps, items, sp, brand: site.doc.brand.name, origin, now: requestTime() }} />
        </SiteShell>
        <Tracker siteId={site.id} path={pagePath} />
        {apps(pagePath)}
      </>
    );
  }

  // Its Maxxe address is a small page pointing there, carrying the apps (bookings, reviews,
  // sign-ups) the owner switched on. Visits are only counted on the website itself.
  if (site.externalUrl) {
    return (
      <>
        <ConnectedHub doc={site.doc} name={site.name || site.doc.brand.name} url={site.externalUrl} host={siteHost(site.externalUrl)} showBranding={site.showBranding} />
        {apps("/")}
      </>
    );
  }
  const page = found.page;
  const jsonLd = site.seo ? buildJsonLd(site.doc, page, site.seo, await siteBaseUrl(site.slug), site.reviews?.summary) : null;
  return (
    <>
      {/* Structured data is built from validated settings and escaped for a <script> tag. */}
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />}
      {bar}
      <SiteRenderer doc={site.doc} page={page} basePath={base} mode="public" siteId={site.id} showBranding={site.showBranding} alts={site.seo?.images} extraLinks={extraLinks} after={basket} />
      <Tracker siteId={site.id} path={"/" + page.slug} />
      {apps("/" + page.slug)}
    </>
  );
}
