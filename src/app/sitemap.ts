import type { MetadataRoute } from "next";
import { DOMAINS, parseBaseUrl, pressHref } from "@/lib/domains";
import { SWITCH_GUIDES } from "@/lib/switch-guides";
import { COMPARISONS } from "@/lib/compare";
import { BLOG_POSTS } from "@/lib/blog";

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
    { url: at(pressHref()), changeFrequency: "weekly", priority: 0.7 },
    { url: at("/alternatives"), changeFrequency: "monthly", priority: 0.6 },
    { url: at("/compare"), changeFrequency: "monthly", priority: 0.6 },
    ...COMPARISONS.map((c) => ({ url: at(`/compare/${c.slug}`), lastModified: c.published, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: at("/tools"), changeFrequency: "monthly", priority: 0.6 },
    { url: at("/tools/qr-code-generator"), changeFrequency: "monthly", priority: 0.8 },
    { url: at("/blog"), changeFrequency: "weekly", priority: 0.6 },
    ...BLOG_POSTS.map((b) => ({ url: at(`/blog/${b.slug}`), lastModified: b.published, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...SWITCH_GUIDES.map((g) => ({ url: at(`/alternatives/${g.slug}`), lastModified: g.published, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
