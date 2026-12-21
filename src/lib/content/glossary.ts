import type { Article } from "./types";

const D = "2026-12-09";

/** Short, plain-English definitions. Each answers "what is it?" in the first line, then why it matters and what to do. */
type Term = { slug: string; term: string; short: string; body: Article["body"]; faq?: Article["faq"]; related: string[] };

const TERMS: Term[] = [
  {
    slug: "domain-name", term: "a domain name",
    short: "A domain name is your website's address, like yourbusiness.co.uk, that people type to find you.",
    body: [
      { p: "Behind the scenes, websites live on computers identified by numbers. A domain name is the easy-to-remember name that points to them. You rent a domain from a registrar, usually by the year." },
      { h2: "Parts of a domain" },
      { list: ["**yourbusiness**: the name you choose.", "**.co.uk** or **.com**: the ending, called a top-level domain.", "**www** or **shop**: optional prefixes, called [subdomains](/glossary/subdomain)."] },
      { h2: "Why it matters" },
      { p: "It's how customers find and remember you, and it appears on cards, vans and emails. Register it in your own name. See [how to choose a web address](/blog/choosing-a-web-address)." },
    ],
    related: ["/glossary/subdomain", "/glossary/dns", "/blog/choosing-a-web-address"],
  },
  {
    slug: "subdomain", term: "a subdomain",
    short: "A subdomain is an address that sits in front of a main domain, like shop.yourbusiness.co.uk or yourname.caspa.website.",
    body: [
      { p: "The main domain owner can create any number of subdomains. Businesses use them for separate sections (shop., help.) and website builders use them to give every customer a free address." },
      { h2: "Free subdomains from website builders" },
      { p: "On Work Office App every website gets a free address such as **yourbusiness.caspa.website**, secured with HTTPS. You choose the first part when you publish and see straight away if it's available." },
      { h2: "Are subdomains bad for SEO?" },
      { p: "No. Search engines can index and rank pages on subdomains. What matters is the quality of your pages." },
    ],
    related: ["/glossary/domain-name", "/blog/choosing-a-web-address", "/glossary/https-and-ssl"],
  },
  {
    slug: "dns", term: "DNS",
    short: "DNS (the Domain Name System) is the internet's address book: it turns a domain name into the location of the computer that hosts the website.",
    body: [
      { p: "When someone types your domain, their device asks DNS where to find it. DNS records, stored with whoever manages your domain, give the answer." },
      { h2: "Common DNS records" },
      { table: { head: ["Record", "What it does"], rows: [["A", "Points a name to a server's IP address."], ["CNAME", "Points a name to another name."], ["MX", "Says where email for the domain should go."], ["TXT", "Holds text, often used to prove you own the domain."]] } },
      { h2: "When you'll meet it" },
      { p: "Connecting your own domain to a website builder, setting up email or verifying your site with [Google Search Console](/glossary/google-search-console). Changes can take a while to spread around the internet." },
    ],
    related: ["/glossary/domain-name", "/glossary/web-hosting", "/glossary/google-search-console"],
  },
  {
    slug: "https-and-ssl", term: "HTTPS",
    short: "HTTPS is the secure version of the web's connection: it encrypts what travels between a visitor and your website and shows the padlock in the address bar.",
    body: [
      { p: "HTTPS uses a certificate (often still called an SSL certificate, though the technology is now TLS) to prove the website is genuine and keep data private." },
      { h2: "Why it matters" },
      { list: ["Browsers warn visitors about sites without it.", "It protects contact forms, logins and payments.", "Google uses HTTPS as a signal in page experience."] },
      { p: "Website builders, including Work Office App, include HTTPS automatically on every website at no extra cost." },
    ],
    related: ["/glossary/web-hosting", "/glossary/subdomain", "/blog/website-launch-checklist"],
  },
  {
    slug: "web-hosting", term: "web hosting",
    short: "Web hosting is the service that stores your website's files on a server and delivers them to visitors.",
    body: [
      { p: "Every website lives on a computer that's always on and connected to the internet. Hosting companies rent you space on those computers." },
      { h2: "Types of hosting" },
      { list: ["**Website builders**: hosting included, nothing to manage.", "**Shared hosting**: cheap space on a server shared with other sites; you install and update the software.", "**Managed hosting**: a host looks after a specific platform for you.", "**Cloud or dedicated servers**: for large or technical sites."] },
      { p: "For most small businesses, hosting included with a builder is the simplest option. See [how much a website costs](/blog/how-much-does-a-small-business-website-cost)." },
    ],
    related: ["/glossary/https-and-ssl", "/glossary/dns", "/blog/how-much-does-a-small-business-website-cost"],
  },
  {
    slug: "seo", term: "SEO",
    short: "SEO (search engine optimisation) means making your website easy for search engines to find, understand and show to the right people.",
    body: [
      { p: "Good SEO isn't about tricks. It's about helpful pages that clearly answer what people search for, on a website that search engines can read." },
      { h2: "The basics" },
      { list: ["A page for each main service or topic.", "Clear [titles](/glossary/title-tag) and [descriptions](/glossary/meta-description).", "Fast, mobile-friendly pages.", "Genuine reviews and links from other sites.", "A [sitemap](/glossary/sitemap) and [Search Console](/glossary/google-search-console)."] },
      { p: "Google's own [SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) is a good, free read. For local businesses, see [local SEO](/glossary/local-seo)." },
    ],
    related: ["/glossary/local-seo", "/blog/how-to-get-your-business-on-google", "/blog/keyword-research-for-small-businesses"],
  },
  {
    slug: "local-seo", term: "local SEO",
    short: "Local SEO is helping your business appear when people nearby search for what you do, in Google Maps and local results.",
    body: [
      { p: "Searches like \"plumber near me\" or \"cafe in Bath\" show a map with businesses. Local SEO is about earning a place there and in the results below." },
      { h2: "What helps" },
      { list: ["A complete [Google Business Profile](/glossary/google-business-profile).", "The same name, address and phone number everywhere.", "Reviews.", "A website that says where you work.", "Local links and mentions."] },
      { p: "Full guide: [local SEO for small businesses](/blog/local-seo-for-small-businesses)." },
    ],
    related: ["/glossary/google-business-profile", "/blog/local-seo-for-small-businesses", "/glossary/seo"],
  },
  {
    slug: "google-business-profile", term: "a Google Business Profile",
    short: "A Google Business Profile is a free listing that shows your business on Google Maps and in local search, with your hours, phone, photos and reviews.",
    body: [
      { p: "It used to be called Google My Business. You create and manage it at [google.com/business](https://www.google.com/business/), and Google verifies that you're the owner." },
      { h2: "Why it matters" },
      { p: "For local businesses it's often the first thing customers see, before your website. Keep it complete, accurate and active." },
      { p: "Step-by-step: [Google Business Profile guide](/blog/google-business-profile-guide)." },
    ],
    related: ["/blog/google-business-profile-guide", "/glossary/local-seo", "/blog/how-to-get-more-reviews"],
  },
  {
    slug: "title-tag", term: "a title tag",
    short: "A title tag is the name of a web page, shown as the clickable headline in search results and in the browser tab.",
    body: [
      { p: "It lives in the page's code, separate from the visible heading. Google usually uses it as the blue headline in results, though it can rewrite it." },
      { h2: "Good title tags" },
      { list: ["Unique for every page.", "Main words first.", "About 50 to 60 characters as a guide.", "Include your business name, usually at the end."] },
      { p: "See [how to write titles and descriptions](/blog/how-to-write-page-titles-and-meta-descriptions) and test with the [Google search preview tool](/tools/google-search-preview)." },
    ],
    related: ["/glossary/meta-description", "/tools/google-search-preview", "/blog/how-to-write-page-titles-and-meta-descriptions"],
  },
  {
    slug: "meta-description", term: "a meta description",
    short: "A meta description is a short summary of a web page that search engines may show under the title in results.",
    body: [
      { p: "It doesn't directly affect rankings, but a clear, specific description can persuade more people to click." },
      { list: ["Unique for every page.", "Around 140 to 160 characters.", "Specific: what, where, and a reason to click.", "Matches what's really on the page."] },
      { p: "Preview yours with our [Google search preview tool](/tools/google-search-preview)." },
    ],
    related: ["/glossary/title-tag", "/tools/google-search-preview", "/blog/how-to-write-page-titles-and-meta-descriptions"],
  },
  {
    slug: "structured-data", term: "structured data",
    short: "Structured data is extra code on a page that labels facts, like your business name, address, opening hours or product prices, so search engines understand them precisely.",
    body: [
      { p: "Most structured data uses the [Schema.org](https://schema.org/LocalBusiness) vocabulary and the JSON-LD format. It's invisible to visitors." },
      { h2: "What it can do" },
      { p: "Help search engines and AI tools understand your page, and make some pages eligible for richer results. It must match what's visible on the page." },
      { p: "Create yours with the [local business schema generator](/tools/local-business-schema-generator), and read [structured data explained](/blog/structured-data-for-small-businesses)." },
    ],
    related: ["/tools/local-business-schema-generator", "/blog/structured-data-for-small-businesses", "/glossary/seo"],
  },
  {
    slug: "sitemap", term: "a sitemap",
    short: "A sitemap is a file that lists the pages on your website, so search engines can find them all.",
    body: [
      { p: "It's usually at yoursite/sitemap.xml. Search engines can find pages by following links, but a sitemap makes sure nothing is missed and shows when pages last changed." },
      { p: "Submit it in [Google Search Console](/glossary/google-search-console). Google explains more in its [sitemaps overview](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview). Work Office App websites have a sitemap that updates automatically." },
    ],
    related: ["/glossary/google-search-console", "/blog/google-search-console-for-beginners", "/glossary/seo"],
  },
  {
    slug: "google-search-console", term: "Google Search Console",
    short: "Google Search Console is a free tool from Google that shows how your website appears in Google Search and flags problems.",
    body: [
      { p: "It shows the searches that bring people to your site, which pages are indexed, and issues with speed or mobile usability." },
      { p: "Set it up in 15 minutes with our [beginner's guide](/blog/google-search-console-for-beginners)." },
    ],
    related: ["/blog/google-search-console-for-beginners", "/glossary/sitemap", "/glossary/seo"],
  },
  {
    slug: "alt-text", term: "alt text",
    short: "Alt text is a short written description of an image, read aloud by screen readers and used by search engines to understand the picture.",
    body: [
      { p: "It's also shown if an image fails to load. Describe what matters in the image, briefly." },
      { table: { head: ["Weak", "Better"], rows: [["image1.jpg", "Newly laid porcelain patio with raised oak planters"], ["cake", "Three-tier white wedding cake decorated with fresh peonies"]] } },
      { p: "Purely decorative images can have empty alt text so screen readers skip them. See [accessibility basics](/blog/website-accessibility-basics)." },
    ],
    related: ["/blog/website-accessibility-basics", "/blog/website-photos-guide", "/glossary/seo"],
  },
  {
    slug: "core-web-vitals", term: "Core Web Vitals",
    short: "Core Web Vitals are Google's three measures of how a page feels to use: how fast it loads, how quickly it responds and how stable it is.",
    body: [
      { table: { head: ["Measure", "Good"], rows: [["Largest Contentful Paint (loading)", "2.5 seconds or less"], ["Interaction to Next Paint (responsiveness)", "200 milliseconds or less"], ["Cumulative Layout Shift (stability)", "0.1 or less"]] } },
      { p: "Check yours with [PageSpeed Insights](https://pagespeed.web.dev/). Read [how to make your website faster](/blog/how-to-make-your-website-faster)." },
    ],
    related: ["/blog/how-to-make-your-website-faster", "/glossary/responsive-design", "/blog/mobile-friendly-website-guide"],
  },
  {
    slug: "responsive-design", term: "responsive design",
    short: "Responsive design means a website automatically adapts its layout to fit any screen: phone, tablet or computer.",
    body: [
      { p: "Instead of separate mobile and desktop sites, one site rearranges itself. Columns stack, text resizes and menus fold away on small screens." },
      { p: "It matters because many visitors use phones, and Google mainly looks at the mobile version of pages. Check yours with the [mobile-friendly guide](/blog/mobile-friendly-website-guide)." },
    ],
    related: ["/blog/mobile-friendly-website-guide", "/glossary/core-web-vitals", "/blog/website-accessibility-basics"],
  },
  {
    slug: "backlink", term: "a backlink",
    short: "A backlink is a link from another website to yours. Search engines use links to discover pages and as a sign of trust.",
    body: [
      { p: "Links from relevant, trustworthy sites (trade bodies, local organisations, suppliers, press) help most. Buying links is against Google's spam policies." },
      { p: "See [getting links the honest way](/blog/backlinks-for-small-businesses)." },
    ],
    related: ["/blog/backlinks-for-small-businesses", "/glossary/seo", "/glossary/local-seo"],
  },
  {
    slug: "call-to-action", term: "a call to action",
    short: "A call to action (CTA) is a button or link that tells visitors what to do next, such as \"Book now\" or \"Get a free quote\".",
    body: [
      { p: "Good calls to action start with a verb, say what happens, and appear where visitors are ready to act." },
      { p: "See [how to write a call to action](/blog/how-to-write-a-call-to-action)." },
    ],
    related: ["/blog/how-to-write-a-call-to-action", "/glossary/conversion-rate", "/glossary/landing-page"],
  },
  {
    slug: "conversion-rate", term: "a conversion rate",
    short: "A conversion rate is the share of visitors who do what you want, such as enquire, book or buy, out of all visitors.",
    body: [
      { p: "If 500 people visit and 10 send an enquiry, the conversion rate is 2%. Improving it means more customers from the same visitors." },
      { p: "Clear headlines, strong [calls to action](/glossary/call-to-action), reviews and short forms usually help. See [how to get more enquiries](/blog/how-to-get-more-enquiries-from-your-website)." },
    ],
    related: ["/blog/how-to-get-more-enquiries-from-your-website", "/glossary/call-to-action", "/glossary/landing-page"],
  },
  {
    slug: "landing-page", term: "a landing page",
    short: "A landing page is a page built for one purpose, often the page people arrive on from an advert, email or search, with one clear action.",
    body: [
      { p: "Unlike a homepage, which serves everyone, a landing page focuses on one offer or service and removes distractions." },
      { p: "Service pages often work as landing pages for search. See [writing service pages](/blog/how-to-write-service-pages)." },
    ],
    related: ["/blog/how-to-write-service-pages", "/glossary/call-to-action", "/glossary/conversion-rate"],
  },
  {
    slug: "crm", term: "a CRM",
    short: "A CRM (customer relationship management) system is one organised place for your customers' details, conversations and history.",
    body: [
      { p: "Even a simple CRM helps you reply faster, follow up quotes and remember who your customers are." },
      { p: "Work Office App's free Contacts app gathers everyone who enquires, books, reviews or signs up on your website into one list. See [following up enquiries](/blog/how-to-follow-up-enquiries)." },
    ],
    related: ["/blog/how-to-follow-up-enquiries", "/blog/automating-small-business-admin", "/blog/building-an-email-list"],
  },
  {
    slug: "qr-code", term: "a QR code",
    short: "A QR code is a square barcode that phone cameras scan to open a link, join Wi-Fi, save a contact and more.",
    body: [
      { p: "QR codes connect printed things (menus, flyers, vans, packaging) to your website. Most modern phone cameras scan them without an app." },
      { p: "Make one free with our [QR code generator](/tools/qr-code-generator) and get ideas from [15 ways to use QR codes](/blog/using-qr-codes-for-your-business)." },
    ],
    related: ["/tools/qr-code-generator", "/blog/using-qr-codes-for-your-business", "/glossary/call-to-action"],
  },
  {
    slug: "cookie-banner", term: "a cookie banner",
    short: "A cookie banner is the message that asks visitors whether they accept cookies that aren't strictly necessary, such as advertising trackers.",
    body: [
      { p: "In the UK, PECR generally requires consent before setting non-essential cookies. A fair banner makes rejecting as easy as accepting." },
      { p: "Read [cookies and your website](/blog/cookies-and-your-website)." },
    ],
    related: ["/blog/cookies-and-your-website", "/blog/privacy-notice-for-small-business-websites", "/glossary/https-and-ssl"],
  },
  {
    slug: "ai-overviews", term: "AI Overviews",
    short: "AI Overviews are AI-written summaries that Google shows at the top of some search results, with links to the websites they draw on.",
    body: [
      { p: "Google says the same SEO best practices apply and there are no special requirements to appear. Clear, helpful pages with direct answers have the best chance of being used and linked." },
      { p: "Read [how to get found in AI search](/blog/how-to-get-found-in-ai-search) and Google's page on [AI features and your website](https://developers.google.com/search/docs/appearance/ai-features)." },
    ],
    related: ["/blog/how-to-get-found-in-ai-search", "/glossary/structured-data", "/glossary/seo"],
  },
  {
    slug: "favicon", term: "a favicon",
    short: "A favicon is the small icon shown in browser tabs, bookmarks and sometimes next to your site in search results.",
    body: [
      { p: "It's usually a simple version of your logo. A clear favicon makes your site easy to spot among open tabs and helps it look established." },
      { p: "Google can show favicons beside results. Keep it simple and recognisable at a tiny size." },
    ],
    related: ["/glossary/title-tag", "/blog/website-launch-checklist", "/glossary/responsive-design"],
  },
];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const GLOSSARY: Article[] = TERMS.map((t) => ({
  slug: t.slug,
  title: `What is ${t.term}?`,
  seoTitle: `What is ${t.term}? Plain-English definition | Work Office App`,
  description: t.short.length > 158 ? t.short.slice(0, t.short.lastIndexOf(" ", 155)) + "…" : t.short,
  published: D,
  summary: [t.short],
  body: t.body,
  faq: t.faq,
  related: t.related,
})).sort((a, b) => a.slug.localeCompare(b.slug));

export const glossaryTermName = (a: Article) => cap(a.title.replace(/^What is (an? )?/, "").replace(/\?$/, ""));
