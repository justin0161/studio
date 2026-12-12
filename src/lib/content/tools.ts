import type { Article } from "./types";
import { BUSINESS_TOOL_PAGES, type BusinessTool } from "./business-tools";

const D = "2026-12-09";

/** Free tools: each page has the working tool at the top and a short guide underneath. */
export type ToolKind = "serp" | "contrast" | "schema" | "plain" | "utm" | BusinessTool;
export const TOOL_PAGES: (Article & { tool: ToolKind; name: string; blurb: string; ctaTitle?: string; ctaText?: string })[] = [
  ...BUSINESS_TOOL_PAGES,
  {
    slug: "google-search-preview", tool: "serp", name: "Google search preview",
    blurb: "See how your page title and description might look in Google, and whether they'll be cut off.",
    title: "Free Google search preview tool",
    seoTitle: "Google search preview tool: test titles and descriptions | Caspa Studio",
    description: "Free tool to preview how your page title and meta description might appear in Google search results on mobile and desktop, with length checks. No sign-up.",
    published: D,
    summary: ["Type a title, description and address to see a preview of your search result.", "Length bars warn you when text is likely to be cut off.", "Google may still rewrite titles and descriptions; clear, accurate ones are rewritten less."],
    body: [
      { h2: "How to use the preview" },
      { steps: ["Paste the page's address.", "Write a title: the main words first, your business name at the end.", "Write a description that says what the page offers and why to click.", "Adjust until both fit and read naturally."] },
      { h2: "What makes a good result" },
      { list: ["A unique title and description for every page.", "Specific details: area, price, what's included.", "No keyword stuffing.", "Text that matches what's actually on the page."] },
      { p: "Full guide: [how to write page titles and meta descriptions](/blog/how-to-write-page-titles-and-meta-descriptions). Google's own guidance: [title links](https://developers.google.com/search/docs/appearance/title-link) and [snippets](https://developers.google.com/search/docs/appearance/snippet)." },
      { tip: "Lengths here are a guide, measured roughly in characters. Google truncates by pixel width, so very wide letters run out sooner." },
    ],
    related: ["/blog/how-to-write-page-titles-and-meta-descriptions", "/blog/how-to-get-your-business-on-google", "/blog/local-seo-for-small-businesses", "/glossary/title-tag", "/glossary/meta-description", "/tools/plain-english-checker"],
  },
  {
    slug: "colour-contrast-checker", tool: "contrast", name: "Colour contrast checker",
    blurb: "Check your text and background colours are readable and meet WCAG accessibility levels.",
    title: "Free colour contrast checker",
    seoTitle: "Colour contrast checker (WCAG AA and AAA) | Caspa Studio",
    description: "Free colour contrast checker: test text and background colours against WCAG AA and AAA accessibility levels, with a live preview and suggestions. No sign-up.",
    published: D,
    summary: ["Pick a text colour and a background colour to see their contrast ratio.", "WCAG AA asks for at least 4.5:1 for normal text and 3:1 for large text.", "Higher contrast is easier for everyone to read, especially outdoors on phones."],
    body: [
      { h2: "What the results mean" },
      { table: { head: ["Level", "Normal text", "Large text"], rows: [["AA (the usual target)", "4.5:1", "3:1"], ["AAA (enhanced)", "7:1", "4.5:1"]] } },
      { p: "Large text means about 24px regular or 18.5px bold and above. These levels come from the [WCAG contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)." },
      { h2: "Tips" },
      { list: ["Pale grey text on white is the most common problem.", "Check buttons as well as body text.", "Text over photos needs a dark overlay or a solid background behind it."] },
      { p: "More in [website accessibility basics](/blog/website-accessibility-basics)." },
    ],
    related: ["/blog/website-accessibility-basics", "/blog/what-pages-should-a-small-business-website-have", "/tools/google-search-preview", "/blog/mobile-friendly-website-guide", "/glossary/responsive-design", "/tools/plain-english-checker"],
  },
  {
    slug: "local-business-schema-generator", tool: "schema", name: "Local business schema generator",
    blurb: "Create structured data (JSON-LD) for your business's name, address, hours and contact details.",
    title: "Free local business schema generator",
    seoTitle: "Local business schema generator (JSON-LD) | Caspa Studio",
    description: "Free LocalBusiness schema markup generator: fill in your business details and copy ready-made JSON-LD structured data for your website. No sign-up.",
    published: D,
    summary: ["Fill in your business details to create LocalBusiness structured data.", "Copy the code into your homepage, then test it with Google's Rich Results Test.", "Only include details that are also visible on your website."],
    body: [
      { h2: "How to use it" },
      { steps: ["Choose the type that best describes your business.", "Fill in your details exactly as they appear on your website and Google Business Profile.", "Copy the code and paste it into your homepage (many builders have a box for custom code).", "Test it with Google's [Rich Results Test](https://search.google.com/test/rich-results)."] },
      { h2: "Why bother?" },
      { p: "Structured data helps search engines and AI tools understand your business precisely. It doesn't guarantee special results or rankings. Read [structured data explained](/blog/structured-data-for-small-businesses) and Google's [local business guidance](https://developers.google.com/search/docs/appearance/structured-data/local-business)." },
    ],
    related: ["/blog/structured-data-for-small-businesses", "/glossary/structured-data", "/blog/local-seo-for-small-businesses", "/blog/how-to-get-found-in-ai-search"],
  },
  {
    slug: "plain-english-checker", tool: "plain", name: "Plain English checker",
    blurb: "Paste your website text to spot long sentences and complicated words, and see the reading time.",
    title: "Free plain English checker for website text",
    seoTitle: "Plain English checker: make your website text easier to read | Caspa Studio",
    description: "Free plain English checker: paste your website text to find long sentences, jargon and passive phrases, with word count and reading time. Runs in your browser.",
    published: D,
    summary: ["Paste text to highlight long sentences and words with simpler alternatives.", "Aim for most sentences under 20 words.", "Your text stays in your browser. Nothing is sent or saved."],
    body: [
      { h2: "Why plain English wins" },
      { p: "Visitors skim, often on phones. Short sentences and everyday words help them understand quickly, and clear writing is easier for search engines and AI tools to quote. GOV.UK's [writing guidance](https://www.gov.uk/guidance/content-design/writing-for-gov-uk) is an excellent model." },
      { h2: "Quick rules" },
      { list: ["One idea per sentence.", "Use \"you\" and \"we\".", "Choose common words: \"help\" not \"facilitate\", \"buy\" not \"purchase\".", "Put the most important information first.", "Use headings and lists."] },
      { p: "Then try it on your homepage: [how to write your homepage](/blog/how-to-write-your-homepage)." },
    ],
    related: ["/blog/how-to-write-your-homepage", "/blog/how-to-write-service-pages", "/blog/how-to-write-blog-posts-that-get-found", "/tools/google-search-preview"],
  },
  {
    slug: "utm-link-builder", tool: "utm", name: "Campaign link builder (UTM)",
    blurb: "Add tracking tags to links in emails, posts and QR codes so you can see which ones bring visitors.",
    title: "Free campaign link builder (UTM)",
    seoTitle: "UTM link builder: track your marketing links | Caspa Studio",
    description: "Free UTM campaign link builder: add source, medium and campaign tags to links from emails, social posts, ads and QR codes so your analytics shows what works.",
    published: D,
    summary: ["UTM tags are extra bits added to a link that tell analytics tools where a visitor came from.", "Fill in source, medium and campaign; copy the finished link.", "Use the same words consistently so reports group properly."],
    body: [
      { h2: "What the fields mean" },
      { table: { head: ["Tag", "Means", "Examples"], rows: [["utm_source", "Where the link is", "newsletter, instagram, flyer"], ["utm_medium", "The type of channel", "email, social, print, qr"], ["utm_campaign", "The promotion or reason", "spring-sale, open-day"], ["utm_content", "Optional: which link or version", "header-button, photo-post"]] } },
      { h2: "Tips" },
      { list: ["Use lower case and hyphens, and keep names consistent.", "Don't tag links between pages of your own website.", "Put tagged links in a [QR code](/tools/qr-code-generator) to measure print."] },
      { p: "Google's analytics tools read these tags. See Google's [campaign URL builder documentation](https://ga-dev-tools.google/campaign-url-builder/) for more." },
    ],
    related: ["/tools/qr-code-generator", "/blog/using-qr-codes-for-your-business", "/blog/building-an-email-list", "/blog/how-to-promote-an-event-online"],
  },
];
