// Maxxe's help guide. Every answer describes something that exists in the app today,
// and every link points at a real page. The same text grounds the AI helper when a
// Claude API key is configured, so the two never disagree.
import { BRAIN_ON, LEARN_ON, POINTS_ON, teamOff } from "@/lib/features";

export type HelpLink = { label: string; href: string };
export type Article = { id: string; title: string; words: string; answer: string; links: HelpLink[] };

const ALL_ARTICLES: Article[] = [
  {
    id: "create", title: "Make a new website",
    words: "create new website build make start ai generate describe prompt business wizard first site",
    answer: "Press **New website** and pick how to start: describe your business in a sentence or two, paste the address of a website you'd like redesigned, or upload a screenshot for inspiration. Maxxe builds a full website in about a minute, and you can change anything afterwards.",
    links: [{ label: "Make a website", href: "/app/website/new" }],
  },
  {
    id: "blog", title: "Add a blog and write posts",
    words: "blog blogs post posts article articles write writing news journal publish rss feed seo google menu",
    answer: "Open **Blog** in the menu and press **Start my blog**. A Blog page is added to your website and its menu, and your first post opens. Give it a title, write it like an email (the buttons add headings, lists, links and photos), add a cover photo, then press **Publish**. Every post gets its own page with a title and description for Google, and it's added to your sitemap and RSS feed. You can rename the Blog page or take it off the menu under the blog's **Settings**.",
    links: [{ label: "Open Blog", href: "/app/blog" }],
  },
  {
    id: "templates", title: "Start from a template",
    words: "template templates design theme pick choose browse gallery industry style start from",
    answer: "Open **Templates** to browse ready-made designs by type of business. Preview one, then use it to start a website you can edit freely.",
    links: [{ label: "Browse templates", href: "/app/templates" }],
  },
  {
    id: "edit", title: "Edit text, photos and sections",
    words: "edit change text words heading photo image picture section block move delete duplicate add section editor click",
    answer: "Open a website in the editor and click any section on the page. You can change its words, photos and buttons, move it up or down, copy it or delete it. Hover between sections and press **Add** to drop in a new block.",
    links: [{ label: "Your websites", href: "/app/sites" }],
  },
  {
    id: "ai-edit", title: "Ask the AI to change your website",
    words: "ai change ask plain english instruction rewrite redesign colour color make it chat prompt demo mode claude",
    answer: "In the editor, type what you'd like in the **What would you like to change?** box, for example \"make the headings bigger\" or \"add a gallery page\". You'll see a preview before anything is applied. Without a Claude API key, demo mode handles common requests like colours, style, sections, pages and headlines.",
    links: [{ label: "Your websites", href: "/app/sites" }],
  },
  {
    id: "pages", title: "Add, rename or remove pages",
    words: "page pages add new page rename delete menu navigation nav order slug about contact",
    answer: "In the editor, open the pages menu and choose **Add or manage pages**. Give the page a name and it joins your menu. Each page has its own name in the menu, address and description for Google, and you can reorder or delete pages there too.",
    links: [{ label: "Your websites", href: "/app/sites" }],
  },
  {
    id: "style", title: "Change colours, fonts and animation",
    words: "colour color colours font fonts typography corners radius brand logo theme animation motion style look",
    answer: "In the editor's site settings you'll find **Brand**, **Colours**, **Fonts & corners**, **Animation** and **Menu & footer**. Changes show on the page straight away. Animation plays on your live site and in Preview, while the editor stays still so it's easy to work in.",
    links: [{ label: "Your websites", href: "/app/sites" }],
  },
  {
    id: "undo", title: "Undo, save and restore old versions",
    words: "undo redo mistake save saved autosave version history restore backup go back revert lost",
    answer: "Use **Undo** (Ctrl+Z) and **Redo** (Ctrl+Shift+Z) in the editor. Your draft autosaves, and a version is kept every time you press Ctrl+S, publish, apply AI changes or restore. Open **Version history** in the editor, or the website's page on your **Server**, to restore any of them or download a copy.",
    links: [{ label: "Server", href: "/app/hosting" }],
  },
  {
    id: "publish", title: "Put your website online",
    words: "publish live online launch go live put online share address url link visitors offline unpublish",
    answer: "Press **Publish** in the editor, or open **Server**, choose the website and put it online. It goes live straight away on a free, secure address like yourbusiness.caspa.website that you can share anywhere. You can take it offline later and your work is kept.",
    links: [{ label: "Server", href: "/app/hosting" }],
  },
  {
    id: "domain", title: "Use your own domain",
    words: "domain custom domain own address www dns records registrar godaddy namecheap 123-reg cloudflare connect point",
    answer: "Open **Domains** (custom domains need a paid plan). Type your domain, then log in where you bought it, open its DNS settings and copy in the records Maxxe shows you. Maxxe checks the records for you. If it says the final step isn't switched on yet, the platform hasn't finished setting up custom domains, so your domain can't go live yet even when DNS is correct.",
    links: [{ label: "Domains", href: "/app/domains" }],
  },
  {
    id: "seo", title: "Show up on Google",
    words: "google seo search engine ranking found title description keywords rich results sitemap booster",
    answer: "Each page has a title and description for search engines in the editor's **Search engines** settings. For more, install **SEO Booster** from Apps: it checks every page, fixes common problems in one click and adds your business details for Google.",
    links: [{ label: "SEO Booster", href: "/app/apps/seo" }],
  },
  {
    id: "enquiries", title: "See messages from your contact form",
    words: "enquiries enquiry messages contact form leads inbox emails customers messages received reply",
    answer: "Messages people send through your website's contact form land in **Enquiries**. You can mark them as read and reply by email. Install **Contacts** to keep everyone in one list with stages, tags and notes.",
    links: [{ label: "Enquiries", href: "/app/leads" }],
  },
  {
    id: "analytics", title: "See how many people visit",
    words: "analytics visitors visits traffic views stats statistics how many people cookie",
    answer: "**Analytics** shows visitors, page views, where people came from and which devices they used. It's cookie-free, so you don't need a cookie banner.",
    links: [{ label: "Analytics", href: "/app/analytics" }],
  },
  {
    id: "apps", title: "Put your AI employees to work",
    words: "apps app store install add feature plugin extension remove switch off employees team staff",
    answer: "Open **Employees** and chat with one. Each looks after part of your website: Pip does bookings and events, Millie reviews, Ace Google and QR codes, Penny email sign-ups, Bruno contacts and hiring, Dot WhatsApp, Ziggy your blog and announcements, and Morgan directories and properties. Ask them to switch something on and they set it up from your website.",
    links: [{ label: "Employees", href: "/app/staff" }],
  },
  {
    id: "bookings", title: "Let customers book appointments",
    words: "booking bookings appointment appointments calendar schedule book now slots hours services availability reservation",
    answer: "Install **Bookings**. Add your services and opening hours, and a Book now button appears on your website. Visitors pick a service, day and time, and bookings show in the app where you confirm or cancel them. Two people can never book the same slot. Maxxe doesn't send confirmation emails yet, so contact customers yourself or use Automations.",
    links: [{ label: "Bookings", href: "/app/apps/bookings" }],
  },
  {
    id: "reviews", title: "Collect customer reviews",
    words: "reviews review rating stars testimonials feedback badge approve reply",
    answer: "Install **Reviews** and a star rating badge appears on your website. Visitors leave reviews, you approve, hide or reply to them, and your average rating is added to your business details for Google when SEO Booster is installed.",
    links: [{ label: "Reviews", href: "/app/apps/reviews" }],
  },
  {
    id: "signups", title: "Grow an email list",
    words: "email list newsletter subscribers signup sign up popup mailing list mailchimp klaviyo",
    answer: "Install **Email Signups** to show a popup or top bar that collects email addresses, with an optional reward code. Download your list as a CSV any time, or send each new subscriber to Mailchimp or Klaviyo through Automations and Zapier.",
    links: [{ label: "Email Signups", href: "/app/apps/signups" }],
  },
  {
    id: "contacts", title: "Keep all your customers in one list",
    words: "contacts crm customers people list tags stage notes export csv",
    answer: "Install **Contacts** and everyone who sends an enquiry, books, leaves a review or joins your list is added automatically. Give people a stage (new, contacted, customer, VIP), tags and notes, and download everything as a CSV.",
    links: [{ label: "Contacts", href: "/app/apps/contacts" }],
  },
  {
    id: "automations", title: "Automate the follow-up",
    words: "automation automations workflow rule when then send notify notification ping zapier make slack discord teams webhook n8n pipedream automatic",
    answer: "Install **Automations** and create \"when this happens, do that\" rules, or start from a recipe. For example: confirm every booking, publish 4 and 5 star reviews, or tag new subscribers. To send events to Slack, Discord, Teams, Google Chat, Zapier, Make, Pipedream or n8n, paste the webhook address from that service into a rule and press **Send a test**.",
    links: [{ label: "Automations", href: "/app/apps/automations" }],
  },

  {
    id: "brain", title: "Teach Morgan your business",
    words: "brain business brain teach notes facts prices opening hours tone voice remember learn about my business knowledge",
    answer: "Open **My business brain** and press **Add a note**. Write down things like your prices, opening hours, what makes you different and how you like to talk to customers. You can also upload a text file, or tell me in chat: start with \"Remember that…\". Your AI team reads these notes before they write anything for you.",
    links: [{ label: "My business brain", href: "/app/morgan?tab=brain" }],
  },
  {
    id: "social", title: "Plan your social media posts",
    words: "social media posts post instagram facebook tiktok linkedin carousel video reel plan week content calendar captions hashtags ziggy",
    answer: "Open **Social media** and press **Make my week**. You get a week of posts, carousels and short videos for your business, with captions and hashtags, designed in your brand colours. Change anything you like, then download the images and videos to post them. This comes with the Business plan; on other plans you see a preview made from your website.",
    links: [{ label: "Social media", href: "/app/employees/social" }],
  },
  {
    id: "reception", title: "Reply to missed calls and texts",
    words: "missed call calls phone text texts sms whatsapp receptionist text back reply voicemail dot after hours opening hours booking lead",
    answer: "Open **AI employees** and choose **Dot**, your receptionist. Paste what a customer texted, or pick **I miss a call**, and Dot drafts a short text back that asks for their name, postcode and what they need. Approve it to copy it, then send it from your phone. Set your work hours and messages under **Your hours and rules**. Dot can't answer your phone line yet: that's coming soon. This comes with the Business plan.",
    links: [{ label: "Dot, your receptionist", href: "/app/employees/reception" }],
  },
  {
    id: "ads", title: "Marketing: competitors, Google, local search, reviews and ads",
    words: "marketing ads ad advert adverts advertising facebook ads instagram ads google ads ppc paid campaign boost budget keywords audience ace meta ads manager local seo google maps business profile reviews competitors",
    answer: "Open **AI employees** and choose **Ace**, your marketing teammate. His page shows your **Local** search basics, **Reviews**, **Google**, **Competitors** and **Google Ads** at a glance: tap one to work on it. For ads, pick what you want more of, what to promote, where your customers are and a daily budget, then press **Write my ads**. Ace writes three Facebook and Instagram ads, a Google search ad with keywords to bid on, who to show them to and how to split your budget, all checked against each platform's character limits. Change any line, then copy the ads into Meta Ads Manager or Google Ads. Ace doesn't connect to your ad accounts yet, so nothing is published or spent without you. This comes with the Business plan.",
    links: [{ label: "Ace, your marketing teammate", href: "/app/employees/ads" }],
  },
  {
    id: "email-marketing", title: "Write marketing emails and automatic email series",
    words: "email emails newsletter marketing email campaign offer invite welcome series win back winback after visit thank you review request subject line preview text spam penny mailchimp sequence drip automation",
    answer: "Open **AI employees** and choose **Penny**. Pick one email to send now (a newsletter, offer, event invite or big news) or a series that sends itself: a **welcome series** for new subscribers, an **after-visit series** that thanks customers and asks for a review, or a **win-back series** for customers you haven't seen for a while. Penny writes subject lines to choose from, preview text and the email, shows how it looks in an inbox and runs a quick spam check. Copy it, or copy it as HTML, into the email tool you use. Penny doesn't send emails yet. This comes with the Business plan.",
    links: [{ label: "Penny, your email teammate", href: "/app/employees/email" }],
  },
  {
    id: "plans", title: "Plans, upgrades and billing",
    words: "plan plans price pricing upgrade billing pay payment subscription cost free starter pro business agency limit invoice",
    answer: "**Plan & billing** shows your current plan, how much you've used and what each plan includes. Payments aren't connected yet, so upgrades can't be bought in the app at the moment.",
    links: [{ label: "Plan & billing", href: "/app/billing" }],
  },
  {
    id: "ai-limits", title: "AI generations and demo mode",
    words: "ai generations limit allowance demo mode api key claude usage quota how many credits",
    answer: "Each plan includes a monthly number of AI generations and edits, shown on **Plan & billing**. Until the platform has a Claude API key, Maxxe runs in demo mode: websites and edits come from built-in designs and rules, which are free and don't count towards your allowance.",
    links: [{ label: "Plan & billing", href: "/app/billing" }],
  },
  {
    id: "account", title: "Your account and password",
    words: "account profile password email name change sign out log out delete account workspace name settings guest save your work",
    answer: "Open **Settings** to change your name, password and workspace name. If you're using a guest session, your work saves automatically. To keep it on any device, open your account menu at the top and choose **Create a free account** so you don't lose anything.",
    links: [{ label: "Settings", href: "/app/settings" }],
  },
  {
    id: "images", title: "Upload your own photos",
    words: "upload image images photo photos logo picture files storage media library",
    answer: "In the editor, click a photo and choose to replace it, or open the website's page on your **Server** and drop images into **Files**. Your uploads can then be used anywhere in the editor. Stock photos are served by Unsplash and don't count towards your storage.",
    links: [{ label: "Server", href: "/app/hosting" }],
  },
  {
    id: "team", title: "Working with a team",
    words: "team invite member colleague staff add people roles owner admin editor viewer permission access share workspace",
    answer: "Team access is coming soon. For now each account has one workspace that only you can use. You can rename it in **Settings**.",
    links: [{ label: "Settings", href: "/app/settings" }],
  },
  {
    id: "points", title: "Maxxe Points",
    words: "points caspa points rewards reward earn spend credits ghost credits referral refer friend invite link bonus feedback redeem unlock extra website slot",
    answer: "You earn **Maxxe Points** for creating your first website, publishing websites, inviting friends who go on to publish a website, and sharing feedback each week. Spend them on an extra website slot, or extra AI generations once AI is switched on. Find your balance, invite link and history under **Maxxe Points** in the sidebar.",
    links: [{ label: "Maxxe Points", href: "/app/rewards" }],
  },
  {
    id: "learn", title: "Lessons and courses",
    words: "learn lesson lessons course courses tutorial tutorials teach training guide how to video videos walkthrough beginner",
    answer: "Open **Learn** in the sidebar for step-by-step courses where I teach you everything, from making your first website to taking bookings, with real screenshots and short videos. Your progress is saved as you go.",
    links: [{ label: "Learn", href: "/app/learn" }],
  },
  {
    id: "shortcuts", title: "Keyboard shortcuts",
    words: "keyboard shortcuts shortcut keys hotkeys ctrl cmd search command palette quick",
    answer: "**Ctrl K** (⌘K on a Mac) opens search, **Ctrl \\\\** shows or hides the big sidebar, and **?** opens me. In the editor: Ctrl+S saves a version, Ctrl+Z undoes, Ctrl+Shift+Z redoes.",
    links: [],
  },
];

