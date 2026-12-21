/**
 * Guides for people whose website builder is closing. Facts about the other services are kept to
 * what their shutdown notices said (as widely reported), with the date we last checked them.
 */
export type SwitchGuide = {
  slug: string;
  /** The article's address in the press section. */
  pressSlug: string;
  /** When the article was first published (YYYY-MM-DD). */
  published: string;
  service: string;
  /** Short, factual summary of what's happening. */
  status: string;
  /** The key date, in words. */
  date: string;
  closed: boolean;
  title: string;
  description: string;
  h1: string;
  intro: string;
  facts: { label: string; text: string }[];
  steps: { title: string; text: string; cta?: { label: string; path: string } }[];
  faq: { q: string; a: string }[];
};

export const CHECKED = "9 December 2026";

const SHARED_FAQ = [
  { q: "Is Work Office App free?", a: "Yes. Everyone can start on the free plan today, with no card needed. It includes one website at a time on a free, secure caspa.website address. Paid plans, with your own domain and more websites, are coming soon." },
  { q: "Do I need to know how to code?", a: "No. You describe your business in a sentence and Work Office App builds the site. You change things by clicking on them or asking in plain English." },
  { q: "Can I use my own domain?", a: "Connecting your own domain is coming soon on paid plans. Until then your website goes live on a free, secure caspa.website address, so keep your domain registered and ready to point at Work Office App." },
  { q: "Can I take bookings and enquiries?", a: "Yes. Work Office App has bookings, events, reviews, enquiry forms and email sign-ups built in, all managed from one dashboard." },
];

