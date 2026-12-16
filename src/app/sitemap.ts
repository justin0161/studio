import type { MetadataRoute } from "next";
import { DOMAINS, parseBaseUrl, pressHref } from "@/lib/domains";
import { PAGES } from "@/lib/content/registry";

const PRIORITY: Record<string, number> = { Home: 1, Guide: 0.7, "For your business": 0.8, Glossary: 0.6, News: 0.5, "Free tool": 0.8, Compare: 0.8, Alternatives: 0.8, "AI team": 0.9, "AI employee": 0.9 };

// The marketing pages, for search engines. Addresses come from the deployment's public URL
// settings; with none set there's no address to list, so the sitemap is empty.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = DOMAINS?.marketing ?? parseBaseUrl(process.env.NEXT_PUBLIC_APP_URL);
  if (!base) return [];
  const at = (path: string) => {
    if (path === "/press" || path.startsWith("/press/")) return new URL(pressHref(path.slice(7)), base).toString();
    return new URL(path, base).toString();
  };
  return [...PAGES.entries()].map(([path, info]) => ({
    url: at(path),
    ...(info.updated ? { lastModified: info.updated } : {}),
    changeFrequency: info.kind === "Home" || info.kind === "Blog" || info.kind === "Press" ? ("weekly" as const) : ("monthly" as const),
    priority: PRIORITY[info.kind] ?? 0.6,
  }));
}