/** Articles for features that are switched off (see lib/features) stay out of help. */
export const ARTICLES: Article[] = ALL_ARTICLES.filter((a) => (POINTS_ON || a.id !== "points") && (LEARN_ON || a.id !== "learn") && (BRAIN_ON || a.id !== "brain") && !a.links.some((l) => teamOff(l.href)));

const STOP = new Set("a an and are be can do does for from get have how i in is it me my of on or the to what where why with you your yourself i'm im want need please help would like could should there this that new some any".split(" "));
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
const stem = (w: string) => w.replace(/(ings|ing|ies|es|s|ed)$/, "");

/** Best-matching guide articles for a question, strongest first. */
export function searchGuide(question: string, limit = 2): Article[] {
  const q = words(question).map(stem);
  if (!q.length) return [];
  return ARTICLES
    .map((a) => {
      const title = new Set(words(a.title).map(stem));
      const keys = new Set(words(a.words).map(stem));
      const score = q.reduce((s, w) => s + (title.has(w) ? 3 : 0) + (keys.has(w) ? 2 : 0) + ([...keys].some((k) => k.length > 3 && w.length > 3 && (k.startsWith(w) || w.startsWith(k))) ? 1 : 0), 0);
      return { a, score };
    })
    .filter((x) => x.score >= 2)
    .sort((x, y) => y.score - x.score)
    // Only suggest a second topic when it's nearly as good a match as the first.
    .filter((x, i, all) => i === 0 || x.score >= all[0].score * 0.7)
    .slice(0, limit)
    .map((x) => x.a);
}

