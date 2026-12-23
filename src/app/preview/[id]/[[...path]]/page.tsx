import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { normalizeDoc } from "@/lib/site/schema";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { PreviewBar } from "@/components/site/PreviewBar";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };

// Private draft preview: only members of the site's workspace can see it (RLS).
export default async function PreviewPage({ params }: { params: Promise<{ id: string; path?: string[] }> }) {
  const { id, path } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await getContext();
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("id,draft,name").eq("id", id).maybeSingle();
  if (!site) notFound();
  const doc = normalizeDoc(site.draft);
  const slug = (path ?? []).join("/");
  const page = doc.pages.find((p) => p.slug === slug);
  if (!page) notFound();
  return (
    <>
      <PreviewBar id={id} />
      <SiteRenderer doc={doc} page={page} basePath={`/preview/${id}`} mode="preview" />
    </>
  );
}
