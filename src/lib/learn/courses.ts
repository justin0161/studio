// Caspa's courses. Every lesson describes something that exists in the app today,
// every picture and clip was recorded from the real app, and every "Try it" link
// opens a real page. Keep it in step with src/lib/help/guide.ts.

export type Step =
  | { t: "say"; text: string }
  | { t: "image"; src: string; alt: string }
  | { t: "video"; src: string; poster: string; alt: string }
  | { t: "tip"; text: string }
  | { t: "reply"; options: string[] }
  | { t: "quiz"; question: string; options: string[]; answer: number; why: string }
  | { t: "try"; label: string; href: string };

export type Lesson = { id: string; title: string; steps: Step[] };
export type Level = "Beginner" | "Next steps" | "Grow your business";
export type Course = { id: string; title: string; blurb: string; level: Level; icon: string; tone: string; cover: string; lessons: Lesson[] };

const say = (text: string): Step => ({ t: "say", text });
const img = (name: string, alt: string): Step => ({ t: "image", src: `/learn/${name}.webp`, alt });
const vid = (name: string, alt: string): Step => ({ t: "video", src: `/learn/${name}.mp4`, poster: `/learn/${name}-poster.webp`, alt });
const tip = (text: string): Step => ({ t: "tip", text });
const reply = (...options: string[]): Step => ({ t: "reply", options });
const quiz = (question: string, options: string[], answer: number, why: string): Step => ({ t: "quiz", question, options, answer, why });
const go = (label: string, href: string): Step => ({ t: "try", label, href });

export const LEVELS: Level[] = ["Beginner", "Next steps", "Grow your business"];

