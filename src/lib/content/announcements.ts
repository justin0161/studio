import type { Article } from "./types";

/**
 * Press announcements. Only things that have genuinely shipped, dated to when they did.
 * No quotes from people who didn't say them, and no customer numbers.
 */
export const ANNOUNCEMENTS: Article[] = [
  {
    slug: "free-web-addresses-on-caspa-website",
    title: "Every Caspa Studio website now gets its own free address on caspa.website",
    description: "Caspa Studio websites now publish to their own free, secure address, such as yourbusiness.caspa.website, and owners choose the name with a live availability check.",
    published: "2026-12-09",
    summary: [
      "Websites built with Caspa Studio now publish to their own address, such as yourbusiness.caspa.website.",
      "Owners choose the name when they publish, with a live check that shows whether it's available and suggests alternatives.",
      "Every address is secured with HTTPS at no cost.",
    ],
    body: [
      { p: "**United Kingdom, 9 December 2026.** Caspa Studio, the platform that builds small business websites with AI and adds the tools to run the business, today introduced free web addresses on its own domain, caspa.website." },
      { h2: "What's new" },
      { list: [
        "**A proper address for every website.** Instead of a long link, each website gets a short address of its own, like **brightclean.caspa.website**.",
        "**Choose your name, see instantly if it's free.** When a website goes live, its owner picks the name. The address is checked as they type, and if it's taken, free alternatives are suggested.",
        "**Secure by default.** Every address is served over HTTPS with the padlock visitors expect.",
        "**Search-ready.** Each website has its own sitemap and search engine settings.",
      ] },
      { h2: "Why it matters" },
      { p: "A clear, memorable address is easier to share on business cards, vans, social profiles and Google Business Profiles. It also gives small businesses a professional presence from day one, on the free plan. Using your own domain is coming soon on paid plans." },
      { h2: "Availability" },
      { p: "Available now to all Caspa Studio users. Read more about [choosing a web address](/blog/choosing-a-web-address) and [what a subdomain is](/glossary/subdomain)." },
    ],
    related: ["/blog/how-to-make-a-website-for-your-small-business", "/blog/choosing-a-web-address", "/glossary/subdomain", "/press/agency-website-handover", "/press/built-in-business-apps"],
  },
  {
    slug: "agency-website-handover",
    title: "Caspa Studio launches secure website handover for agencies and freelancers",
    description: "Agencies and freelancers can now build a website on Caspa Studio and hand it over securely to their client's own account, with pages, photos and history included.",
    published: "2026-12-09",
    summary: [
      "Agencies and freelancers can transfer a finished website to their client's own Caspa Studio account.",
      "The client receives a secure, single-use link that only works for their email address.",
      "Pages, photos, enquiries, apps and version history move across. The agency can choose to keep a copy.",
    ],
    body: [
      { p: "**United Kingdom, 9 December 2026.** Caspa Studio today launched website handover, letting agencies and freelancers who build websites for clients transfer them cleanly to the client's own account." },
      { h2: "How it works" },
      { steps: [
        "The agency opens the website's Hand over tab and enters the client's email address.",
        "The client receives a secure link, valid for 14 days, that only works when they're signed in with that email.",
        "The client accepts, and the website moves into their own account: pages, photos, enquiries, app data and version history.",
        "The agency can choose to keep a copy for its portfolio. Otherwise its access ends.",
      ] },
      { h2: "Why it matters" },
      { p: "Small businesses should own their website. Handover removes shared logins and passwords sent by email, and gives clients full control when a project ends." },
      { p: "Read the guide: [how to hand over a website to a client](/blog/how-to-hand-over-a-website-to-a-client)." },
    ],
    related: ["/blog/how-to-hand-over-a-website-to-a-client", "/blog/building-client-websites-faster-with-ai", "/blog/website-brief-template-for-clients", "/press/free-web-addresses-on-caspa-website"],
  },
  {
    slug: "built-in-business-apps",
    title: "Caspa Studio adds built-in business apps: store, bookings, events, reviews and more",
    description: "Caspa Studio now includes built-in apps that turn a website into a business tool: online store, bookings, reviews, email sign-ups, contacts, automations and more.",
    published: "2026-12-06",
    summary: [
      "Websites built with Caspa Studio can now add apps for selling, booking, reviews, sign-ups, contacts and automations.",
      "Apps for events, careers, directories, property listings and software launches followed.",
      "The apps share data: a booking adds the customer to Contacts, and automations connect them.",
    ],
    body: [
      { p: "**United Kingdom, December 2026.** Caspa Studio has added a set of built-in apps so small businesses can run more of their business from the website they built with AI." },
      { h2: "The apps" },
      { table: { head: ["App", "What it does"], rows: [
        ["Bookings", "Customers book services online; only free times inside opening hours are offered."],
        ["Reviews", "Customers leave star reviews; the owner approves, replies and shows a rating badge."],
        ["Email Signups", "A popup or bar that collects subscribers, with an optional reward."],
        ["Contacts", "One list of everyone who enquires, books, reviews or signs up."],
        ["Automations", "\"When this happens, do that\" rules connecting the apps."],
        ["Online Store", "Products, basket, checkout, stock and delivery options. Card payments on websites aren't available yet."],
        ["Events", "Event pages with RSVPs and a guest list."],
        ["SEO Booster", "Titles, descriptions, structured data and a sitemap for every page."],
        ["QR Codes", "Codes for any page, with scan counts."],
        ["Careers, Directory, Property Listings, SaaS Kit", "Specialist pages for hiring, listings, estate agents and software launches."],
      ] } },
      { p: "Contacts, Email Signups and QR Codes are free on every plan. Other apps come with paid plans. See [pricing](/#pricing)." },
      { h2: "Learn more" },
      { p: "See guides to [online booking](/blog/online-booking-for-small-businesses), [getting more reviews](/blog/how-to-get-more-reviews) and [automating admin](/blog/automating-small-business-admin)." },
    ],
    related: ["/blog/online-booking-for-small-businesses", "/blog/automating-small-business-admin", "/blog/how-to-start-selling-online", "/press/free-web-addresses-on-caspa-website"],
  },
  {
    slug: "free-website-courses",
    title: "Caspa Studio launches free, chat-style website courses for small businesses",
    description: "Caspa Studio has launched free courses that teach small business owners to build, publish and grow a website, taught as short, friendly chats with real screens.",
    published: "2026-12-04",
    summary: [
      "Free courses teach small business owners to build and grow a website, step by step.",
      "Each lesson is a short chat with Caspa, the platform's guide, showing real screens.",
      "Free on every plan.",
    ],
    body: [
      { p: "**United Kingdom, December 2026.** Caspa Studio has launched Learn, a set of free courses that take small business owners from a blank page to a live website and beyond." },
      { h2: "What's included" },
      { list: [
        "Short lessons on building, publishing, getting found, taking bookings and winning reviews.",
        "Taught as a friendly chat: Caspa explains, shows real screens and the learner taps a reply to carry on.",
        "No code and no jargon.",
      ] },
      { p: "Start at [Learn](/learn). For written guides, see the [blog](/blog)." },
    ],
    related: ["/learn", "/blog/how-to-make-a-website-for-your-small-business", "/blog/what-pages-should-a-small-business-website-have", "/press/built-in-business-apps"],
  },
  {
    slug: "caspa-studio-in-eight-languages",
    title: "Caspa Studio is now available in eight languages",
    description: "Caspa Studio's app can now be used in English, Spanish, French, German, Portuguese, Arabic, Chinese and Japanese, with right-to-left support for Arabic.",
    published: "2026-12-04",
    summary: [
      "The Caspa Studio app can be used in English, Spanish, French, German, Brazilian Portuguese, Arabic, Chinese and Japanese.",
      "Arabic is shown right to left.",
      "Dates, times and numbers follow each language's conventions.",
    ],
    body: [
      { p: "**United Kingdom, December 2026.** Caspa Studio has added a language switcher that translates the app interface into eight languages." },
      { list: [
        "English, Spanish, French, German, Brazilian Portuguese, Arabic, Chinese and Japanese.",
        "Right-to-left layout for Arabic.",
        "Local formatting for dates, times and numbers.",
      ] },
      { p: "Websites people build keep their owner's own words; the switcher changes the app around them." },
    ],
    related: ["/press/free-website-courses", "/press/built-in-business-apps", "/about", "/blog/ai-website-builders-explained"],
  },
];
