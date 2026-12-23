import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getContext } from "@/lib/data";
import { buildTemplate, templateById } from "@/lib/site/templates";
import { SiteRenderer } from "@/components/site/SiteRenderer";

export const metadata: Metadata = { title: "Theme preview", robots: { index: false } };

// A theme's home page on its own, for the theme cards in Maxxe's chat.
export default async function ThemePreview({ params }: { params: Promise<{ tid: string }> }) {
  const { tid } = await params;
  const tpl = templateById(tid);
  if (!tpl) notFound();
  await getContext();
  const doc = buildTemplate(tpl);
  return <SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="preview" />;
}
