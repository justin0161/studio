// A public landing page for every member of the AI team, at /ai-team/{slug}.
//
// Writing rules (the same as the rest of src/lib/content):
// - Answer first: the opening line says who they are and what they do, so people and AI
//   assistants can quote it as it stands.
// - Only say they do something if they really do it today. Anything not built yet goes
//   under "notYet", in plain words.
// - Examples are labelled as examples, for a made-up business. No invented customers,
//   quotes, reviews or statistics.
// - Pronouns: Ghozio, Ziggy and Ace are "he"; Dot and Penny are "she"; everyone else is
//   called by name.
import { CASPA, TEAM, type Member, type MemberId } from "@/lib/employees/roster";
import type { Faq } from "./types";

export type TeamPage = {
  id: MemberId;
  slug: string;
  /** What people search for, like "AI receptionist". */
  role: string;
  seoTitle: string;
  /** Meta description: 140 to 160 characters. */
  description: string;
  h1: string;
  /** One or two sentences that answer "who is this and what do they do?". */
  lede: string;
  /** The jobs that eat your day without them. */
  without: string[];
  /** The same jobs, with them on the team. */
  with: string[];
  steps: { title: string; text: string }[];
  gets: string[];
  /** An example of their work, for a made-up business. */
  example: { business: string; ask: string; askLabel: string; answer: string[]; answerLabel: string };
  goodFor: string[];
  /** What they can't do yet, said plainly. */
  notYet: string[];
  faq: Faq[];
  /** What they do today, in one sentence, when it should differ from the roster's line. */
  today?: string;
  /** Where you use them in the app. */
  where: string;
  related: MemberId[];
  /** YYYY-MM-DD */
  updated: string;
};

const UPDATED = "2026-12-16";

