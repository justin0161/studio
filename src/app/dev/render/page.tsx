// Development-only: renders a freshly generated site from ?p=<brief>&page=<slug>
// so the visual QA script (npm run qa:sites) can check real pages in a browser.
// Not available in production builds.
import { notFound } from "next/navigation";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { polishSite } from "@/lib/site/quality";
import { SiteRenderer } from "@/components/site/SiteRenderer";

export const dynamic = "force-dynamic";

export default async function DevRender({ searchParams }: { searchParams: Promise<{ p?: string; page?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { p = "", page = "" } = await searchParams;
  if (!p) notFound();
  const { doc } = polishSite(generateDemoSite({ prompt: p }));
  const pg = doc.pages.find((x) => x.slug === page) ?? doc.pages[0];
  return <SiteRenderer doc={doc} page={pg} basePath={`/dev/render`} mode="preview" showBranding={false} />;
}
