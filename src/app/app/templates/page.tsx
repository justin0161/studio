import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { Thumbnail } from "@/components/site/Thumbnail";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { INDUSTRIES } from "@/lib/site/industries";
import { generateDemoSite } from "@/lib/site/demo-generator";
import { getContext } from "@/lib/data";
import { UseTemplateButton } from "./UseTemplateButton";

export const metadata: Metadata = { title: "Templates" };

export default async function TemplatesPage() {
  await getContext();
  const templates = INDUSTRIES.filter((i) => i.key !== "general").map((ind) => ({ ind, doc: generateDemoSite({ prompt: `A ${ind.label} business website with services, about, testimonials and contact pages` }) }));
  return (
    <div className="animate-fade-up">
      <PageHeader title="Templates" description="Start from a professionally designed starting point, then make it yours in the editor or with AI." />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {templates.map(({ ind, doc }) => (
          <div key={ind.key} className="group overflow-hidden rounded-2xl border border-line bg-panel">
            <div className="border-b border-line">
              <Thumbnail aspect={0.7}><SiteRenderer doc={doc} page={doc.pages[0]} basePath="#" mode="thumb" /></Thumbnail>
            </div>
            <div className="flex items-center justify-between gap-3 p-4">
              <div>
                <p className="font-semibold">{ind.label}</p>
                <p className="text-xs text-ink-3">{doc.pages.length} pages · {doc.pages.map((p) => p.title).join(", ")}</p>
              </div>
              <UseTemplateButton industry={ind.key} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