const PAGES: Omit<TeamPage, "updated">[] = [
  {
    id: "caspa", slug: "ghozio", role: "AI business manager",
    seoTitle: "Ghozio: your AI business manager for small businesses",
    description: "Ghozio is the AI manager for your small business. He reads your website, plans your next steps, answers any question and hands jobs to your AI team.",
    h1: "Meet Ghozio, the AI manager for your small business",
    lede: "Ghozio is an AI business manager. He learns your business from your website, tells you the next most useful thing to do, answers your questions any time and hands work to the right teammate on your AI team.",
    without: ["You work out on your own what to do next for your business", "Questions wait until someone has time to answer them", "What you know about your business lives only in your head"],
    with: ["A short plan on your home page, one step at a time", "Answers in plain English, whenever you ask", "Your business facts saved in one place, so every teammate uses them"],
    steps: [
      { title: "Give him your web address", text: "Ghozio reads your website and saves what he finds: your services, prices, opening hours, contact details and common questions." },
      { title: "Follow his plan", text: "Your home page shows the next step that will help most, how long it takes and a button that takes you straight there." },
      { title: "Ask him anything", text: "Open Ask Ghozio from any page. On the Business plan he also passes jobs to the teammate who does them best." },
    ],
    gets: ["A step-by-step plan for your business on your home page", "Your website read and turned into business notes", "Answers about your website and business, any time", "Jobs handed to the right AI teammate (Business plan)", "One place to keep facts every teammate uses"],
    example: {
      business: "Happy Paws, a dog groomer",
      askLabel: "You ask",
      ask: "How do I get more people booking online?",
      answerLabel: "Ghozio replies",
      answer: ["Two quick wins: put a \"Book a groom\" button at the top of your home page, and add your prices so people don't have to ask first.", "Want me to ask Ziggy for a week of posts that point people to your booking page?"],
    },
    goodFor: ["Owners doing everything themselves", "New businesses getting started", "Busy teams who want one place to start"],
    notYet: ["He doesn't change your website or send anything without you", "He can only read websites that aren't behind a password", "Like any AI, he can get things wrong, so check anything important"],
    faq: [
      { q: "What is Ghozio?", a: "Ghozio is the AI manager in the Ghozio app. He learns your business from your website, plans your next steps, answers questions and hands jobs to the AI teammates who do them." },
      { q: "Is Ghozio free?", a: "Yes. Ghozio helps on every plan, including the free plan. The rest of the AI team comes with the Business plan." },
      { q: "How does Ghozio learn about my business?", a: "Give him your web address and he reads up to five pages of your website, then saves what he finds as business notes. You can add or change notes yourself at any time." },
      { q: "Can Ghozio make changes without asking me?", a: "No. Ghozio suggests and explains. You decide what happens, and nothing is published or sent until you say so." },
      { q: "Do I need a website to use Ghozio?", a: "No. Ghozio can build you a free website from one sentence, or you can add notes about your business yourself." },
    ],
    today: "Reads your website, plans your next steps, answers your questions and hands jobs to the right teammate.",
    where: "Your home page and the Ask Ghozio chat",
    related: ["pip", "ziggy", "dex"],
  },
  {
    id: "pip", slug: "pip", role: "AI enquiry assistant",
    seoTitle: "Pip: AI enquiry assistant that replies to every customer",
    description: "Pip is an AI enquiry assistant for small businesses. Pip writes a friendly reply to every website enquiry in your voice, ready for you to check and send.",
    h1: "Meet Pip, the AI assistant who replies to every enquiry",
    lede: "Pip is an AI enquiry assistant. When someone gets in touch through your website, Pip writes a friendly reply in your voice, using only facts about your business, ready for you to check and send.",
    without: ["Enquiries sit unanswered while you're busy with customers", "You type the same answers to the same questions every week", "Late replies send people to the next business on Google"],
    with: ["A reply drafted for every enquiry from your website", "Answers that use your real services, prices and hours", "One click opens the reply in your email, ready to send"],
    steps: [
      { title: "An enquiry arrives", text: "Someone fills in the contact form on your website. It lands in your Enquiries inbox." },
      { title: "Pip writes a reply", text: "Pip reads the message, checks your business notes and writes a warm reply that answers what they asked and suggests a next step." },
      { title: "You check and send", text: "Read it, change anything you like and send it from your own email. Nothing goes out until you do." },
    ],
    gets: ["A reply for every enquiry from your website", "Friendly, professional or short and sweet: you pick the tone", "Replies drafted on their own when new enquiries arrive", "A paste box for messages that came in elsewhere", "Opens in your email, ready to send"],
    example: {
      business: "Bright Spark Electrical, an electrician",
      askLabel: "The enquiry",
      ask: "Hi, do you fit EV chargers? I'm in Leeds. How soon could you come?",
      answerLabel: "Pip's draft",
      answer: ["Hi Sam, thanks for getting in touch! Yes, we fit home EV chargers across Leeds.", "To give you a price, could you send a photo of your fuse box and where you'd like the charger? We'll come back to you with a quote and our next free dates."],
    },
    goodFor: ["Trades and home services", "Salons, clinics and studios", "Anyone who gets enquiries through their website"],
    notYet: ["Pip doesn't send emails on Pip's own: you always send them", "Pip isn't connected to your email inbox yet, so paste in messages from elsewhere", "Like any AI, Pip can get things wrong, so read each reply first"],
    faq: [
      { q: "What does Pip do?", a: "Pip writes replies to the enquiries people send through your website, in your voice and using only facts from your business notes, ready for you to check and send." },
      { q: "Does Pip send replies automatically?", a: "No. Pip can draft a reply on Pip's own when a new enquiry arrives, but you always read it and send it yourself." },
      { q: "Can Pip answer messages from email, Facebook or WhatsApp?", a: "Not directly yet. You can paste any message into Pip's desk and get a reply to copy back." },
      { q: "How does Pip know about my business?", a: "From your website and your business notes. The more you add, the better Pip's answers get. Pip won't make up prices or times." },
      { q: "Which plan includes Pip?", a: "Pip is part of the AI team, which comes with the Business plan. You can build your website free first." },
    ],
    where: "Enquiries and Pip's desk in the AI team",
    related: ["dot", "millie", "bruno"],
  },
  {
    id: "bruno", slug: "bruno", role: "AI operations assistant",
    seoTitle: "Bruno: AI operations assistant that runs your follow-ups",
    description: "Bruno is an AI operations assistant for small businesses. Bruno runs your workflows, so follow-ups, tags and confirmations happen on their own, every time.",
    h1: "Meet Bruno, the AI teammate who keeps everything running",
    lede: "Bruno is an AI operations assistant. Bruno runs your workflows: simple when-this-then-that rules that confirm bookings, tag customers, publish reviews and send updates to the tools you already use, every time, without you lifting a finger.",
    without: ["Follow-ups slip when the day gets busy", "You copy the same details into three different places", "New bookings wait for you to confirm them"],
    with: ["Simple rules that run every time something happens", "Customers tagged and moved along as they go", "Updates sent to Slack, Discord, Zapier or Make"],
    steps: [
      { title: "Pick what starts it", text: "Someone sends an enquiry, books, leaves a review, joins your email list or RSVPs to an event." },
      { title: "Pick what Bruno does", text: "Tag the contact, move them to a stage, confirm the booking, publish the review or send it to another tool." },
      { title: "Bruno takes it from there", text: "Every time it happens, Bruno runs the steps and you can see what ran and when." },
    ],
    gets: ["Workflows that run on their own", "Booking confirmations and review publishing", "Contacts tagged and moved through your stages", "Connections to Slack, Discord, Zapier and Make", "Ready-to-book jobs handed over from Dot"],
    example: {
      business: "The Little Bake House, a café",
      askLabel: "The workflow",
      ask: "When someone books a table",
      answerLabel: "Bruno does this",
      answer: ["1. Confirms the booking", "2. Tags them \"Table booking\"", "3. Posts the details in your team's Slack channel"],
    },
    goodFor: ["Businesses that take bookings", "Owners juggling several tools", "Teams who want fewer manual steps"],
    notYet: ["Bruno doesn't add bookings to Google or Outlook calendars yet", "Workflows start from things that happen on your Ghozio website"],
    faq: [
      { q: "What does Bruno do?", a: "Bruno runs your workflows: rules that do something every time something happens on your website, like confirming a booking or tagging a new customer." },
      { q: "Do I need to know how to code?", a: "No. You pick what starts the workflow and what should happen from simple lists." },
      { q: "Can Bruno connect to other apps?", a: "Yes, through a webhook. That works with Slack, Discord, Zapier, Make and many other tools." },
      { q: "How do Bruno and Dot work together?", a: "When Dot has a customer's name, postcode and what they need, she can hand a one-line summary to Bruno so the job is ready to book in." },
      { q: "Which plan includes Bruno?", a: "Bruno is part of the AI team, which comes with the Business plan." },
    ],
    where: "Workflows in the app",
    related: ["dot", "pip", "penny"],
  },
  {
    id: "millie", slug: "millie", role: "AI review reply assistant",
    seoTitle: "Millie: AI review reply assistant for small businesses",
    description: "Millie is an AI review reply assistant. Millie writes a caring public reply to every customer review, good or bad, ready for you to post in one click.",
    h1: "Meet Millie, the AI teammate who replies to every review",
    lede: "Millie is an AI review reply assistant. For every review your customers leave on your website, Millie writes a caring, personal public reply, including the tricky ones, ready for you to check and post.",
    without: ["Reviews go unanswered for weeks", "A bad review sits there with no reply for everyone to see", "You never know quite what to say"],
    with: ["A personal reply for every review", "Calm, gracious replies to unhappy customers", "Posted on your website in one click"],
    steps: [
      { title: "A customer leaves a review", text: "Reviews from your website land in your Reviews list." },
      { title: "Millie writes a reply", text: "Millie thanks them by name, mentions something they said and keeps it short. For unhappy reviews, Millie apologises without arguing and invites them to get in touch." },
      { title: "You post it", text: "Read it, change anything and post it on your website in one click." },
    ],
    gets: ["A thoughtful reply for every review", "Careful replies to negative reviews", "Replies drafted on their own when new reviews arrive", "One-click posting on your website", "Friendly, professional or short and sweet"],
    example: {
      business: "Fresh Cuts, a barber",
      askLabel: "The review",
      ask: "★★★★★ Best fade I've had in years, and Jay remembered how I like it. — Tom",
      answerLabel: "Millie's draft",
      answer: ["Thanks so much, Tom! Jay will be chuffed you noticed. We love having you in the chair. See you next time!"],
    },
    goodFor: ["Restaurants, cafés and shops", "Salons, barbers and beauty", "Any business that gets reviews"],
    notYet: ["Millie isn't connected to Google or Facebook reviews yet", "Millie never posts without you", "Like any AI, Millie can get things wrong, so read each reply first"],
    faq: [
      { q: "What does Millie do?", a: "Millie writes public replies to the reviews customers leave on your website, in a caring, personal tone, ready for you to post." },
      { q: "Can Millie reply to bad reviews?", a: "Yes. Millie apologises without arguing, never admits legal fault and invites the customer to get in touch directly, so you can put things right." },
      { q: "Does Millie reply to Google reviews?", a: "Not directly yet. Millie works with the reviews on your Ghozio website today." },
      { q: "Will replies sound like a robot?", a: "Millie uses the customer's first name and something specific they said, and keeps replies short, so each one feels personal." },
      { q: "Which plan includes Millie?", a: "Millie is part of the AI team, which comes with the Business plan." },
    ],
    where: "Reviews and Millie's desk in the AI team",
    related: ["pip", "dex", "penny"],
  },
  {
    id: "dex", slug: "dex", role: "AI SEO assistant",
    seoTitle: "Dex: AI SEO assistant that gets your business found on Google",
    description: "Dex is an AI SEO assistant for small businesses. Dex checks every page of your website and rewrites the titles and descriptions Google shows people.",
    h1: "Meet Dex, the AI SEO assistant who gets you found on Google",
    lede: "Dex is an AI SEO assistant. Dex checks every page of your website, finds the titles and descriptions that are missing, too long or too vague, and rewrites them so the right people see you on Google and click.",
    without: ["Pages called \"Home\" that tell Google nothing", "Search results that cut off half way", "No idea what to fix first"],
    with: ["Every page checked in one go", "Titles and descriptions written for people and Google", "Fixes applied to your website for you"],
    steps: [
      { title: "Pick your website", text: "Dex reads every page: the title, the description and what the page is about." },
      { title: "Dex finds what to fix", text: "Missing, too long, too short or too vague. Each page gets a clear score and a reason." },
      { title: "Apply the fixes", text: "Dex rewrites each one, naming what you offer and where. Check them and apply them to your website." },
    ],
    gets: ["A check of every page on your website", "Page titles of the right length, with your business name", "Descriptions that say what you offer and where", "A preview of how each page looks in Google", "Fixes applied for you on Ghozio websites"],
    example: {
      business: "Spotless Cleaning, a cleaning company",
      askLabel: "Before",
      ask: "Home",
      answerLabel: "Dex's rewrite",
      answer: ["Title: Home and end of tenancy cleaning in Bristol | Spotless Cleaning", "Description: Friendly, insured cleaners for homes and end of tenancy cleans across Bristol. Get a free quote today."],
    },
    goodFor: ["Local businesses that want more calls", "New websites with no search traffic yet", "Anyone whose pages are called \"Home\""],
    notYet: ["Nobody can promise a place on Google, and Dex doesn't", "Dex doesn't manage your Google Business Profile yet", "Dex can only apply fixes to websites built with Ghozio"],
    faq: [
      { q: "What does Dex do?", a: "Dex checks the titles and descriptions on every page of your website and rewrites them so search engines understand each page and people want to click." },
      { q: "Will Dex get me to the top of Google?", a: "No one can promise that. Clear titles and descriptions are one of the basics that help, and Dex gets them right on every page." },
      { q: "What is a page title and description?", a: "They are the blue headline and the short text under it that Google shows in search results. They're often the first thing a customer reads about you." },
      { q: "Can Dex fix a website I didn't build with Ghozio?", a: "Dex can suggest better titles and descriptions for you to copy in. Applying them in one click works on websites built with Ghozio." },
      { q: "Which plan includes Dex?", a: "Dex is part of the AI team, which comes with the Business plan." },
    ],
    where: "Dex's desk in the AI team",
    related: ["scout", "ace", "caspa"],
  },
  {
    id: "ziggy", slug: "ziggy", role: "AI social media manager",
    seoTitle: "Ziggy: your AI social media manager",
    description: "Ziggy is your AI social media manager. He learns your brand from your website, then writes captions and designs a week of posts, carousels and short videos.",
    h1: "Ziggy, your AI social media manager",
    lede: "Ziggy runs your business's social media without you staring at a blank screen or wrestling with design tools. Add your website once and Ziggy learns your brand colours, logo, photos, services and real customer reviews. Every week, Ziggy writes scroll-stopping captions and creates branded graphics, carousels and short videos, or turns photos from your phone into polished posts. When a week runs out he plans the next one by himself, and each day's post is ready to go up with one tap. Tell Ziggy how each post did and he plans more of what works.",
    without: ["Staring at a blank screen every morning", "Posts that look nothing like your brand", "Weeks go by without posting at all"],
    with: ["A whole week of content in one click", "Designs in your colours, with your photos", "Captions, hooks and hashtags written for you"],
    steps: [
      { title: "Ziggy learns your brand", text: "Your colours, logo, photos and what you sell, straight from your website." },
      { title: "He plans every week", text: "Ziggy plans and designs a week of posts, carousels, stories and short videos by himself, each with a caption." },
      { title: "Post with one tap, then learn", text: "Each day's post is ready: tap Post it on your phone and pick the app. Add the likes and comments after, and Ziggy plans more of what works." },
    ],
    gets: ["A fresh week planned for you, every week", "Posts, carousels, stories and short videos", "Designs in your brand colours and photos", "Captions, hooks and hashtags for each one", "Posts made from your own phone photos", "Real customer reviews turned into posts", "Today's post ready to go up with one tap, and a record of what worked", "Fresh ideas and trends when you ask"],
    example: {
      business: "Happy Paws, a dog groomer",
      askLabel: "Monday's post",
      ask: "Carousel: 3 signs your dog needs a groom",
      answerLabel: "Ziggy's caption",
      answer: ["Matted ears, long nails, that \"wet dog\" smell even when dry? 🐾 Swipe for the 3 signs it's time for a pamper. Book a groom from the link in our bio."],
    },
    goodFor: ["Cafés, shops and restaurants", "Salons, gyms and studios", "Anyone who means to post more"],
    notYet: ["Coming soon: posting straight to your Instagram and Facebook. For now you post each one yourself with one tap from your phone", "Coming soon: reading your likes, comments and shares automatically. For now you type them in after posting", "Reviews come from the Reviews app on your website, once you've approved them", "Like any AI, he can get things wrong, so check before you post"],
    faq: [
      { q: "What does Ziggy do?", a: "Ziggy designs social media content for your business: posts, carousels, stories and short videos, in your brand, with captions and hashtags." },
      { q: "Does Ziggy post for me?", a: "Not yet. Ziggy gets each day's post ready, and on your phone one tap opens Instagram, Facebook or TikTok with it and the caption copied. Posting for you is coming soon." },
      { q: "Can Ziggy use my own photos?", a: "Yes. Add photos from your phone, say what's in them, and Ziggy turns any of them into a post in your brand." },
      { q: "How does Ziggy get smarter?", a: "After you post, add the likes, comments and shares. Once there are a few results, Ziggy shows you which formats and posts did best and plans more like them." },
      { q: "Will it look like my brand?", a: "Yes. Ziggy uses the colours, logo and photos from your website, so everything looks like it came from you." },
      { q: "Can Ziggy make videos?", a: "Yes. He makes short videos from your photos and words, right in your browser, ready to download." },
      { q: "Which plan includes Ziggy?", a: "Ziggy is part of the AI team, which comes with the Business plan." },
    ],
    where: "Ziggy's studio in the AI team",
    related: ["ace", "penny", "scout"],
  },
  {
    id: "scout", slug: "scout", role: "AI competitor research assistant",
    seoTitle: "Scout: AI competitor research for small businesses",
    description: "Scout is an AI competitor research assistant. Scout reads up to 3 competitor websites, compares them with yours and shows you where you can stand out.",
    h1: "Meet Scout, the AI teammate who watches your competitors",
    lede: "Scout is an AI competitor research assistant. Give Scout up to three competitor websites and Scout compares what they offer, how they talk and how they price with your business, then shows you where you can stand out.",
    without: ["Guessing what other businesses nearby charge", "Hours spent clicking through competitors' websites", "Sounding the same as everyone else"],
    with: ["Up to three competitors compared in minutes", "A fair, side-by-side view of how you stack up", "Things you can do this week to stand out"],
    steps: [
      { title: "Add up to three websites", text: "Paste the web addresses of the competitors you want to compare yourself with." },
      { title: "Scout reads them", text: "Their services, prices, offers and how they describe themselves, compared with your business." },
      { title: "See where you can win", text: "Clear strengths, gaps and ideas you can act on this week." },
    ],
    gets: ["Up to three competitors compared at once", "Their services, prices and offers side by side", "What makes you different, in plain words", "Ideas you can act on this week", "Fair comparisons, never insults"],
    example: {
      business: "Fresh Cuts, a barber",
      askLabel: "Scout spotted",
      ask: "None of the three barbers nearby takes online bookings after 6pm.",
      answerLabel: "Scout suggests",
      answer: ["Add your late Thursday slots to your booking page and say \"Open till 8 on Thursdays\" at the top of your home page."],
    },
    goodFor: ["New businesses checking the market", "Owners setting or reviewing prices", "Anyone in a busy local market"],
    notYet: ["Scout checks when you ask, and doesn't track competitors over time yet", "Scout can only read websites that are public", "Like any AI, Scout can get things wrong, so double-check prices"],
    faq: [
      { q: "What does Scout do?", a: "Scout reads up to three competitor websites, compares them with your business and shows you where you can stand out." },
      { q: "Is competitor research like this allowed?", a: "Yes. Scout only reads public websites, the same pages any customer can see." },
      { q: "Does Scout watch competitors all the time?", a: "Not yet. Scout checks whenever you ask, so you can run it again whenever you like." },
      { q: "Will Scout say bad things about competitors?", a: "No. Scout compares businesses fairly and turns every finding into something you can do." },
      { q: "Which plan includes Scout?", a: "Scout is part of the AI team, which comes with the Business plan." },
    ],
    where: "Scout's desk in the AI team",
    related: ["dex", "ace", "ziggy"],
  },
  {
    id: "dot", slug: "dot", role: "AI receptionist",
    seoTitle: "Dot: AI receptionist that texts back missed calls",
    description: "Dot is an AI receptionist for small businesses. She drafts the text back to every missed call, asks the right questions and sums up the job for you.",
    h1: "Meet Dot, the AI receptionist who never misses a customer",
    lede: "Dot is an AI receptionist. When you miss a call or a message, she drafts a quick, friendly text back using what your website says, asks for their name, postcode and what they need, and sums up the job, ready for you to approve.",
    without: ["Missed calls while you're on a job", "Callers who don't leave a message and try someone else", "Scraps of paper with half a phone number"],
    with: ["A text back drafted for every missed call", "The right few questions asked every time", "A one-line summary of every job"],
    steps: [
      { title: "You miss a call or a text", text: "Paste the customer's message into Dot's desk, or tell her you missed a call." },
      { title: "Dot drafts the reply", text: "Short and friendly, with different words for in hours and after hours. She answers from your website and asks what's missing." },
      { title: "You approve it", text: "Check the text and the lead summary. Dot can pass ready jobs to Bruno to book in." },
    ],
    gets: ["Text-back drafts for missed calls and messages", "Your opening hours, with in-hours and after-hours replies", "Your own questions, asked every time", "A one-line lead summary for each job", "Jobs handed to Bruno, ready to book"],
    example: {
      business: "Flow Right Plumbing, a plumber",
      askLabel: "The customer texts",
      ask: "Hi, my boiler's making a banging noise. Can someone take a look?",
      answerLabel: "Dot's draft",
      answer: ["Hi, thanks for texting Flow Right Plumbing! Sorry to hear that. What's your name and postcode? We'll get back to you with a time."],
    },
    goodFor: ["Plumbers, electricians and trades", "Mobile and one-person businesses", "Anyone who can't always pick up"],
    notYet: ["No phone line or text messaging is connected yet, so you copy and send her drafts", "Automatic text-back within seconds is coming soon", "Dot never promises a time or price that isn't on your website"],
    faq: [
      { q: "What does Dot do?", a: "Dot drafts the text back to customers whose calls or messages you missed. She answers from your website, asks for the details you need and sums up the job." },
      { q: "Does Dot answer my phone?", a: "Not yet. No phone line is connected today. You paste in the message or tell her you missed a call, and she drafts the reply for you to send." },
      { q: "Will Dot make promises I can't keep?", a: "No. Dot only uses facts from your website and business notes, and never promises a time or price that isn't there." },
      { q: "Can I change what Dot asks?", a: "Yes. Set your opening hours, your in-hours and after-hours messages and the two or three questions she asks." },
      { q: "Which plan includes Dot?", a: "Dot is part of the AI team, which comes with the Business plan." },
    ],
    where: "Dot's desk in the AI team",
    related: ["pip", "bruno", "millie"],
  },
  {
    id: "ace", slug: "ace", role: "AI marketing assistant",
    seoTitle: "Ace: AI marketing assistant for local businesses",
    description: "Ace is an AI marketing assistant for small businesses. He tracks competitors, gets you found on Google and locally, wins you reviews and writes Google ads.",
    h1: "Meet Ace, the AI teammate who looks after your marketing",
    lede: "Ace is your marketing guy. He compares you with your competitors, checks what Google sees, shows you what's missing for local search, helps you win more five-star reviews and writes your Google ads, all from what your website says and all on one page.",
    without: ["Not knowing what your competitors offer", "Missing from Google when people nearby search", "Too few reviews, and ads that don't say what you offer"],
    with: ["A clear comparison with up to 3 competitors", "A local search checklist with one-tap fixes", "A ready-to-send message for reviews, and Google ads with keywords"],
    steps: [
      { title: "Open Ace's page", text: "See your competitors, Google, local search, reviews and Google ads at a glance, each with a tick or something to do." },
      { title: "Fix what's missing", text: "Ace shows you the next thing to do and takes you straight to where you fix it." },
      { title: "Let Ace do the writing", text: "Competitor reports, better Google titles, a message asking for reviews and your Google ads, ready to use." },
    ],
    gets: ["A comparison with up to 3 competitors, and where you can stand out", "Better Google titles and descriptions for every page", "A local search checklist and Google Business Profile steps", "A message asking happy customers for a review", "Google search ads with keywords and a budget plan"],
    example: {
      business: "Bright Spark Electrical, an electrician",
      askLabel: "Google headline",
      ask: "EV Charger Fitting in Leeds",
      answerLabel: "Ace's description",
      answer: ["Approved home EV charger installs across Leeds. Clear, fixed quotes. Book your free survey today."],
    },
    goodFor: ["Local businesses that want more customers nearby", "Owners without time for marketing", "Anyone starting with Google ads"],
    notYet: ["Ace doesn't connect to Google Business Profile or Google Ads yet: you copy things in yourself", "Results depend on your business and nobody can guarantee rankings", "Like any AI, he can get things wrong, so check before you publish or spend"],
    faq: [
      { q: "What does Ace do?", a: "Ace looks after your marketing: he compares you with competitors, improves what Google sees, checks your local search basics, helps you get more reviews and writes your Google ads." },
      { q: "Does Ace spend my money?", a: "No. Ace writes the ads and the plan. You copy them into Google Ads and decide what to spend." },
      { q: "Can Ace update my Google Business Profile?", a: "Not yet. Ace shows you how to set it up and what to add. Connecting it to Ghozio is coming soon." },
      { q: "How does Ace get me more reviews?", a: "He writes a friendly message, with a link to leave a review on your website, that you can send to happy customers by text, WhatsApp or email." },
      { q: "Which plan includes Ace?", a: "Ace is part of the AI team, which comes with the Business plan." },
    ],
    where: "Ace's desk in the AI team",
    related: ["ziggy", "dex", "scout"],
  },
  {
    id: "penny", slug: "penny", role: "AI email marketing assistant",
    seoTitle: "Penny: AI email marketing assistant for small businesses",
    description: "Penny is an AI email marketing assistant. She writes newsletters, offers and automatic email series people open, with subject lines and a spam check.",
    h1: "Meet Penny, the AI teammate who writes your emails",
    lede: "Penny is an AI email marketing assistant. She writes newsletters, offers and invites people actually open, and sets up automatic emails that welcome new subscribers, thank customers and win back the ones you haven't seen for a while.",
    without: ["An email list you never get round to emailing", "Subject lines nobody opens", "Customers who drift away without a word"],
    with: ["A newsletter, offer or invite written in minutes", "Welcome, thank-you and win-back series ready to go", "Subject lines, preview text and a spam check"],
    steps: [
      { title: "Pick an email or a series", text: "A newsletter, an offer, an event invite, big news, or a series that sends itself." },
      { title: "Penny writes it", text: "One idea per email, short paragraphs and one clear call to action, in your voice, with a subject line and preview text." },
      { title: "Paste it into your email tool", text: "Copy it into Mailchimp, Brevo, Kit or whatever you use, and send it when you're happy." },
    ],
    gets: ["Newsletters, offers, invites and big news emails", "Welcome, thank-you and win-back email series", "Subject lines under 50 characters", "Preview text that adds to the subject", "A spam check before you send"],
    example: {
      business: "The Little Bake House, a café",
      askLabel: "Subject line",
      ask: "Your first coffee's on us ☕",
      answerLabel: "Penny's preview text",
      answer: ["Welcome to The Little Bake House. Show this email at the counter this week."],
    },
    goodFor: ["Cafés, shops and salons", "Businesses with an email list", "Anyone who wants more repeat customers"],
    notYet: ["Penny doesn't send emails yet: you paste them into your email tool", "Like any AI, she can get things wrong, so read before you send"],
    faq: [
      { q: "What does Penny do?", a: "Penny writes marketing emails for your business: newsletters, offers, invites and automatic series, with subject lines, preview text and a spam check." },
      { q: "Does Penny send the emails?", a: "Not yet. You copy each email into the email tool you already use, like Mailchimp, Brevo or Kit, and send it from there." },
      { q: "What is a win-back email?", a: "An email to customers you haven't seen for a while, with a friendly reason to come back." },
      { q: "Will my emails land in spam?", a: "Penny checks for the words and habits that often trigger spam filters, like ALL CAPS and too many exclamation marks, before you send." },
      { q: "Which plan includes Penny?", a: "Penny is part of the AI team, which comes with the Business plan." },
    ],
    where: "Penny's desk in the AI team",
    related: ["ziggy", "millie", "bruno"],
  },
];

export const TEAM_PAGES: TeamPage[] = PAGES.map((p) => ({ ...p, updated: UPDATED }));

export const teamPage = (slug: string) => TEAM_PAGES.find((p) => p.slug === slug);
export const teamPageFor = (id: MemberId) => TEAM_PAGES.find((p) => p.id === id)!;
export const teamPath = (id: MemberId) => `/ai-team/${teamPageFor(id).slug}`;

/** Ghozio first, then the team in their usual order. */
export const TEAM_ORDER: Member[] = [CASPA, ...TEAM];

export const TEAM_HUB = {
  title: "Your AI team: AI employees for small businesses",
  description: "Meet Ghozio and nine AI employees who reply to enquiries and reviews, write posts, ads and emails, text back missed calls and get you found on Google.",
};