export const SWITCH_GUIDES: SwitchGuide[] = [
  {
    slug: "universe",
    pressSlug: "universe-website-builder-shutting-down",
    published: "2026-12-09",
    service: "Universe",
    status: "Universe, the website builder app for iPhone, iPad and the web, is shutting down. Its notice says sites stay online until 31 December 2026.",
    date: "31 December 2026",
    closed: false,
    title: "Universe website builder alternative: move your site before 31 December",
    description: "Universe is shutting down and sites go offline after 31 December 2026. Save your content, then rebuild your website on Work Office App in minutes, free to start, with bookings, reviews and enquiry forms built in.",
    h1: "Universe is closing. Move your website to Work Office App before 31 December.",
    intro: "If your website is on Universe, you have until 31 December 2026 before it goes offline. The good news: while your Universe site is still live, Work Office App can read it and rebuild it for you as a fresh, modern website. It takes a few minutes and it's free to start.",
    facts: [
      { label: "When", text: "Universe says sites stay online until 31 December 2026. Plan on them going offline after that date." },
      { label: "Subscriptions", text: "Universe says it will cancel active subscriptions automatically before the end of the year. You can also cancel sooner through Apple or your Universe account." },
      { label: "Your content", text: "Universe has export tools for downloading your images and videos, exporting mailing lists and order history, and transferring your domain." },
      { label: "New sites", text: "Universe has said it will stop new sites, new subscriptions and new domain registrations, while existing sites stay editable until 31 December." },
    ],
    steps: [
      { title: "Save your content from Universe", text: "Use Universe's export tools to download your photos and videos, your mailing list and your order history. Keep them somewhere safe, even after you've moved." },
      { title: "Rebuild your site from its Universe address", text: "Create a free Work Office App account and choose Redesign my site. Paste your Universe web address while it's still online. Morgan reads your business details and words, and builds a fresh website from them.", cta: { label: "Redesign my Universe site", path: "/app/create?mode=url" } },
      { title: "Check it and make it yours", text: "Click on anything to change it, or ask in plain English. Add your own photos in your website's Files, and add the apps you used on Universe, such as bookings, events or an email sign-up form." },
      { title: "Go live and keep your domain safe", text: "Publish in one click to a free, secure yourbusiness.caspa.website address. If you have your own domain, use Universe's domain transfer to move it to a registrar before 31 December so you keep it. Connecting your own domain to Work Office App is coming soon." },
    ],
    faq: [
      { q: "When does Universe shut down?", a: "Universe's shutdown notice says sites stay online until 31 December 2026. After that, you should assume your site will no longer be available, so move before then." },
      { q: "Can Work Office App copy my Universe site?", a: "Work Office App can read your live Universe site and rebuild it as a new website with your business details and words. It's a fresh design rather than a pixel-perfect copy, and you can change anything afterwards. This only works while your Universe site is still online." },
      { q: "What happens to my Universe domain?", a: "Universe offers a domain transfer in its export tools. Move your domain to a registrar before 31 December so you don't lose it. Connecting your own domain to Work Office App is coming soon; until then your new site is live on a free caspa.website address." },
      { q: "What about my mailing list and orders?", a: "Export them from Universe before it closes and keep the files. Work Office App's email sign-up form collects new sign-ups in your dashboard from the day you go live." },
      ...SHARED_FAQ,
    ],
  },
  {
    slug: "mozilla-solo",
    pressSlug: "mozilla-solo-shut-down-what-to-do-next",
    published: "2026-12-09",
    service: "Mozilla Solo",
    status: "Mozilla closed Solo, its AI website builder, and deleted Solo websites and data on 30 November 2026.",
    date: "30 November 2026",
    closed: true,
    title: "Mozilla Solo alternative: rebuild your website after Solo closed",
    description: "Mozilla Solo shut down on 30 November 2026 and Solo websites were deleted. Rebuild your site on Work Office App from one sentence, free to start. A step-by-step guide for former Solo users.",
    h1: "Mozilla Solo has closed. Get your website back online with Work Office App.",
    intro: "Mozilla shut down Solo on 30 November 2026, and Solo websites were deleted. If your business was on Solo, you can be back online today. Like Solo, Work Office App builds a complete website from a short description of your business, and then you can change anything by clicking on it.",
    facts: [
      { label: "What happened", text: "Mozilla announced the closure of Solo on 1 October 2026 and gave users 60 days to save their websites." },
      { label: "Deleted", text: "Solo websites and data were deleted on 30 November 2026 and can't be recovered from Solo." },
      { label: "Domains", text: "Domains bought through Solo were to be moved to Name.com. If you followed Mozilla's steps, your domain should be in a Name.com account." },
      { label: "Your export", text: "If you downloaded your site before the deadline, keep the files. They hold your words and links to your photos, which you can reuse." },
    ],
    steps: [
      { title: "Gather what you have", text: "Find your Solo export if you saved one, any photos of your business, and your logo. If your site is gone and you have nothing saved, that's fine: one sentence about your business is enough to start." },
      { title: "Describe your business", text: "Create a free Work Office App account and tell it what you do, for example \"a dog groomer in Leeds with online booking\". It writes the words, picks photos and builds every page.", cta: { label: "Build my new website", path: "/app/create" } },
      { title: "Bring back your words and photos", text: "Paste in text from your Solo export, upload your own photos to your website's Files, and add the apps you need, such as an enquiry form, bookings or events. If you kept a screenshot of your Solo site, you can also start From a screenshot to match its colours and feel." },
      { title: "Go live, and keep your domain ready", text: "Publish in one click to a free, secure yourbusiness.caspa.website address and share it with your customers. Keep the domain you moved to Name.com: connecting your own domain to Work Office App is coming soon." },
    ],
    faq: [
      { q: "When did Mozilla Solo shut down?", a: "Mozilla deleted Solo websites and data on 30 November 2026, after announcing the closure on 1 October 2026." },
      { q: "Can I get my Solo website back?", a: "Not from Solo, because the sites and data were deleted. If you saved an export, you can reuse its words and photos. If not, Work Office App can build a complete new website from a one-sentence description of your business." },
      { q: "Is Work Office App an AI website builder like Solo?", a: "Yes. You describe your business and Work Office App builds the whole site: pages, words and photos. You can then edit anything by clicking on it or asking in plain English." },
      { q: "I moved my domain to Name.com. Can I use it?", a: "Keep it. Connecting your own domain to Work Office App is coming soon, and when it arrives Work Office App will show you the settings to enter at Name.com. Until then your website is live on a free caspa.website address." },
      ...SHARED_FAQ,
    ],
  },
];

export function switchGuide(slug: string): SwitchGuide | undefined {
  return SWITCH_GUIDES.find((g) => g.slug === slug);
}

export function guideByPressSlug(slug: string): SwitchGuide | undefined {
  return SWITCH_GUIDES.find((g) => g.pressSlug === slug);
}
