import type { MetadataRoute } from "next";

// Crawlers stay out of the private areas (visiting /app would otherwise start a guest
// session). Those pages also send a "noindex" header (see next.config.ts), and the
// sign-in pages are left crawlable so search engines can see that header and drop them.
// Published websites (/s/...) and the homepage are open to search engines.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/app", "/editor", "/admin", "/preview", "/guest", "/invite", "/api", "/dev"] } };
}