export const COURSES: Course[] = [
  {
    id: "first-website", title: "Your first website", level: "Beginner", icon: "rocket", tone: "violet", cover: "create-describe",
    blurb: "Go from a blank page to a finished website in about a minute.",
    lessons: [
      {
        id: "welcome", title: "Welcome to Caspa Studio",
        steps: [
          say("Hi, I'm **Caspa**! I'll be your teacher today. Each lesson is a little chat: I explain, show you real screens, and you tap a reply when you're ready to carry on."),
          reply("Sounds good!"),
          say("Caspa Studio builds websites for small businesses. You describe what you do, and the AI writes the words, picks the photos and designs every page."),
          say("Everything starts on **Websites**, your dashboard. The checklist at the top walks you through getting your business online, one step at a time."),
          img("dashboard-live", "The Websites dashboard with the Get your business online checklist and a website card"),
          say("The sidebar is split into **Build**, **Grow** and **Publish**. Build is where websites are made, Grow brings in customers, and Publish puts you online."),
          tip("Press Ctrl K (⌘K on a Mac) any time to search for a page, a website or a setting."),
          reply("Got it"),
          quiz("Where do you see your progress towards getting online?", ["The checklist on the Websites dashboard", "In the Analytics page", "In your email inbox"], 0, "The **Get your business online** checklist on the dashboard ticks off each step as you go."),
        ],
      },
      {
        id: "make", title: "Make a website with AI",
        steps: [
          say("Let's make a website! Press **New website** at the top of the sidebar."),
          say("First, describe your business in a sentence or two. Say what you sell, where you are and what makes you different."),
          img("create-describe", "The New website screen with a description of a family bakery in York typed in"),
          tip("Name your town or city so the wording feels local, and mention any pages you want, like a menu, prices or a gallery."),
          reply("What next?"),
          say("Next, give your website its name. That's usually your business name."),
          img("create-name", "Naming the website Willow Bakery before building it"),
          say("Press **Build my website**. Caspa writes, designs and builds every page in about a minute."),
          img("editor-ready", "The new website opened in the editor with a welcome message"),
          say("Already have a website you'd like refreshed? You can paste its address instead, or upload a screenshot for inspiration."),
          quiz("What gives the AI the best start?", ["Just the word bakery", "A sentence about what you do, where, and what makes you different", "Your email address"], 1, "The more you tell me about your business, the more the website sounds like you."),
          go("Make a website", "/app/create"),
        ],
      },
      {
        id: "templates", title: "Start from a template",
        steps: [
          say("Prefer to pick a look first? Open **Templates**. There are hundreds of complete websites with real words, photos and pages."),
          img("templates", "The Templates gallery filtered by type of business"),
          say("Filter by type of business, number of pages, animation or style. Preview any template, then press **Use template** to start a website you can change freely."),
          reply("Nice!"),
          quiz("Can you change a website made from a template?", ["No, templates are fixed", "Yes, everything can be edited", "Only the colours"], 1, "A template is just a starting point. Every word, photo and section can be changed."),
          go("Browse templates", "/app/templates"),
        ],
      },
    ],
  },
  {
    id: "editor", title: "Editing your website", level: "Beginner", icon: "pencil", tone: "sky", cover: "ed-edit",
    blurb: "Change words, photos, buttons and sections with confidence.",
    lessons: [
      {
        id: "tour", title: "A tour of the editor",
        steps: [
          say("This is the editor. Your website is on the left and the tools are on the right."),
          img("ed-ai", "The editor with the website on the left and the AI panel on the right"),
          say("The panel has four tabs: **AI** for changes in plain English, **Edit** for sections, **Pages** for your menu, and **Design** for colours and fonts."),
          say("Along the top you'll find the page picker, desktop, tablet and phone views, Undo and Redo, **Version history**, **Site check**, **Preview** and **Publish**."),
          tip("Your draft saves itself as you work. You'll see Saved next to the website name."),
          reply("Got it"),
          quiz("Which tab do you use to change colours and fonts?", ["AI", "Pages", "Design"], 2, "**Design** holds your brand, colours, fonts and corners, animation, and menu and footer."),
        ],
      },
      {
        id: "words-photos", title: "Change words, photos and buttons",
        steps: [
          say("Click any section on the page, or open the **Edit** tab and pick one from the list."),
          img("ed-edit", "The Edit tab listing each section on the Home page"),
          say("Each section has its own fields. Type in a box and the page changes as you type. Watch me change the headline:"),
          vid("edit-section", "Opening the Hero section and typing a new headline"),
          say("Buttons have two boxes: the words on the button, and the page it opens."),
          say("To change a photo, select its section and press **Replace** to upload your own, or **Stock photo** to try a different one."),
          reply("Show me more"),
          tip("Uploads also live in the website's Hosting page under Files, so you can use them anywhere."),
          quiz("What happens when you type in a section's field?", ["Nothing until you publish", "The page updates straight away", "It emails you a copy"], 1, "Changes show on the page as you type, and your draft autosaves."),
          go("Open your websites", "/app/sites"),
        ],
      },
      {
        id: "sections", title: "Add, move and remove sections",
        steps: [
          say("Websites are made of sections, like a big banner, a gallery or customer reviews."),
          say("When a section is selected, a small toolbar appears with arrows to move it **up** or **down**, plus **Copy** and **Delete**."),
          img("ed-edit", "The Edit tab with sections and the Add a section button"),
          say("To add a new one, press **Add a section** at the bottom of the list, or hover between two sections on the page and press **Add**."),
          reply("Easy"),
          quiz("How do you move a section higher up the page?", ["Delete it and start again", "Select it and press the up arrow", "Change the page name"], 1, "Select the section and use the up or down arrow in its toolbar."),
        ],
      },
      {
        id: "undo", title: "Undo and version history",
        steps: [
          say("Made a mistake? No problem. Press **Undo** (Ctrl+Z) or **Redo** (Ctrl+Shift+Z)."),
          say("A saved version is kept every time you press Ctrl+S, publish, apply AI changes or restore. Open **Version history** to go back to any of them."),
          img("ed-history", "The Version history window listing saved versions with Restore buttons"),
          say("The Hosting page has **Backups** too, where you can restore a version or download a copy to keep."),
          reply("Phew, good to know"),
          quiz("Which of these saves a version you can restore later?", ["Pressing Ctrl+S", "Scrolling the page", "Opening the Pages tab"], 0, "Ctrl+S, publishing, applying AI changes and restoring all keep a version."),
        ],
      },
    ],
  },
  {
    id: "ai", title: "Changing your website with AI", level: "Beginner", icon: "sparkles", tone: "fuchsia", cover: "ai-edit-poster",
    blurb: "Ask for changes in plain English and see them before they're kept.",
    lessons: [
      {
        id: "ask", title: "Ask in plain English",
        steps: [
          say("In the editor, open the **AI** tab and type what you'd like in the **Describe a change** box. Or tap one of the suggestions."),
          img("ed-ai", "The AI tab with suggested changes and a box to describe a change"),
          say("Here I ask it to make the homepage more premium:"),
          vid("ai-edit", "Typing a request, previewing the AI's changes and pressing Keep changes"),
          say("You always see a preview first. Press **Keep changes** if you like it, or **Discard** to put things back."),
          reply("That's clever!"),
          quiz("What happens after you ask the AI for a change?", ["It's published straight away", "You see a preview, then keep or discard it", "It deletes your old pages"], 1, "Nothing is kept until you press **Keep changes**."),
          go("Open your websites", "/app/sites"),
        ],
      },
      {
        id: "good-requests", title: "Write great requests",
        steps: [
          say("The best requests say exactly what to change. Compare these two:"),
          say("❌ Too vague: \"Make it better\""),
          say("✅ Clear: \"Make the headings bigger and change the colours to black and gold\""),
          say("You can ask for new sections, new pages, new headlines, a different style, or a different colour scheme."),
          tip("Ask for one or two things at a time. It's easier to review the preview and keep what you like."),
          reply("Makes sense"),
          say("Until the platform adds a Claude API key, Caspa runs in **demo mode**. Demo mode understands common requests like colours, style, sections, pages and headlines, and it's free."),
          quiz("Which request is the clearest?", ["Fix it", "Add a gallery page", "Do something nice"], 1, "\"Add a gallery page\" says exactly what you want, so the result matches."),
        ],
      },
    ],
  },
  {
    id: "design", title: "Design and branding", level: "Beginner", icon: "palette", tone: "rose", cover: "ed-design",
    blurb: "Make it yours with your logo, colours, fonts and motion.",
    lessons: [
      {
        id: "brand", title: "Your brand and logo",
        steps: [
          say("Open the **Design** tab. The first group is **Brand**: your business name, tagline and logo."),
          img("ed-design", "The Design tab showing Brand, logo upload and colour palettes"),
          say("Upload your logo, or choose a stock photo. If you don't have a logo yet, your business name is shown instead, and that looks great too."),
          reply("Got it"),
        ],
      },
      {
        id: "colours", title: "Colours in one click",
        steps: [
          say("Under **Colours**, pick a ready-made palette or set your own brand colour and background. Watch the whole website change:"),
          vid("design-colours", "Clicking the Forest palette, then Noir & gold, and the website recolouring"),
          say("**Fonts & corners** changes how headings, text and buttons look. **Animation** sets how your live website moves as people scroll."),
          tip("Animation plays on your live website and in Preview. The editor stays still so it's easy to work in."),
          reply("Love it"),
          quiz("Where does animation play?", ["Only in the editor", "On your live website and in Preview", "Nowhere"], 1, "The editor stays still on purpose, so you can work without things moving."),
        ],
      },
      {
        id: "phones", title: "Looking good on phones",
        steps: [
          say("Most visitors will see your website on a phone. Use the phone button at the top of the editor to check every page."),
          img("ed-mobile", "The editor showing the website in phone view"),
          say("Every Caspa website adapts to phones, tablets and big screens by itself, so you don't need to design it twice."),
          reply("Great"),
          go("Open your websites", "/app/sites"),
        ],
      },
    ],
  },
  {
    id: "pages", title: "Pages and menus", level: "Next steps", icon: "files", tone: "amber", cover: "add-page-poster",
    blurb: "Add pages, rename them and control what Google shows.",
    lessons: [
      {
        id: "add", title: "Add a new page",
        steps: [
          say("Open the **Pages** tab in the editor. You'll see every page in your menu."),
          say("Press **Add a page**, give it a name and press **Add**. It joins your menu straight away:"),
          vid("add-page", "Adding a page called Gallery from the Pages tab"),
          say("You can reorder pages, or delete ones you don't need, from the same list."),
          reply("Next"),
        ],
      },
      {
        id: "settings", title: "Names, addresses and Google",
        steps: [
          say("Click a page to open its settings. Each page has a **Name in the menu**, a **Web address**, a **Title in Google** and a **Description in Google**."),
          img("ed-pages", "Page settings with the name in the menu, title in Google and description in Google"),
          tip("Keep the description to a sentence or two that would make someone want to click."),
          reply("Got it"),
          quiz("What is the Title in Google for?", ["The words in your menu", "What search engines show as the page's headline", "Your password"], 1, "The title and description are what people see in Google's results."),
        ],
      },
    ],
  },
  {
    id: "publish", title: "Going live", level: "Beginner", icon: "globe", tone: "emerald", cover: "live-site",
    blurb: "Check your website, publish it and share your address.",
    lessons: [
      {
        id: "check", title: "Run a site check",
        steps: [
          say("Before you publish, press **Site check** at the top of the editor. It looks at design, photos, links, wording and search set-up."),
          img("ed-sitecheck", "The Site check window with a score and a list of checks"),
          say("Anything that needs attention is flagged, and many design issues can be fixed with **Fix automatically**."),
          reply("Handy!"),
        ],
      },
      {
        id: "go-live", title: "Publish your website",
        steps: [
          say("Ready? Press **Publish**. Your website goes live straight away on a free, secure Caspa Studio address."),
          vid("publish", "Pressing Publish, then visiting the live website"),
          say("After that the button says **Update site**. Your changes stay in your draft until you press it, so you can work in peace."),
          tip("Your free address works with HTTPS, so it's secure from day one."),
          reply("Next"),
          quiz("After publishing, when do visitors see your new edits?", ["As soon as you type", "When you press Update site", "Never"], 1, "Edits stay in your draft until you press **Update site**."),
        ],
      },
      {
        id: "hosting", title: "Your Hosting page",
        steps: [
          say("Open **Hosting & domains** in the sidebar and choose a website. This is its home for being online."),
          img("hosting-site", "The Hosting page for a website showing it's online with visits, enquiries and pages"),
          say("Copy your address, visit the site, and see visits and enquiries at a glance. The tabs hold **Domains**, **Files**, **Backups** and **Settings**."),
          say("Need a break? You can take a website offline from **Settings** at any time. Your work is kept and you can go live again later."),
          reply("Got it"),
          go("Open Hosting", "/app/hosting"),
        ],
      },
    ],
  },
  {
    id: "domain", title: "Your own domain", level: "Next steps", icon: "link", tone: "cyan", cover: "hosting-domains",
    blurb: "Use an address like yourbusiness.com, step by step.",
    lessons: [
      {
        id: "how", title: "How custom domains work",
        steps: [
          say("A domain is your own web address, like yourbusiness.com. You buy one from a company such as GoDaddy, Namecheap, 123-reg or Cloudflare."),
          say("Custom domains need a paid plan. Open your website's Hosting page and choose the **Domains** tab."),
          img("hosting-domains", "The Domains tab with the free address and how connecting a domain works"),
          reply("And then?"),
          say("Type in your domain. Caspa shows you exactly which DNS records to add. That's the address book that tells the internet where your website lives."),
        ],
      },
      {
        id: "dns", title: "Updating your DNS",
        steps: [
          say("Log in where you bought the domain and open its **DNS settings**. Then copy in the records Caspa shows you. It's copy and paste, nothing else."),
          say("Caspa checks the records for you. DNS changes can take a while to spread across the internet, so don't worry if it isn't instant."),
          tip("If Caspa says the final step isn't switched on yet, the platform hasn't finished setting up custom domains, so your domain can't go live yet even when DNS is correct."),
          reply("Got it"),
          quiz("Where do you add the DNS records?", ["In the Caspa editor", "Where you bought your domain", "In your email"], 1, "DNS records are changed at the company you bought the domain from."),
          go("Open Hosting", "/app/hosting"),
        ],
      },
    ],
  },
  {
    id: "seo", title: "Getting found on Google", level: "Grow your business", icon: "search", tone: "teal", cover: "app-seo",
    blurb: "Titles, descriptions and SEO Booster, explained simply.",
    lessons: [
      {
        id: "basics", title: "Search basics",
        steps: [
          say("Google shows a title and a short description for each page. Good ones help people choose you."),
          say("Set them per page in the editor's **Pages** tab, and set defaults for the whole website in **Design** under **Search engines**."),
          img("ed-pages", "Page settings with the title and description shown in Google"),
          reply("What else?"),
        ],
      },
      {
        id: "booster", title: "SEO Booster",
        steps: [
          say("For more, install **SEO Booster** from Apps. It checks every page and fixes common problems in one click."),
          img("app-seo", "The SEO Booster app page with what it does"),
          say("It writes search-friendly titles and descriptions from your own content, adds your business details for Google, and builds a sitemap."),
          say("You also get a live preview of how each page appears in Google, and a health score in plain English."),
          reply("Sounds useful"),
          quiz("What does SEO Booster add for Google?", ["Your business details like address and opening hours", "Your password", "Paid adverts"], 0, "It adds structured business details so Google can show your phone, address, hours and more."),
          go("Get SEO Booster", "/app/apps/seo"),
        ],
      },
    ],
  },
  {
    id: "bookings", title: "Taking bookings", level: "Grow your business", icon: "calendar", tone: "blue", cover: "bookings-setup",
    blurb: "Let customers book appointments straight from your website.",
    lessons: [
      {
        id: "install", title: "Install Bookings",
        steps: [
          say("Apps add new features to your website. Open **Apps** and choose **Bookings**."),
          img("apps", "The App Store with SEO Booster featured and how the apps work together"),
          say("Press **Install** next to your website:"),
          vid("install-app", "Installing Bookings on a website and opening its dashboard"),
          say("A **Book now** button appears on your website. You can switch any app on or off whenever you like, and apps never change your page content."),
          reply("Next"),
        ],
      },
      {
        id: "setup", title: "Services, hours and rules",
        steps: [
          say("Open **Services & hours**. Add each service with how long it takes and its price."),
          img("bookings-setup", "Bookings settings with services, opening hours and booking rules"),
          tip("The price is shown to visitors, so leave it blank if it varies."),
          say("Set your opening hours. People can only book inside them. Under **Rules**, choose how often start times are offered, the minimum notice, and how far ahead people can book."),
          reply("Got it"),
          say("Bookings show under **Upcoming**, where you confirm or cancel them. Two people can never book the same slot."),
          say("Caspa doesn't send confirmation emails yet, so contact customers yourself or use **Automations**."),
          quiz("Can two customers book the same time slot?", ["Yes, if they're quick", "No, taken times disappear", "Only on weekends"], 1, "Taken times disappear instantly, so nobody is ever double-booked."),
          go("Open Bookings", "/app/apps/bookings"),
        ],
      },
    ],
  },
  {
    id: "reviews-list", title: "Reviews and email lists", level: "Grow your business", icon: "star", tone: "orange", cover: "app-reviews",
    blurb: "Collect star reviews and build a list of subscribers.",
    lessons: [
      {
        id: "reviews", title: "Collect reviews",
        steps: [
          say("Install **Reviews** and a star rating badge appears on your website. Visitors can leave a rating and a few words."),
          img("app-reviews", "The Reviews app page"),
          say("Nothing goes live until you say so. Approve, hide or reply to each review, or auto-publish 4 and 5 star reviews."),
          say("With SEO Booster installed, your average rating is added to your business details for Google."),
          reply("Nice"),
          go("Get Reviews", "/app/apps/reviews"),
        ],
      },
      {
        id: "signups", title: "Grow an email list",
        steps: [
          say("Install **Email Signups** to show a popup or a slim bar that invites visitors to join your list, with an optional reward code."),
          img("app-signups", "The Email Signups app page"),
          say("It's polite by design: it shows once, and closed or joined visitors aren't asked again. Download your list as a CSV any time."),
          tip("Send each new subscriber to Mailchimp or Klaviyo through Automations and Zapier."),
          reply("Got it"),
          quiz("How often does the signup popup show to the same visitor?", ["Every page", "Once", "Every minute"], 1, "It shows once. Visitors who close it or join aren't asked again."),
          go("Get Email Signups", "/app/apps/signups"),
        ],
      },
    ],
  },
  {
    id: "customers", title: "Customers and follow-up", level: "Grow your business", icon: "users", tone: "indigo", cover: "app-automations",
    blurb: "Enquiries, Contacts and Automations working together.",
    lessons: [
      {
        id: "enquiries", title: "Your enquiries",
        steps: [
          say("Messages people send through your website's contact form land in **Enquiries**."),
          img("leads", "The Enquiries inbox"),
          say("Filter by website or unread, mark messages as read, reply by email, and export everything as a CSV."),
          tip("Email alerts for new enquiries aren't switched on yet. For now, new enquiries show in the app with a badge in the sidebar."),
          reply("Next"),
        ],
      },
      {
        id: "contacts", title: "Everyone in one list",
        steps: [
          say("Install **Contacts** and everyone who sends an enquiry, books, leaves a review or joins your list is added automatically, including people from the past."),
          img("app-contacts", "The Contacts app page"),
          say("Give people a stage (New, Contacted, Customer or VIP), tags and private notes, and see a timeline of everything they've done."),
          reply("Got it"),
        ],
      },
      {
        id: "automations", title: "Automate the follow-up",
        steps: [
          say("**Automations** are simple \"when this happens, do that\" rules. Start from a recipe, or make your own."),
          img("app-automations", "The Automations app page"),
          say("For example: confirm every booking, publish 4 and 5 star reviews, or tag new subscribers."),
          say("To send events to Slack, Discord, Teams, Google Chat, Zapier, Make, Pipedream or n8n, paste that service's webhook address into a rule and press **Send a test**."),
          reply("Clever!"),
          quiz("What's an automation?", ["A rule: when something happens, do something", "A type of page", "A colour palette"], 0, "Pick what happens, add a condition if you like, and choose what should happen next."),
          go("Get Automations", "/app/apps/automations"),
        ],
      },
    ],
  },
  {
    id: "analytics", title: "Visitors and analytics", level: "Next steps", icon: "chart", tone: "lime", cover: "analytics",
    blurb: "See who visits, where they come from and what they use.",
    lessons: [
      {
        id: "read", title: "Reading your analytics",
        steps: [
          say("**Analytics** shows visitors, page views, where people came from and which devices they used."),
          img("analytics", "The Analytics page with website and date range filters"),
          say("Pick one website or all of them, and look at the last 7, 30 or 90 days."),
          say("It's cookie-free, so you don't need a cookie banner on your website."),
          tip("Visits start once a website is published. Share your link to get your first visitors."),
          reply("Good to know"),
          quiz("Do you need a cookie banner for Caspa Analytics?", ["Yes, always", "No, it's cookie-free", "Only on phones"], 1, "Caspa Analytics doesn't use cookies, so no banner is needed."),
          go("Open Analytics", "/app/analytics"),
        ],
      },
    ],
  },
  {
    id: "workspace", title: "Team, plans and points", level: "Next steps", icon: "ghost", tone: "purple", cover: "rewards",
    blurb: "Invite your team, understand plans and earn Caspa Points.",
    lessons: [
      {
        id: "team", title: "Invite your team",
        steps: [
          say("Open **Settings**, then **Team**. Type someone's email, choose their role and press **Create invite**."),
          img("team", "The Team page with members, an invite form and roles"),
          say("Share the invite link with them. They sign in with that email to join."),
          say("**Owners** can do everything, **admins** manage websites, domains and the team, **editors** create, edit and publish websites, and **viewers** can only look."),
          reply("Got it"),
          quiz("Which role can only look, without changing anything?", ["Editor", "Viewer", "Admin"], 1, "Viewers can see websites, analytics and leads, but can't change them."),
        ],
      },
      {
        id: "plans", title: "Plans and AI allowance",
        steps: [
          say("**Plan & billing** shows your plan, how much you've used and what each plan includes."),
          img("billing", "Plan & billing with usage this month and the plans"),
          say("Each plan includes a monthly number of AI generations and edits. In demo mode, generations are free and don't count."),
          tip("Payments aren't connected yet, so upgrades can't be bought in the app at the moment."),
          reply("Okay"),
        ],
      },
      {
        id: "points", title: "Earn Caspa Points",
        steps: [
          say("You earn **Caspa Points** for creating your first website, publishing websites, inviting friends who publish a website, teammates joining, and sharing feedback each week."),
          img("rewards", "The Caspa Points page with balance, ways to earn and rewards"),
          say("Spend them on an extra website slot, or on extra AI generations once AI is switched on."),
          reply("Yay!"),
          go("See my points", "/app/rewards"),
        ],
      },
      {
        id: "language", title: "Your language and shortcuts",
        steps: [
          say("Press the globe at the top of the app to choose your language. The whole of Caspa changes, and your websites stay in the language you wrote them in."),
          img("language", "The language picker with built-in languages"),
          say("Handy shortcuts: **Ctrl K** opens search, **Ctrl \\** shows or hides the big sidebar, and **?** opens me. In the editor, Ctrl+S saves a version."),
          reply("Thanks, Caspa!"),
          quiz("Does changing the app's language translate your website?", ["Yes, every word", "No, your website stays in your words", "Only the menu"], 1, "Your website is in your own words. The language setting changes Caspa itself."),
        ],
      },
    ],
  },
];

export const lessonKey = (course: string, lesson: string) => `${course}/${lesson}`;
export const ALL_LESSON_KEYS = new Set(COURSES.flatMap((c) => c.lessons.map((l) => lessonKey(c.id, l.id))));
export const findCourse = (id: string) => COURSES.find((c) => c.id === id) ?? null;

/** Rough reading time: a few seconds per message, longer for clips. */
export function courseMinutes(c: Course): number {
  const secs = c.lessons.flatMap((l) => l.steps).reduce((s, st) => s + (st.t === "video" ? 20 : st.t === "quiz" ? 20 : st.t === "say" || st.t === "tip" ? 8 : 6), 0);
  return Math.max(2, Math.round(secs / 60));
}
