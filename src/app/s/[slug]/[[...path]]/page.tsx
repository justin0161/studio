import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { normalizeDoc } from "@/lib/site/schema";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { Tracker } from "@/components/site/Tracker";

type Params = { slug: string; path?: string[] };

const load = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{3,48}$/.test(slug)) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_published_site", { p_slug: slug });
  const row = Array.isArray(data) ? data[0] : null;
  if (!row) return null;
  return { id: row.id as string, slug: row.slug as string, showBranding: Boolean(row.show_branding), doc: normalizeDoc(row.document) };
});

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug, path } = await params;
  const site = await load(slug);
  if (!site) return { title: "Not found" };
  const page = site.doc.pages.find((p) => p.slug === (path ?? []).join("/"));
  const title = page?.seo.title || (page?.slug ? `${page.title} | ${site.doc.brand.name}` : site.doc.seo.title || site.doc.brand.name);
  const description = page?.seo.description || site.doc.seo.description;
  return { title: { absolute: title }, description, openGraph: { title, description, siteName: site.doc.brand.name } };
}

// Public, published customer website.
export default async function PublicSite({ params }: { params: Promise<Params> }) {
  const { slug, path } = await params;
  const site = await load(slug);
  if (!site) notFound();
  const pageSlug = (path ?? []).join("/");
  const page = site.doc.pages.find((p) => p.slug === pageSlug);
  if (!page) notFound();
  return (
    <>
      <SiteRenderer doc={site.doc} page={page} basePath={`/s/${site.slug}`} mode="public" siteId={site.id} showBranding={site.showBranding} />
      <Tracker siteId={site.id} path={"/" + page.slug} />
    </>
  );
}
