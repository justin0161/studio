import { notFound, permanentRedirect } from "next/navigation";
import { marketingHref } from "@/lib/domains";
import { guideByPressSlug, SWITCH_GUIDES } from "@/lib/switch-guides";

// These guides moved to /alternatives. Old press links keep working.
export const dynamicParams = false;
export function generateStaticParams() {
  return SWITCH_GUIDES.map((g) => ({ slug: g.pressSlug }));
}

export default async function OldPressArticle({ params }: { params: Promise<{ slug: string }> }) {
  const g = guideByPressSlug((await params).slug);
  if (!g) notFound();
  permanentRedirect(marketingHref(`/alternatives/${g.slug}`));
}
