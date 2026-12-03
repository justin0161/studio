// The app store catalogue. Apps are built into Caspa Studio and installed per
// website; the site_apps table records installs and each app's settings.
// Only apps that actually work are listed here.

export type AppCategory = "marketing" | "sales" | "operations";

export type AppDef = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: AppCategory;
  /** Gradient used for the app's icon tile. */
  colors: [string, string];
  icon: "search";
  price: string;
  developer: string;
  features: { title: string; text: string }[];
  /** What the app changes on a live website, shown before installing. */
  permissions: string[];
};

export const CATEGORY_LABEL: Record<AppCategory, string> = {
  marketing: "Marketing & SEO",
  sales: "Sales",
  operations: "Operations",
};

export const APPS: AppDef[] = [
  {
    id: "seo",
    name: "SEO Booster",
    tagline: "Get found on Google. Sets up search for your whole website in one click.",
    description:
      "SEO Booster reads your website and writes a search-friendly title and description for every page, tells Google exactly what your business is and where it is, describes every image, builds a sitemap and checks everything against the things search engines look for. Fine-tune any of it, with a live preview of how each page appears in Google.",
    category: "marketing",
    colors: ["#22c55e", "#0ea5e9"],
    icon: "search",
    price: "Free",
    developer: "Caspa Studio",
    features: [
      { title: "One-click optimisation", text: "Titles, descriptions, business details and image descriptions written from your own content." },
      { title: "Google preview", text: "See exactly how each page will look in search results while you edit." },
      { title: "Local business data", text: "Structured data so Google can show your phone, address, opening hours and FAQs." },
      { title: "SEO health score", text: "Checks every page and tells you what to fix, in plain English." },
      { title: "Sitemap & indexing", text: "An always-up-to-date sitemap, and control over which pages appear in search." },
      { title: "Search Console ready", text: "Verify your site with Google and Bing by pasting one code." },
    ],
    permissions: [
      "Adds titles, descriptions and sharing details to your published pages",
      "Adds business details for search engines (structured data)",
      "Publishes a sitemap for the website",
    ],
  },
];

export const appById = (id: string) => APPS.find((a) => a.id === id);
