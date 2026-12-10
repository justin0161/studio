import { marketingHref, pressHref } from "@/lib/domains";

/** The Resources menu: every public section that helps people decide, learn or get something done. */
export const RESOURCES = [
  { label: "Free web address", text: "Your own yourname.caspa.website, free", href: () => marketingHref("/free-website-address") },
  { label: "Blog", text: "Tips for small business websites", href: () => marketingHref("/blog") },
  { label: "For your business", text: "Website ideas for your kind of business", href: () => marketingHref("/websites-for") },
  { label: "Compare", text: "Caspa Studio side by side with others", href: () => marketingHref("/compare") },
  { label: "Alternatives", text: "Moving from a builder that's closing", href: () => marketingHref("/alternatives") },
  { label: "Free tools", text: "Useful tools, no sign-up needed", href: () => marketingHref("/tools") },
  { label: "Free courses", text: "Learn to build and grow your site", href: () => marketingHref("/learn") },
  { label: "Press", text: "News from Caspa Studio", href: () => pressHref() },
] as const;
