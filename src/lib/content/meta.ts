import type { Metadata } from "next";
import { DOMAINS, pressHref, PRESS } from "@/lib/domains";
import type { Article } from "./types";

/** Search and sharing details for one long-form page. */
export function articleMetadata(a: Article, path: string, type: "article" | "website" = "article"): Metadata {
  const press = path.startsWith("/press/");
  const canonical = press ? pressHref(path.slice(7)) : path;
  const title = a.seoTitle ?? `${a.title} | Work Office App`;
  return {
    title: { absolute: title },
    description: a.description,
    metadataBase: press ? (PRESS ?? DOMAINS?.marketing) : DOMAINS?.marketing,
    alternates: { canonical },
    openGraph: {
      title: a.title, description: a.description, type, url: canonical, siteName: "Work Office App", locale: "en_GB",
      ...(type === "article" ? { publishedTime: a.published, modifiedTime: a.updated ?? a.published } : {}),
    },
    twitter: { card: "summary_large_image", title: a.title, description: a.description },
    robots: { index: true, follow: true },
  };
}

/** Search details for an index page. */
export function indexMetadata(title: string, description: string, path: string): Metadata {
  return {
    title: { absolute: title },
    description,
    metadataBase: DOMAINS?.marketing,
    alternates: { canonical: path },
    openGraph: { title, description, type: "website", url: path, siteName: "Work Office App", locale: "en_GB" },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: true, follow: true },
  };
}
