import type { MetadataRoute } from "next";
import { DOMAINS, parseBaseUrl } from "@/lib/domains";
import { SWITCH_GUIDES } from "@/lib/switch-guides";

// The marketing pages, for search engines. Addresses come from the deployment's public URL
// settings; with none set there's no address to list, so the sitemap is empty.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = DOMAINS?.marketing ?? parseBaseUrl(process.env.NEXT_PUBLIC_APP_URL);
  if (!base) return [];
  const at = (path: string) => new URL(path, base).toString();
  return [
    { url: at("/"), changeFrequency: "weekly", priority: 1 },
    { url: at("/learn"), changeFrequency: "weekly", priority: 0.8 },
    { url: at("/about"), changeFrequency: "monthly", priority: 0.6 },
    { url: at("/enterprise"), changeFrequency: "monthly", priority: 0.6 },
    ...SWITCH_GUIDES.map((g) => ({ url: at(`/switch/${g.slug}`), changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
