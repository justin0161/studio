import type { NextConfig } from "next";
import { TEAM_ON, TEAM_PATHS } from "./src/lib/features";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

// Private areas: the dashboard, editor, admin, sign-in screens and APIs. They're
// marked "noindex" so search engines never list them, even if someone links to
// them. Published customer websites (/s/...) and the homepage stay indexable.
const PRIVATE_PATHS = [
  "/app", "/editor", "/admin", "/preview", "/guest", "/invite", "/api", "/auth", "/dev", "/r",
  "/login", "/signup", "/forgot-password", "/reset-password", "/gate",
];
const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }];

const nextConfig: NextConfig = {
  // The app is almost entirely per-user and dynamic, so we use classic
  // request-time rendering rather than Cache Components.
  cacheComponents: false,
  poweredByHeader: false,
  // Pages you've just visited are kept in the browser for 30 seconds, so going back to them is
  // instant. Saving anything refreshes what changed (server actions revalidate).
  experimental: { staleTimes: { dynamic: 30, static: 300 } },
  // The app's sidebar lives on the left, so keep the dev-only Next.js badge out of its way.
  devIndicators: { position: "bottom-right" },
  serverExternalPackages: ["undici"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Dex and Scout retired: their jobs moved to Ace, the marketing guy.
  async redirects() {
    return [
      { source: "/ai-team/dex", destination: "/ai-team/ace", permanent: true },
      { source: "/ai-team/scout", destination: "/ai-team/ace", permanent: true },
      // The manager was renamed Morgan.
      { source: "/ai-team/ghozio", destination: "/ai-team/morgan", permanent: true },
      // While the AI team is switched off (TEAM_ON), its pages lead back to the website builder.
      ...(TEAM_ON ? [] : [
        ...TEAM_PATHS.flatMap((p) => [p, `${p}/:path*`]).map((source) => ({ source, destination: "/app", permanent: false })),
        { source: "/ai-team", destination: "/", permanent: false },
        { source: "/ai-team/:slug*", destination: "/", permanent: false },
      ]),
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...PRIVATE_PATHS.flatMap((p) => [
        { source: p, headers: noindex },
        { source: `${p}/:path*`, headers: noindex },
      ]),
    ];
  },
};

export default nextConfig;
