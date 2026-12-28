// The app store catalogue. Apps are built into Maxxe and installed per
// website; the site_apps table records installs and each app's settings.
// Only apps that actually work are listed here.

export type AppCategory = "build" | "marketing" | "sales" | "operations" | "customers";

export type AppDef = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: AppCategory;
  /** Gradient used for the app's icon tile. */
  colors: [string, string];
  icon: "search" | "calendar" | "star" | "mail" | "users" | "workflow" | "qr" | "cart" | "directory" | "home" | "rocket" | "ticket" | "briefcase" | "pen" | "chat" | "megaphone" | "receipt";
  price: string;
  developer: string;
  features: { title: string; text: string }[];
  /** What the app changes on a live website, shown before installing. */
  permissions: string[];
  /** How it works with the other apps, shown on its listing. */
  connects?: { app: string; text: string }[];
  /** For apps that turn a website into a kind of site: what to ask for when starting a new one. */
  starter?: { label: string; prompt: string };
  /** Honest limits, shown on the listing so nobody is surprised. */
  notes?: string[];
};

export const CATEGORY_LABEL: Record<AppCategory, string> = {
  build: "Website types",
  marketing: "Marketing & SEO",
  sales: "Sales",
  operations: "Automation",
  customers: "Customers",
};

/**
 * Which plans can install each app: 0 every plan, 1 Starter and up, 2 Business and up.
 * For now every app is on every plan, Free included. The parked Online Store can't be installed.
 * Must match private.app_min_level() in the database, which enforces it.
 */
const APP_LEVEL: Record<string, number> = { store: 99 };
export const appLevel = (appId: string) => APP_LEVEL[appId] ?? 0;
/** The cheapest plan that includes an app. */
export const appPlanName = (appId: string) => ["Free", "Starter", "Business"][appLevel(appId)] ?? "Business";
/** Short label for the app's price: which plan it comes with. */
export const appPrice = (appId: string) => ["Free", "From Starter", "From Business"][appLevel(appId)] ?? "Not available";
export const appIncluded = (plan: { app_level?: number | null }, appId: string) => (plan.app_level ?? 0) >= appLevel(appId);

