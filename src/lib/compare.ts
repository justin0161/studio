/**
 * Side-by-side comparisons with other ways to build a website. Rules for this file:
 * - Every claim about another product must be true, general enough to stay true, and checkable.
 *   No prices or plan details for other products, because they change often.
 * - Say plainly where the other product is the better choice, and what Caspa Studio can't do yet.
 */
export type Comparison = {
  slug: string;
  competitor: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  /** One row per topic: what Caspa Studio does, and what the other product does. */
  rows: { topic: string; caspa: string; them: string }[];
  themBetter: string[];
  caspaBetter: string[];
  chooseThem: string;
  chooseCaspa: string;
  faq: { q: string; a: string }[];
  published: string;
  checked: string;
};

export const COMPARISONS: Comparison[] = [
  {
    slug: "caspa-studio-vs-wordpress",
    competitor: "WordPress",
    title: "Caspa Studio vs WordPress: which is right for your small business website?",
    description: "An honest side-by-side of Caspa Studio and WordPress for small business websites: setup, hosting, updates, design, apps, blogging and cost, including where WordPress is the better choice.",
    h1: "Caspa Studio vs WordPress",
    intro: "WordPress is the best-known way to build a website, and for good reason. Caspa Studio takes a different approach: you describe your business and it builds the whole site for you. Here's an honest comparison to help you choose.",
    rows: [
      { topic: "Getting started", caspa: "Describe your business in a sentence. Caspa Studio builds the pages, writes the words and picks the photos.", them: "Set up WordPress, choose a theme, then add each page and write the words yourself." },
      { topic: "Hosting", caspa: "Included. Your site lives on a free, secure address like yourbusiness.caspa.website.", them: "With WordPress.org you arrange hosting yourself. WordPress.com is a hosted service with a free tier and paid plans." },
      { topic: "Your own domain", caspa: "Coming soon on paid plans.", them: "Yes, through your host or a paid WordPress.com plan. The free WordPress.com tier uses a wordpress.com address." },
      { topic: "Updates and security", caspa: "Looked after for you. Nothing to install or update.", them: "On self-hosted WordPress you keep WordPress, your theme and your plugins up to date, or pay someone to." },
      { topic: "Editing", caspa: "Click any text or photo to change it, or ask the AI in plain English.", them: "The block editor gives you fine control over every page. It takes a little longer to learn." },
      { topic: "Extra features", caspa: "Built-in apps: online store, bookings, events, reviews, email sign-ups, contacts, QR codes and more. Some need a paid plan.", them: "A huge directory of plugins and themes for almost anything you can think of." },
      { topic: "Selling online", caspa: "Shop with basket, checkout, stock and delivery options. Card payments aren't taken on the website yet.", them: "Full e-commerce is possible with plugins such as WooCommerce, including card payments." },
      { topic: "Blogging", caspa: "No dedicated blog tool yet. You can add pages and sections.", them: "WordPress started as a blogging tool and is excellent at it." },
      { topic: "Custom code", caspa: "Not available. Everything is done through the editor.", them: "Full control on self-hosted WordPress, including your own code." },
      { topic: "Moving your site later", caspa: "Download a backup copy any time. The site runs on Caspa Studio.", them: "Self-hosted WordPress is open source, so you can move it between hosts." },
      { topic: "Cost to start", caspa: "Free plan, no card needed. Paid plans are coming soon.", them: "The software is free. Hosting, a domain, and premium themes or plugins can cost extra." },
    ],
    themBetter: [
      "You want a large blog or a lot of articles",
      "You need a specific plugin, a custom feature or your own code",
      "You need card payments on your website today",
      "You want to choose your own hosting and move it whenever you like",
    ],
    caspaBetter: [
      "You want a finished website today without learning a new tool",
      "You don't want to look after hosting, updates or plugins",
      "You want bookings, a shop, reviews and enquiries in one dashboard",
      "You'd rather describe what you want than build it page by page",
    ],
    chooseThem: "Choose WordPress if you want full control, a big blog, a particular plugin, or card payments on your own site today, and you're happy to spend time setting it up and keeping it updated.",
    chooseCaspa: "Choose Caspa Studio if you run a small business and want a good-looking website quickly, with bookings, a shop and enquiries built in, and nothing technical to look after.",
    faq: [
      { q: "Is Caspa Studio easier than WordPress?", a: "For most small businesses, yes. You describe your business and Caspa Studio builds the site, then you change things by clicking on them. WordPress gives you more control, but you build each page yourself and, if you host it yourself, keep it updated." },
      { q: "Can I move my WordPress site to Caspa Studio?", a: "Yes. Paste your current website's address into Caspa Studio and it builds a fresh site using your business details as a starting point. You can then edit anything." },
      { q: "Is WordPress free?", a: "The WordPress software is free and open source. To run it yourself you need hosting and usually a domain name, and premium themes or plugins cost extra. WordPress.com also has a free tier with a wordpress.com address and paid plans." },
      { q: "Is Caspa Studio free?", a: "Yes. Everyone can start on the free plan today, with no card needed. It includes one website at a time on a free, secure caspa.website address. Paid plans, with your own domain and more websites, are coming soon." },
      { q: "Can I take card payments with Caspa Studio?", a: "Not on the website yet. The Online Store lets customers order and choose from the payment options you switch on, such as a payment link you send, bank transfer or paying on collection." },
    ],
    published: "2026-12-09",
    checked: "9 December 2026",
  },
];

export function comparison(slug: string): Comparison | undefined {
  return COMPARISONS.find((c) => c.slug === slug);
}
