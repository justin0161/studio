import { pageHref } from "@/components/marketing/ArticleView";
import { PAGES } from "@/lib/content/registry";

// A plain-text map of the public pages for AI assistants (the llms.txt convention).
export const dynamic = "force-static";

const GROUPS: [string, string[]][] = [
  ["Main pages", ["Home", "AI team", "About", "Enterprise", "Courses", "Press", "Blog", "Industries", "Glossary", "Compare", "Alternatives", "Free tools"]],
  ["Your AI team: one page for each AI employee", ["AI employee"]],
  ["Guides", ["Guides", "Guide"]],
  ["Websites for your kind of business", ["For your business"]],
  ["Free tools", ["Free tool"]],
  ["Glossary", ["Glossary"]],
  ["Comparisons and switching", ["Compare", "Alternatives"]],
  ["News", ["News"]],
];

export function GET() {
  const used = new Set<string>();
  const lines = [
    "# Work Office App",
    "",
    "> Work Office App helps small businesses build a website with AI, then run the business from it with an AI team: Morgan the AI manager, plus AI employees for enquiries, reviews, social media, SEO, competitor research, missed calls, ads, email marketing and workflows. It also handles bookings, events, enquiries, customers, reviews, email sign-ups and automation, all in one place. There is a free plan with no card needed. Paid plans and connecting your own domain are coming soon; free websites get an address on caspa.website.",
    "",
  ];
  for (const [heading, kinds] of GROUPS) {
    const entries = [...PAGES.entries()].filter(([p, i]) => kinds.includes(i.kind) && !used.has(p) && (heading !== "Main pages" || !p.slice(1).includes("/")));
    if (!entries.length) continue;
    lines.push(`## ${heading}`, "");
    for (const [p, i] of entries) {
      used.add(p);
      lines.push(`- [${i.title}](${pageHref(p)}): ${i.description}`);
    }
    lines.push("");
  }
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