const LISTED: AppDef[] = [
  {
    id: "seo",
    name: "SEO Booster",
    tagline: "Get found on Google. Sets up search for your whole website in one click.",
    description:
      "SEO Booster reads your website and writes a search-friendly title and description for every page, tells Google exactly what your business is and where it is, describes every image, builds a sitemap and checks everything against the things search engines look for. Fine-tune any of it, with a live preview of how each page appears in Google.",
    category: "marketing",
    colors: ["#34d399", "#059669"],
    icon: "search",
    price: "Free",
    developer: "Maxxe",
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
    colors: ["#60a5fa", "#2563eb"],
    icon: "calendar",
    price: "Free",
    developer: "Maxxe",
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
    colors: ["#fbbf24", "#d97706"],
    icon: "star",
    price: "Free",
    developer: "Maxxe",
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
    colors: ["#a78bfa", "#7c3aed"],
    icon: "mail",
    price: "Free",
    developer: "Maxxe",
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
    colors: ["#2dd4bf", "#0f766e"],
    icon: "users",
    price: "Free",
    developer: "Maxxe",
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
    id: "qr",
    name: "QR Codes",
    tagline: "Design QR codes for your website, menus, Wi-Fi and more, ready to print.",
    description:
      "QR Codes makes good-looking codes that take people straight to your website or any page on it, or share your Wi-Fi, phone number, email or contact card. Pick colours, shapes and a logo, add a call to action like \"Scan to book\", and download a sharp PNG or SVG for print. Every design is test-scanned before you download it, so you know it works.",
    category: "marketing",
    colors: ["#52525b", "#18181b"],
    icon: "qr",
    price: "Free",
    developer: "Maxxe",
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
  {
    id: "directory",
    name: "Directory",
    tagline: "Build a searchable directory of businesses, places or people, and let them ask to be listed.",
    description:
      "Directory turns your website into a guide people come back to. Add listings with a logo, description, contact details, opening hours and tags, sort them into your own categories and pick a few to feature. Visitors search, filter by category and open a page for each listing with buttons to call, email, visit the website or get directions. Switch on submissions and businesses can ask to be listed; nothing appears until you approve it.",
    category: "build",
    colors: ["#38bdf8", "#0369a1"],
    icon: "directory",
    price: "Free",
    developer: "Maxxe",
    features: [
      { title: "Search and filter", text: "Instant search across names, descriptions and tags, plus category filters." },
      { title: "A page for every listing", text: "Photos, about, hours, and one-tap call, email, website and directions buttons." },
      { title: "Your categories", text: "Organise listings your way, from Food & drink to Trades." },
      { title: "Featured listings", text: "Highlight sponsors or favourites at the top." },
      { title: "Submissions you approve", text: "Let businesses ask to be listed. Nothing goes live until you say so." },
      { title: "Found on Google", text: "Each listing has its own address, included in your sitemap." },
    ],
    permissions: ["Adds a Directory page, and a page for each listing, to your website", "Stores the details businesses send when they ask to be listed"],
    connects: [
      { app: "contacts", text: "Businesses that ask to be listed are added to Contacts." },
      { app: "automations", text: "Get a Slack or email alert when a new listing needs approving." },
      { app: "seo", text: "Listing pages are added to your sitemap." },
    ],
    starter: { label: "Create a new directory website", prompt: "A local directory of " },
  },
  {
    id: "properties",
    name: "Property Listings",
    tagline: "A real estate website: homes for sale and to let, with search, galleries and viewing requests.",
    description:
      "Property Listings gives your website everything an estate or letting agent needs. Add properties with photo galleries, floor plans, price labels like Guide price or Offers over, bedrooms, bathrooms, floor area, tenure, EPC rating and key features. Visitors switch between buying and renting, filter by price, bedrooms and type, and open a full page for each home with a gallery, the key facts, a mortgage estimate and a form to request a viewing. Requests land in your Enquiries.",
    category: "build",
    colors: ["#fb923c", "#c2410c"],
    icon: "home",
    price: "Free",
    developer: "Maxxe",
    features: [
      { title: "Sale and rent", text: "Prices per month or week for lets, Guide price and Offers over for sales." },
      { title: "Search that works", text: "Filter by price, bedrooms, type and area. Sort by newest or price." },
      { title: "Gallery and floor plans", text: "Big photo galleries with full-screen viewing, plus floor plans and video tours." },
      { title: "Status labels", text: "Under offer, Sold STC, Let agreed: shown on every photo so buyers know at a glance." },
      { title: "Viewing requests", text: "A request form on every property, landing in Enquiries with the property attached." },
      { title: "Mortgage estimate", text: "A simple repayment calculator buyers can adjust, clearly marked as an estimate." },
    ],
    permissions: ["Adds a Properties page, and a page for each property, to your website", "Stores viewing requests in your Enquiries"],
    connects: [
      { app: "contacts", text: "Everyone who asks for a viewing is added to Contacts." },
      { app: "automations", text: "Alert your team the moment a viewing is requested." },
      { app: "qr", text: "Put a QR code on window cards that opens the property." },
    ],
    starter: { label: "Create a new real estate website", prompt: "An estate agent in " },
  },
  {
    id: "events",
    name: "Events",
    tagline: "List classes, workshops and open days. Visitors RSVP and you always know who's coming.",
    description:
      "Events adds an events page to your website with upcoming events first and past ones underneath. Each event has its own page with the date in your time zone, the venue with directions, a price note, and an RSVP form. Set a number of places and the form closes when you're full, even if lots of people reply at once. Online events can have a joining link that's only shown to people after they RSVP. Visitors can add events to their calendar in one tap.",
    category: "build",
    colors: ["#f87171", "#b91c1c"],
    icon: "ticket",
    price: "Free",
    developer: "Maxxe",
    features: [
      { title: "Upcoming and past", text: "Events sort themselves by date, in your time zone." },
      { title: "RSVPs with limits", text: "Set the number of places, including guests. It never overbooks." },
      { title: "Private joining links", text: "For online events, the link is only shown after someone RSVPs." },
      { title: "Add to calendar", text: "One tap adds the event to Google, Apple or Outlook calendars." },
      { title: "Guest list", text: "See who's coming, download the list, or cancel an RSVP to free the place." },
      { title: "Works with Contacts", text: "Everyone who RSVPs is added to Contacts." },
    ],
    permissions: ["Adds an Events page, and a page for each event, to your website", "Stores the names and emails of people who RSVP"],
    notes: ["Events takes RSVPs, not payments. If an event costs money, say how to pay in the price note."],
    connects: [
      { app: "contacts", text: "Everyone who RSVPs is added to Contacts." },
      { app: "automations", text: "Post new RSVPs to Slack or your team chat." },
    ],
  },
  {
    id: "blog",
    name: "Blog",
    tagline: "Write posts for your website as easily as writing an email. Each one gets its own page Google can find.",
    description:
      "Blog adds a blog to your website. Write in a simple editor that works like a word processor: type, add headings, lists, quotes, links and photos, and see exactly how it will look. Save drafts as you go and publish when you're ready. Every post gets its own page with a cover photo, reading time, a contents list and related posts, plus a title and description for Google, sharing cards for social media and an RSS feed. Visitors can browse by category and search your posts.",
    category: "marketing",
    colors: ["#fb923c", "#ea580c"],
    icon: "pen",
    price: "Free",
    developer: "Maxxe",
    features: [
      { title: "As easy as email", text: "Type and format with simple buttons. No code, no layouts to fight with." },
      { title: "Drafts are saved for you", text: "Your writing saves itself while you work. Publish when you're ready." },
      { title: "Photos anywhere", text: "Add a cover photo and drop pictures into the post itself." },
      { title: "Made for Google", text: "Each post has its own address, title, description and article details search engines understand." },
      { title: "Easy to read", text: "Reading time, a contents list for longer posts and related posts at the end." },
      { title: "Categories and search", text: "Visitors browse by topic and search everything you've written." },
    ],
    permissions: ["Adds a Blog page, and a page for each post, to your website", "Adds the Blog to your website's menu (you can turn this off)", "Adds an RSS feed at /rss.xml"],
    connects: [
      { app: "seo", text: "Posts appear in your sitemap with your other pages, so Google finds them." },
    ],
  },
  {
    id: "jobs",
    name: "Careers",
    tagline: "A careers page with job listings and an application form. Hire straight from your website.",
    description:
      "Careers adds a jobs page to your website. Post roles with the team, location, on-site, hybrid or remote, contract type, pay, closing date, requirements and benefits. Candidates filter the open roles, read each job's own page and apply with a short form and a link to their CV or LinkedIn. Applications arrive in your Enquiries and in the app, grouped by job. Jobs close automatically after their closing date.",
    category: "build",
    colors: ["#a8a29e", "#57534e"],
    icon: "briefcase",
    price: "Free",
    developer: "Maxxe",
    features: [
      { title: "Every detail candidates want", text: "Pay, location, workplace, contract and closing date up front." },
      { title: "A page per job", text: "Requirements and benefits as clear lists, and a shareable link." },
      { title: "Easy applications", text: "Name, email, phone, a CV or LinkedIn link and a note." },
      { title: "Closes on time", text: "Jobs stop taking applications after their closing date." },
      { title: "Applications by job", text: "See who applied for what, and reply by email in one click." },
      { title: "Why work here", text: "Add a few reasons to join you, shown above the roles." },
    ],
    permissions: ["Adds a Careers page, and a page for each job, to your website", "Stores applications in your Enquiries"],
    notes: ["Candidates share a link to their CV (for example Google Drive, Dropbox or LinkedIn). File uploads aren't supported yet."],
    connects: [
      { app: "contacts", text: "Applicants are added to Contacts." },
      { app: "automations", text: "Send new applications to Slack or your hiring tool." },
    ],
  },
  {
    id: "whatsapp",
    name: "WhatsApp Chat",
    tagline: "A WhatsApp button on every page, so customers can message you in one tap.",
    description:
      "WhatsApp Chat adds a friendly button to the corner of your website. Visitors tap it and a WhatsApp chat with you opens on their phone or computer, with a first message already typed in for them. Messages come straight to your WhatsApp, like any other chat, so there's nothing new to check and nothing to connect.",
    category: "customers",
    colors: ["#4ade80", "#16a34a"],
    icon: "chat",
    price: "Free",
    developer: "Maxxe",
    features: [
      { title: "One tap to chat", text: "Opens WhatsApp on phones and WhatsApp Web on computers." },
      { title: "A first message ready", text: "Write the opening line so customers don't have to think what to say." },
      { title: "Your words on the button", text: "\"Chat on WhatsApp\", \"Ask us anything\" or whatever suits you." },
      { title: "Left or right", text: "Put it in the corner that suits your website." },
    ],
    permissions: ["Adds a WhatsApp button to every page of your website", "Shows your WhatsApp number to visitors who tap it"],
    notes: ["You need WhatsApp (or WhatsApp Business) on the number you add. Messages go to your WhatsApp, not to Maxxe."],
  },
  {
    id: "announcement",
    name: "Announcement Bar",
    tagline: "A bar across the top of your website for news, offers and changes to your hours.",
    description:
      "Announcement Bar puts one short message across the top of every page: a sale, a new service, holiday opening hours or anything you want every visitor to see. Add a button that goes to a page, choose the colour, and set a last day so it disappears on its own when the offer ends.",
    category: "marketing",
    colors: ["#fbbf24", "#ea580c"],
    icon: "megaphone",
    price: "Free",
    developer: "Maxxe",
    features: [
      { title: "Seen on every page", text: "One line at the very top, on phones and computers." },
      { title: "A button if you want one", text: "Send people to your booking page, a menu or any link." },
      { title: "Ends on its own", text: "Pick a last day and the bar takes itself down." },
      { title: "Your colours", text: "Your website's main colour, dark or a soft tint." },
    ],
    permissions: ["Adds a bar to the top of every page of your website"],
  },
  {
    id: "quotes",
    name: "Quotes",
    tagline: "Send a smart quote by WhatsApp, text or email. Customers accept it in one tap.",
    description:
      "Quotes turns a price into a booked job. Add what the work involves, send the customer a link by WhatsApp, text or email, and they get a tidy page with your name, the price and a button to accept. When they accept they see how to pay the deposit, you get told, and you confirm the job with a date. Every quote shows where it's up to: sent, opened, accepted, deposit paid or confirmed.",
    category: "sales",
    colors: ["#2dd4bf", "#0d9488"],
    icon: "receipt",
    price: "Free",
    developer: "Maxxe",
    features: [
      { title: "Send it your way", text: "WhatsApp, a text, email or just copy the link. The message is written for you." },
      { title: "Accept in one tap", text: "Customers see a clean page made for phones and accept with their name." },
      { title: "Take a deposit", text: "Your own payment link or bank details, shown the moment they accept." },
      { title: "Know where you stand", text: "See when a quote is opened, accepted and paid, then confirm the job." },
    ],
    permissions: ["Gives each quote a private link your customer can open", "Nothing is added to your website's pages"],
    notes: ["Deposits are paid through your own payment link or by bank transfer, and you mark them as paid. Taking card payments inside Maxxe is coming soon."],
  },
  {
    id: "popups",
    name: "Popups",
    tagline: "Friendly popups that turn visitors into leads: offers, call-backs, quotes and sign-ups.",
    description:
      "Popups puts a well-timed, friendly popup on your website that asks visitors for their details. Pick what it's for (a welcome offer, a call-back, a free quote or your email list) and it's written for you. Choose when it shows: after a few seconds, part-way down the page, or as someone is about to leave. Everything people send lands in Enquiries, like your contact form, and it never nags: one popup per visit, and once someone closes it they aren't asked again for a while.",
    category: "marketing",
    colors: ["#f9a8d4", "#db2777"],
    icon: "megaphone",
    price: "Free",
    developer: "Maxxe",
    features: [
      { title: "Ready-made in one tap", text: "Offer, call me back, free quote or join the list, already written for your business." },
      { title: "Perfect timing", text: "After a few seconds, part-way down the page, or as someone is about to leave." },
      { title: "Leads straight to you", text: "Every answer lands in Enquiries and can be emailed to you." },
      { title: "Never pushy", text: "One popup per visit. Closed it? They won't see it again for days." },
      { title: "Looks like your website", text: "Your colours, a centred popup or a small one in the corner, made for phones." },
      { title: "Rewards", text: "Show a discount code the moment someone sends their details." },
    ],
    permissions: ["Shows a popup on your website", "Stores the details visitors enter, in Enquiries"],
    connects: [
      { app: "contacts", text: "Everyone who answers a popup is added to Contacts." },
    ],
  },
];

/**
 * Apps that are built but parked: not offered, listed or mentioned anywhere, and switched off on
 * live websites (see STORE_ENABLED). Kept here so they can come back later. Automations is parked
 * while its builder (Workflows) is off with the AI team; SaaS Kit while Maxxe is for local businesses.
 */
export const STORE_ENABLED = false;
export const SAAS_ENABLED = false;
export const PARKED_APPS: AppDef[] = [
  {
    id: "automations",
    name: "Automations",
    tagline: "Link your apps together: when something happens, do the next step for you.",
    description:
      "Automations connects everything. Pick what happens (a new enquiry, booking, review or subscriber), add a condition if you like, and choose what should happen next: confirm the booking, publish the review, tag the person, move them to a stage, or send the details to Slack, Discord, Zapier, Make, Google Chat or Teams. Start from a ready-made recipe in one click and watch every run in the activity log.",
    category: "operations",
    colors: ["#818cf8", "#4338ca"],
    icon: "workflow",
    price: "Free",
    developer: "Maxxe",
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
    id: "saas",
    name: "SaaS Kit",
    tagline: "Launch your software: pricing plans, an early-access waitlist, a public roadmap and a changelog.",
    description:
      "SaaS Kit gives a software product's website the pages every launch needs. A pricing page with up to four plans and a monthly or yearly switch, each button going to your sign-up or payment link, or to the waitlist. A waitlist that gives everyone a place in the queue and a link to share; each friend who joins moves them up. A public roadmap where customers vote and suggest ideas, and a changelog with a page for every update.",
    category: "build",
    colors: ["#e879f9", "#a21caf"],
    icon: "rocket",
    price: "Free",
    developer: "Maxxe",
    features: [
      { title: "Pricing page", text: "Up to four plans, monthly and yearly prices, a highlighted plan and feature lists." },
      { title: "Waitlist with referrals", text: "Everyone gets a place and a share link. Friends who join move them up the list." },
      { title: "Public roadmap", text: "Ideas, Planned, In progress and Shipped columns, with voting." },
      { title: "Customer ideas", text: "Visitors suggest features. You decide what goes on the roadmap." },
      { title: "Changelog", text: "Post updates tagged New, Improved or Fixed, each with its own page." },
      { title: "Your links", text: "Plan buttons go to your app's sign-up, a Stripe or Paddle payment link, or the waitlist." },
    ],
    permissions: ["Adds Pricing, Roadmap, Changelog and Early access pages to your website", "Stores waitlist emails and ideas visitors send"],
    notes: ["SaaS Kit builds the website for your software. It doesn't build or host the software itself, and payments are taken wherever your plan buttons link to."],
    connects: [
      { app: "contacts", text: "Waitlist signups are added to Contacts." },
      { app: "automations", text: "Send every waitlist signup to your email tool through Zapier or Make." },
      { app: "seo", text: "Changelog posts are added to your sitemap." },
    ],
    starter: { label: "Create a new SaaS website", prompt: "A software company that makes " },
  },
  {
    id: "store",
    name: "Online Store",
    tagline: "Sell online. A shop, a basket and a checkout on your website, with stock that looks after itself.",
    description:
      "Online Store adds a shop to your website. Add products with photos, prices, sale prices, options like sizes, and how many you have. Visitors browse by category, search, add to their basket and check out with their details and your delivery options. Every price is worked out again on our servers and stock is taken the moment someone orders, so you never sell something you don't have. Orders arrive in one list where you mark them paid, sent or cancelled (cancelling puts the stock back).",
    category: "build",
    colors: ["#f472b6", "#db2777"],
    icon: "cart",
    price: "Free",
    developer: "Maxxe",
    features: [
      { title: "Products that sell", text: "Photo galleries, sale prices, options like size or colour, categories and featured products." },
      { title: "Basket and checkout", text: "A smooth basket that remembers what's in it, and a checkout with your delivery options." },
      { title: "Stock you can trust", text: "Stock goes down as people order and never below zero, even when two people buy at once." },
      { title: "Delivery your way", text: "Collection, local delivery or postage, each with its own price, plus free delivery over an amount you choose." },
      { title: "Orders in one place", text: "New, paid, sent or cancelled. Cancelling an order puts the stock back automatically." },
      { title: "Customers remembered", text: "With Contacts, every buyer is added. With Automations, ping Slack or Zapier on every order." },
    ],
    permissions: ["Adds a Shop page and basket to your website", "Stores orders with the name, email, phone and address customers enter"],
    notes: ["Card payments aren't taken on the website yet. Customers choose how they'll pay from the options you switch on: we'll send a payment link, bank transfer, or pay on collection."],
    connects: [
      { app: "contacts", text: "Everyone who orders is added to Contacts." },
      { app: "automations", text: "Send every new order to Slack, Discord, Zapier or Google Sheets." },
      { app: "qr", text: "Print a QR code that opens your shop." },
    ],
    starter: { label: "Create a new online store", prompt: "An online shop selling " },
  },
];

/** The apps on offer, each only mentioning apps that are on offer too. */
export const APPS: AppDef[] = LISTED.map((a) => ({ ...a, connects: a.connects?.filter((c) => LISTED.some((x) => x.id === c.app)) }));
export const appById = (id: string) => APPS.find((a) => a.id === id);
