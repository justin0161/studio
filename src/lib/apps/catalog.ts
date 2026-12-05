// The app store catalogue. Apps are built into Caspa Studio and installed per
// website; the site_apps table records installs and each app's settings.
// Only apps that actually work are listed here.

export type AppCategory = "marketing" | "sales" | "operations" | "customers";

export type AppDef = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: AppCategory;
  /** Gradient used for the app's icon tile. */
  colors: [string, string];
  icon: "search" | "calendar" | "star" | "mail" | "users" | "workflow" | "qr";
  price: string;
  developer: string;
  features: { title: string; text: string }[];
  /** What the app changes on a live website, shown before installing. */
  permissions: string[];
  /** How it works with the other apps, shown on its listing. */
  connects?: { app: string; text: string }[];
};

export const CATEGORY_LABEL: Record<AppCategory, string> = {
  marketing: "Marketing & SEO",
  sales: "Sales",
  operations: "Automation",
  customers: "Customers",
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
    connects: [{ app: "reviews", text: "With Reviews installed, your star rating is included in your business details." }],
  },
  {
    id: "bookings",
    name: "Bookings",
    tagline: "Let customers book appointments online, 24/7, straight from your website.",
    description:
      "Bookings adds a \"Book now\" button to every page. Visitors choose a service, a day and a free time, and leave their details. Only times inside your opening hours that aren't already taken are offered, so you're never double-booked. Confirm, complete or cancel bookings from one simple list.",
    category: "sales",
    colors: ["#6366f1", "#0ea5e9"],
    icon: "calendar",
    price: "Free",
    developer: "Caspa Studio",
    features: [
      { title: "Your services", text: "List what people can book, how long each takes and the price." },
      { title: "Opening hours", text: "Set hours for each day, a minimum notice period and how far ahead people can book." },
      { title: "No double bookings", text: "Taken times disappear instantly, and two people can never grab the same slot." },
      { title: "Your time zone", text: "Times are always shown in your local time, including when the clocks change." },
      { title: "Confirm or auto-confirm", text: "Approve each booking yourself, or let them confirm instantly." },
      { title: "One list for everything", text: "Upcoming bookings by day, with the customer's details and notes." },
    ],
    permissions: ["Adds a \"Book now\" button and booking window to every page", "Stores bookings with the name, email and phone visitors enter"],
    connects: [
      { app: "contacts", text: "Everyone who books is added to Contacts automatically." },
      { app: "automations", text: "Auto-confirm bookings, mark people as customers or ping your team chat." },
    ],
  },
  {
    id: "reviews",
    name: "Reviews",
    tagline: "Collect star reviews on your website and show them off to new customers.",
    description:
      "Reviews adds a rating badge to your website that opens your published reviews and lets happy customers write a new one. You approve what goes live (or let great reviews publish themselves), reply publicly, and hide anything unfair. Your average rating also feeds into SEO Booster's business details for search engines.",
    category: "marketing",
    colors: ["#f59e0b", "#ef4444"],
    icon: "star",
    price: "Free",
    developer: "Caspa Studio",
    features: [
      { title: "Rating badge", text: "A small \"★ 4.9 · 23 reviews\" badge that opens your reviews on any page." },
      { title: "Write a review", text: "Customers leave a star rating and a few words, right on your website." },
      { title: "You approve", text: "Nothing goes live until you say so, or auto-publish 4 and 5 star reviews." },
      { title: "Public replies", text: "Thank people or answer concerns under their review." },
      { title: "Rating breakdown", text: "See your average and how many reviews you have at each star level." },
      { title: "Search engine ready", text: "With SEO Booster installed, your rating is included in your business details." },
    ],
    permissions: ["Adds a rating badge and reviews window to every page", "Shows only the reviews you publish"],
    connects: [
      { app: "seo", text: "Your average rating is added to your business details for search engines." },
      { app: "contacts", text: "Reviewers who leave an email are added to Contacts." },
      { app: "automations", text: "Publish great reviews automatically and flag unhappy customers." },
    ],
  },
  {
    id: "signups",
    name: "Email Signups",
    tagline: "Turn visitors into subscribers with a friendly popup or bar, and an optional reward.",
    description:
      "Email Signups shows a well-timed popup (or a slim bar) inviting visitors to join your list, with an optional reward such as a discount code revealed when they sign up. It never shows again to someone who closed it or joined. Download your list any time, or send each new subscriber to Mailchimp and friends through Automations.",
    category: "marketing",
    colors: ["#ec4899", "#8b5cf6"],
    icon: "mail",
    price: "Free",
    developer: "Caspa Studio",
    features: [
      { title: "Popup or bar", text: "A centred popup after a few seconds, or a slim bar at the top of the page." },
      { title: "Rewards", text: "Reveal a discount code or freebie the moment someone signs up." },
      { title: "Polite by design", text: "Shows once. Closed or joined, visitors aren't asked again." },
      { title: "Your list", text: "See every subscriber, where they signed up, and download a CSV." },
      { title: "No duplicates", text: "The same email can't join twice." },
      { title: "Works with your email tool", text: "Send new subscribers to Mailchimp, Klaviyo and others with Automations and Zapier." },
    ],
    permissions: ["Shows a signup popup or bar on your website", "Stores the email addresses (and names, if you ask) visitors enter"],
    connects: [
      { app: "contacts", text: "Every subscriber is added to Contacts." },
      { app: "automations", text: "Tag subscribers or send them to your email marketing tool." },
    ],
  },
  {
    id: "contacts",
    name: "Contacts",
    tagline: "Everyone who gets in touch, in one place. A simple CRM that fills itself.",
    description:
      "Contacts gathers everyone from your contact form, bookings, reviews and email signups into one tidy list, with no copying and pasting. Each person has a stage (New, Contacted, Customer, VIP), tags, private notes and a timeline of everything they've done. Installing it brings in everyone who has already been in touch.",
    category: "customers",
    colors: ["#14b8a6", "#3b82f6"],
    icon: "users",
    price: "Free",
    developer: "Caspa Studio",
    features: [
      { title: "Fills itself", text: "Enquiries, bookings, reviews and signups all land here automatically." },
      { title: "Brings in the past", text: "Everyone who's already been in touch is added when you install it." },
      { title: "Stages", text: "Move people from New to Contacted to Customer, and spot your VIPs." },
      { title: "Tags and notes", text: "Label people however you like and keep private notes." },
      { title: "Full timeline", text: "Every enquiry, booking, review and signup from each person." },
      { title: "Export", text: "Download your contacts as a CSV for any other tool." },
    ],
    permissions: ["Doesn't change your website", "Keeps a private list of the people who contact you through it"],
    connects: [
      { app: "bookings", text: "Bookings add and update contacts." },
      { app: "reviews", text: "Reviewers are added with their rating." },
      { app: "signups", text: "Subscribers are added as they join." },
      { app: "automations", text: "Tag people and move them between stages automatically." },
    ],
  },
  {
    id: "automations",
    name: "Automations",
    tagline: "Link your apps together: when something happens, do the next step for you.",
    description:
      "Automations connects everything. Pick what happens (a new enquiry, booking, review or subscriber), add a condition if you like, and choose what should happen next: confirm the booking, publish the review, tag the person, move them to a stage, or send the details to Slack, Discord, Zapier, Make, Google Chat or Teams. Start from a ready-made recipe in one click and watch every run in the activity log.",
    category: "operations",
    colors: ["#0f172a", "#7c3aed"],
    icon: "workflow",
    price: "Free",
    developer: "Caspa Studio",
    features: [
      { title: "When this, do that", text: "Simple rules anyone can set up, with no code." },
      { title: "Ready-made recipes", text: "Add proven workflows, like auto-publishing 5 star reviews, in one click." },
      { title: "Conditions", text: "Only act on low reviews, high reviews or a particular service." },
      { title: "Team alerts", text: "Post to Slack, Discord, Google Chat or Microsoft Teams instantly." },
      { title: "Thousands of tools", text: "Send data to Zapier, Make, Pipedream or n8n to reach Google Sheets, Mailchimp, HubSpot and more." },
      { title: "Activity log", text: "See every automation that ran, what it did and anything that went wrong." },
    ],
    permissions: ["Doesn't change your website", "Sends the details of enquiries, bookings, reviews or signups only to the addresses you add"],
    connects: [
      { app: "bookings", text: "Confirm bookings and alert your team." },
      { app: "reviews", text: "Publish great reviews and flag unhappy ones." },
      { app: "contacts", text: "Tag people and move them between stages." },
      { app: "signups", text: "Pass new subscribers to your email tool." },
    ],
  },
  {
    id: "qr",
    name: "QR Codes",
    tagline: "Design QR codes for your website, menus, Wi-Fi and more, ready to print.",
    description:
      "QR Codes makes good-looking codes that take people straight to your website or any page on it, or share your Wi-Fi, phone number, email or contact card. Pick colours, shapes and a logo, add a call to action like \"Scan to book\", and download a sharp PNG or SVG for print. Every design is test-scanned before you download it, so you know it works.",
    category: "marketing",
    colors: ["#111827", "#7202fd"],
    icon: "qr",
    price: "Free",
    developer: "Caspa Studio",
    features: [
      { title: "Any page in one tap", text: "Choose a page on your website and the link is filled in for you." },
      { title: "Wi-Fi, calls and contacts", text: "Codes that join your Wi-Fi, call or text you, send an email, or save your contact card." },
      { title: "Your colours and logo", text: "Colours, gradients, dot and corner shapes, and your logo in the middle." },
      { title: "Scan-tested", text: "Every design is read back like a phone camera would, with tips if something might not scan." },
      { title: "Print-ready downloads", text: "Sharp PNGs up to 2048 pixels, or an SVG that stays crisp at any size." },
      { title: "Saved for later", text: "Keep your codes with the website, then edit or download them again any time." },
    ],
    permissions: ["Doesn't change your website", "Keeps the QR codes you save for this website"],
  },
];

export const appById = (id: string) => APPS.find((a) => a.id === id);
