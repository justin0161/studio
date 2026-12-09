import { notFound, permanentRedirect } from "next/navigation";
import { pressHref } from "@/lib/domains";
import { SWITCH_GUIDES, switchGuide } from "@/lib/switch-guides";

// The switching guides now live in the press section. Old links keep working.
export const dynamicParams = false;
export function generateStaticParams() {
  return SWITCH_GUIDES.map((g) => ({ from: g.slug }));
}

export default async function SwitchRedirect({ params }: { params: Promise<{ from: string }> }) {
  const g = switchGuide((await params).from);
  if (!g) notFound();
  permanentRedirect(pressHref(g.pressSlug));
}