export type PageHelp = { where: string; nudge: string; tips: { text: string; href?: string; ask?: string }[] };

/** What the helper says on each part of the app (without links to anything switched off). */
export function pageHelp(path: string): PageHelp {
  const h = pageHelpFor(path);
  return { ...h, tips: h.tips.filter((t) => !t.href || !teamOff(t.href)) };
}

function pageHelpFor(path: string): PageHelp {
  const p = path.replace(/\/+$/, "");
  if (p.startsWith("/app/edit/")) return {
    where: "the editor",
    nudge: "It looks like you're editing a website. Want a hand?",
    tips: [
      { text: "Click any section to change its words and photos", ask: "How do I edit text and photos?" },
      { text: "Ask the AI for changes in plain English", ask: "How do I ask the AI to change my website?" },
      { text: "Made a mistake? Undo with Ctrl+Z", ask: "How do I undo or restore an old version?" },
      { text: "Ready? Put it online", ask: "How do I put my website online?" },
    ],
  };
  if (p === "/app/create") return {
    where: "website creation",
    nudge: "It looks like you're making a website! A sentence about what makes your business different gives the best result.",
    tips: [
      { text: "Name your town or city so the wording feels local" },
      { text: "Mention the pages you want, like a menu, prices or gallery" },
      { text: "Already have a website? Paste its address and I'll redesign it" },
      { text: "Or start from a template instead", href: "/app/templates" },
    ],
  };
  if (p.startsWith("/app/templates")) return {
    where: "templates", nudge: "Looking for a starting point? Filter by your type of business.",
    tips: [{ text: "Preview a template, then use it to start a website" }, { text: "Prefer something unique? Describe your business instead", href: "/app/create" }],
  };
  if (p.startsWith("/app/apps/")) {
    const id = p.split("/")[3];
    const a = ARTICLES.find((x) => x.id === id || (id === "seo" && x.id === "seo"));
    return {
      where: "this app", nudge: "Apps work best together. Want to see how?",
      tips: [
        ...(a ? [{ text: a.title, ask: a.title }] : []),
        { text: "How do the apps link together?", ask: "How do automations work?" },
        { text: "Back to your employees", href: "/app/staff" },
      ],
    };
  }
  if (p === "/app/staff") return {
    where: "your employees", nudge: "Each employee looks after part of your website. Pip and Millie are a great place to start.",
    tips: [
      { text: "Take bookings on your website", href: "/app/staff/pip" },
      { text: "Collect star reviews", href: "/app/staff/millie" },
      { text: "Get found on Google", href: "/app/staff/ace" },
    ],
  };
  if (p.startsWith("/app/hosting")) return {
    where: "hosting", nudge: "This is where websites go online. Want to know about custom domains?",
    tips: [{ text: "Put a website online", ask: "How do I put my website online?" }, { text: "Use your own domain", href: "/app/domains" }, { text: "Restore an older version", ask: "How do I undo or restore an old version?" }],
  };
  if (p === "/app/domains") return {
    where: "domains", nudge: "Connecting a domain is copy and paste. I can walk you through it.",
    tips: [{ text: "How to connect a domain", ask: "How do I use my own domain?" }],
  };
  if (p === "/app/leads") return {
    where: "enquiries", nudge: "Every message from your contact form lands here.",
    tips: [{ text: "Keep everyone in one list with Contacts", href: "/app/apps/contacts" }, { text: "Get a Slack ping for each enquiry", href: "/app/apps/automations" }],
  };
  if (p === "/app/analytics") return {
    where: "analytics", nudge: "Want more visitors? SEO Booster helps people find you on Google.",
    tips: [{ text: "Get found on Google", href: "/app/apps/seo" }],
  };
  if (p === "/app/rewards") return {
    where: "Maxxe Points", nudge: "Invite a friend with your link. When they publish a website, you both get points!",
    tips: [{ text: "How do I earn more points?", ask: "How do Maxxe Points work?" }, { text: "Make another website", href: "/app/create" }],
  };
  if (p === "/app/learn") return {
    where: "Learn", nudge: "Pick a course and I'll teach you, step by step. New here? Start with Your first website.",
    tips: [{ text: "Start with Your first website", href: "/app/learn/first-website" }, { text: "Learn to take bookings", href: "/app/learn/bookings" }],
  };
  if (p === "/app/billing") return { where: "billing", nudge: "Questions about plans? Ask away.", tips: [{ text: "How do AI generations work?", ask: "How do AI generations and demo mode work?" }] };
  if (p === "/app/settings") return { where: "settings", nudge: "Need to change your password or name? It's all here.", tips: [] };
  return {
    where: "your dashboard", nudge: "Hi, I'm Maxxe! Click me any time you need a hand.",
    tips: [
      { text: "Make a new website", href: "/app/website/new" },
      { text: "Add bookings, reviews and more", href: "/app/staff" },
      { text: "Put a website online", ask: "How do I put my website online?" },
      { text: "Keyboard shortcuts", ask: "What are the keyboard shortcuts?" },
    ],
  };
}

/** The guide as plain text, for grounding the AI helper. */
export function guideText(): string {
  return ARTICLES.map((a) => `## ${a.title}\n${a.answer.replace(/\*\*/g, "")}\nLinks: ${a.links.map((l) => `${l.label} (${l.href})`).join(", ") || "none"}`).join("\n\n");
}

/** Pages the AI helper may link to. */
export const HELP_PATHS = ["/app", "/app/create", "/app/templates", "/app/sites", "/app/hosting", "/app/domains", "/app/leads", "/app/analytics", "/app/staff", "/app/billing", "/app/settings", "/app/rewards", "/app/learn", "/app/apps/seo", "/app/apps/bookings", "/app/apps/reviews", "/app/apps/signups", "/app/apps/contacts", "/app/apps/automations"];
