// The flagship collection: complete, ready-to-launch business websites in the styles that the
// best-selling website themes have proved people love: the corporate all-rounder with a phone
// strip, the agency portfolio with a giant footer, the dark restaurant with a centred logo, the
// builder with bold blocks, the calm spa, the clinic, the shop. Every one is our own design and
// is put together differently: its own top bar, footer, buttons, cards, headings and sections.

import type { FontKey, Kit, Theme } from "./schema";
import type { Look } from "./industries";
import type { Template } from "./templates";
import { CATEGORY } from "./templates-modern";

type Hero = Template["hero"];

function f(
  id: string, name: string, industry: string, style: string, look: Look, hero: Hero, motion: Theme["motion"],
  [primary, background, text]: [string, string, string], fonts: [FontKey, FontKey], radius: Theme["radius"],
  pages: string[], location: string, tags: string[], headline: string, intro: string,
  kit: Kit, sections: { features: Template["features"]; proof: Template["proof"]; home?: Template["home"] },
): Template {
  return {
    id, name, industry, category: CATEGORY[industry], style, look, palette: { primary, background, text }, fonts, radius, hero, pages, location,
    tags: [...tags, "flagship"], motion, copy: [headline, intro], kit, ...sections,
  };
}

export const PREMIUM_TEMPLATES: Template[] = [
  f("meridian", "Meridian Advisory", "consultant", "Corporate all-rounder with phone strip", "editorial", "split", "lively", ["#1d4ed8", "#ffffff", "#0f172a"], ["inter-tight", "inter"], "sm",
    ["services", "about", "team", "testimonials", "contact"], "Leeds", ["corporate", "business", "consulting", "multipurpose"],
    "Clear advice for businesses that want to grow", "Strategy, finance and operations support for owner-run companies. We work alongside you, in plain English, until the numbers move.",
    { mood: "clean", header: "utility", footer: "columns", buttons: "sharp", cards: "bordered", headings: "normal" }, { features: "cards", proof: "spotlight", home: ["services", "stats", "about", "testimonials"] }),

  f("northlight", "Northlight Studio", "agency", "Agency portfolio with giant footer", "editorial", "centered", "cinematic", ["#ff5b2e", "#f4f1ea", "#141414"], ["instrument-sans", "instrument-sans"], "none",
    ["portfolio", "services", "about", "contact"], "London", ["agency", "portfolio", "branding", "creative"],
    "We make brands people remember", "Identity, websites and campaigns for ambitious independents. Small senior team, no account managers, work that earns attention.",
    { mood: "clean", header: "minimal", footer: "giant", buttons: "outline", cards: "flat", headings: "light" }, { features: "bento", proof: "spotlight", home: ["gallery", "services", "testimonials"] }),

  f("saffron-table", "Saffron Table", "restaurant", "Dark dining room with centred logo", "editorial", "zoom", "cinematic", ["#c9a15a", "#100e0c", "#efe7da"], ["bodoni-moda", "manrope"], "none",
    ["menu", "about", "contact"], "Birmingham", ["restaurant", "fine dining", "indian", "dark", "gold"],
    "Spice, smoke and a table worth dressing up for", "Modern Indian cooking from a charcoal tandoor and a spice room that changes with the seasons. Dinner Tuesday to Saturday.",
    { mood: "dark", header: "centered", footer: "centered", buttons: "sharp", cards: "flat", headings: "light" }, { features: "list", proof: "spotlight", home: ["about", "gallery", "testimonials"] }),

  f("harbour-house", "Harbour House", "hotel", "Boutique hotel with split logo bar", "editorial", "split", "cinematic", ["#2f5d73", "#f6f2ea", "#1d2427"], ["newsreader", "figtree"], "sm",
    ["services", "portfolio", "about", "contact"], "St Ives", ["hotel", "boutique", "seaside", "rooms"],
    "Twelve rooms, one harbour, no rush", "A small hotel on the water's edge with sea-view rooms, a proper breakfast and a bar that knows its gin. Book direct for the best rate.",
    { mood: "clean", header: "split", footer: "giant", buttons: "outline", cards: "bordered", headings: "light" }, { features: "cards", proof: "cards", home: ["about", "gallery", "services", "testimonials"] }),

  f("barrister-row", "Barrister Row", "law", "Traditional law firm with phone strip", "editorial", "editorial", "subtle", ["#7a1f2b", "#fbfaf7", "#1b1b1f"], ["libre-baskerville", "inter"], "none",
    ["services", "team", "about", "faq", "contact"], "Chester", ["law", "solicitors", "legal", "professional"],
    "Straight answers when it matters most", "Family, property and business law from solicitors who return your calls. Fixed fees wherever we can, and a first chat that costs nothing.",
    { mood: "clean", header: "utility", footer: "light", buttons: "sharp", cards: "bordered", headings: "light" }, { features: "list", proof: "cards", home: ["services", "about", "testimonials", "faq"] }),

  f("ironclad", "Ironclad Build", "builder", "Bold construction blocks", "bold", "image-bg", "lively", ["#f5b301", "#ffffff", "#111111"], ["unbounded", "inter"], "none",
    ["services", "portfolio", "about", "contact"], "Sheffield", ["construction", "builder", "extensions", "bold"],
    "Extensions, renovations and new builds done right", "A family-run building firm with our own trades, our own scaffold and a site manager who actually picks up the phone.",
    { mood: "bold", header: "solid", footer: "band", buttons: "offset", cards: "bold", headings: "upper" }, { features: "cards", proof: "cards", home: ["services", "stats", "gallery", "testimonials"] }),

  f("pulse-club", "Pulse Club", "fitness", "High-energy gym with floating bar", "bold", "gradient", "cinematic", ["#c6ff3d", "#0b0b0d", "#f2f2f2"], ["sora", "inter"], "lg",
    ["services", "pricing", "team", "contact"], "Glasgow", ["gym", "fitness", "classes", "neon"],
    "Train harder. Feel better. Come back tomorrow.", "Strength floor, conditioning classes and coaches who learn your name. Open 5am to 11pm, no contract, first week free.",
    { mood: "dark", header: "floating", footer: "band", buttons: "pill", cards: "raised", headings: "upper" }, { features: "bento", proof: "spotlight", home: ["services", "stats", "pricing", "testimonials"] }),

  f("still-water", "Still Water Spa", "beauty", "Calm spa with soft floating bar", "soft", "split", "subtle", ["#7d9a8c", "#f7f5f0", "#2a302c"], ["cormorant", "figtree"], "lg",
    ["services", "pricing", "about", "contact"], "Harrogate", ["spa", "massage", "wellness", "calm"],
    "Breathe out. We've got the rest.", "Massage, facials and quiet time in a light-filled treatment house. Unhurried appointments, warm towels and tea afterwards.",
    { mood: "clean", header: "floating", footer: "centered", buttons: "pill", cards: "raised", headings: "light" }, { features: "cards", proof: "cards", home: ["about", "services", "pricing", "testimonials"] }),

  f("keystone-estates", "Keystone Estates", "property", "Estate agent with listings feel", "soft", "split", "lively", ["#0f766e", "#ffffff", "#132a28"], ["plus-jakarta", "inter"], "md",
    ["services", "about", "testimonials", "contact"], "Reading", ["estate agent", "property", "lettings", "sales"],
    "Selling homes the honest way", "Sales and lettings from local agents who price properly, photograph beautifully and keep you posted every step of the way.",
    { mood: "clean", header: "classic", footer: "light", buttons: "soft", cards: "raised", headings: "normal" }, { features: "cards", proof: "spotlight", home: ["services", "stats", "testimonials", "about"] }),

  f("quiet-frame", "Quiet Frame Studio", "photographer", "Minimal photographer portfolio", "editorial", "editorial", "cinematic", ["#111111", "#ffffff", "#111111"], ["geist", "geist"], "none",
    ["portfolio", "pricing", "about", "contact"], "Bath", ["photographer", "portfolio", "weddings", "minimal", "black and white"],
    "Quiet pictures of loud days", "Wedding and portrait photography that feels like you on a good day. Natural light, no stiff poses, and a gallery you'll actually print.",
    { mood: "clean", header: "split", footer: "minimal", buttons: "outline", cards: "bordered", headings: "light" }, { features: "list", proof: "spotlight", home: ["gallery", "about", "testimonials"] }),

  f("brightside-dental", "Brightside Dental", "dental", "Friendly clinic with phone strip", "soft", "centered", "lively", ["#0ea5e9", "#ffffff", "#0b2540"], ["figtree", "figtree"], "lg",
    ["services", "pricing", "team", "faq", "contact"], "Norwich", ["dentist", "clinic", "family", "nervous patients"],
    "The dentist you won't mind visiting", "Check-ups, hygiene and smile treatments for the whole family, with extra time for nervous patients and evening appointments every week.",
    { mood: "clean", header: "utility", footer: "light", buttons: "soft", cards: "raised", headings: "normal" }, { features: "cards", proof: "cards", home: ["services", "about", "testimonials", "faq"] }),

  f("little-acorns", "Little Acorns", "nursery", "Playful nursery with bold cards", "soft", "split", "lively", ["#f97316", "#fffaf2", "#2b2118"], ["bricolage", "figtree"], "lg",
    ["services", "about", "faq", "contact"], "Cheltenham", ["nursery", "childcare", "early years", "playful"],
    "Big days out for little explorers", "A nature-loving nursery for ages one to five, with a forest garden, home-cooked meals and keyworkers who send photos every day.",
    { mood: "bold", header: "floating", footer: "light", buttons: "offset", cards: "bold", headings: "normal" }, { features: "bento", proof: "cards", home: ["about", "services", "gallery", "faq"] }),

  f("gather-and-vow", "Gather & Vow", "venue", "Romantic wedding venue", "editorial", "zoom", "cinematic", ["#9b6b55", "#f8f3ee", "#2c221d"], ["bodoni-moda", "instrument-sans"], "none",
    ["services", "portfolio", "pricing", "contact"], "Cotswolds", ["wedding venue", "barn", "events", "romantic"],
    "A barn, a meadow and the best day of your life", "An exclusive-use wedding venue with a restored stone barn, candlelit courtyard and rooms for forty guests. One wedding a day, always.",
    { mood: "clean", header: "centered", footer: "giant", buttons: "outline", cards: "bordered", headings: "light" }, { features: "list", proof: "spotlight", home: ["about", "gallery", "pricing", "testimonials"] }),

  f("open-hands", "Open Hands", "charity", "Warm charity with call-to-action band", "soft", "split", "lively", ["#e11d48", "#fffdfa", "#1f1a1c"], ["outfit", "inter"], "md",
    ["services", "about", "faq", "contact"], "Bristol", ["charity", "community", "volunteering", "donate"],
    "Nobody in our city should face winter alone", "Hot meals, warm clothes and a friendly face for people who need them most. Run by volunteers, funded by neighbours like you.",
    { mood: "bold", header: "classic", footer: "band", buttons: "pill", cards: "raised", headings: "normal" }, { features: "cards", proof: "spotlight", home: ["stats", "about", "services", "testimonials"] }),

  f("daily-grind", "Daily Grind", "cafe", "Chunky retro café", "bold", "centered", "lively", ["#e4572e", "#fff4e0", "#2a1a12"], ["bricolage", "inter"], "md",
    [], "Brighton", ["cafe", "coffee", "brunch", "retro", "one page"],
    "Strong coffee, big brunches, good chat", "Speciality coffee roasted down the road, stacked pancakes until 3pm and a corner table with your name on it. Dogs very welcome.",
    { mood: "bold", header: "split", footer: "centered", buttons: "offset", cards: "bold", headings: "upper" }, { features: "bento", proof: "cards", home: ["services", "gallery", "testimonials"] }),

  f("sharp-and-co", "Sharp & Co", "barber", "Dark barbershop with giant footer", "bold", "zoom", "cinematic", ["#d4af37", "#0d0d0d", "#f5f5f5"], ["unbounded", "figtree"], "none",
    ["services", "about", "team", "contact"], "Newcastle", ["barber", "grooming", "fades", "dark"],
    "Sharp cuts. Hot towels. No small talk unless you want it.", "Skin fades, beard sculpts and traditional wet shaves from barbers who take their time. Book online or walk in before noon.",
    { mood: "dark", header: "solid", footer: "giant", buttons: "sharp", cards: "bold", headings: "upper" }, { features: "list", proof: "spotlight", home: ["services", "pricing", "gallery", "testimonials"] }),

  f("autohaus", "Autohaus Motors", "garage", "Garage with phone strip and service band", "bold", "gradient", "lively", ["#dc2626", "#ffffff", "#111827"], ["inter-tight", "figtree"], "sm",
    ["services", "pricing", "faq", "contact"], "Coventry", ["garage", "mot", "servicing", "repairs"],
    "MOTs and servicing without the runaround", "Main-dealer standards at an independent price. Free collection within five miles, a courtesy car and a video of every inspection.",
    { mood: "bold", header: "utility", footer: "band", buttons: "sharp", cards: "bordered", headings: "upper" }, { features: "cards", proof: "cards", home: ["services", "stats", "pricing", "faq"] }),

  f("launchpad", "Launchpad", "tech", "Modern software launch", "soft", "gradient", "cinematic", ["#6d28d9", "#fbfaff", "#17122b"], ["plus-jakarta", "figtree"], "lg",
    ["services", "pricing", "faq", "contact"], "Manchester", ["software", "app", "saas", "startup"],
    "The simple way to run your bookings", "One calendar for every staff member, reminders that cut no-shows and payments taken up front. Set up in an afternoon, loved for years.",
    { mood: "dark", header: "classic", footer: "columns", buttons: "soft", cards: "raised", headings: "normal" }, { features: "bento", proof: "spotlight", home: ["services", "stats", "pricing", "faq"] }),

  f("fresh-fold", "Fresh Fold Cleaning", "cleaning", "Trusted cleaners with phone strip", "soft", "editorial", "subtle", ["#14b8a6", "#ffffff", "#123332"], ["outfit", "figtree"], "lg",
    ["services", "pricing", "faq", "contact"], "Milton Keynes", ["cleaning", "domestic", "end of tenancy", "trusted"],
    "Come home to a spotless house", "Regular, deep and end-of-tenancy cleans from vetted, insured cleaners who bring everything. Same cleaner every visit, cancel any time.",
    { mood: "clean", header: "utility", footer: "centered", buttons: "pill", cards: "raised", headings: "light" }, { features: "list", proof: "cards", home: ["services", "pricing", "testimonials", "faq"] }),

  f("atlas-ledger", "Atlas Ledger", "accountant", "Calm accountants with light footer", "editorial", "editorial", "subtle", ["#334155", "#f8fafc", "#0f172a"], ["newsreader", "inter"], "sm",
    ["services", "pricing", "about", "faq", "contact"], "Cambridge", ["accountant", "bookkeeping", "tax", "small business"],
    "Your numbers, sorted. Your evenings, back.", "Bookkeeping, payroll and tax returns for sole traders and small companies, on a fixed monthly fee with a named accountant who answers.",
    { mood: "clean", header: "classic", footer: "columns", buttons: "sharp", cards: "bordered", headings: "light" }, { features: "cards", proof: "spotlight", home: ["services", "pricing", "about", "faq"] }),

  f("wildflower-room", "The Wildflower Room", "florist", "Romantic florist with centred logo", "soft", "split", "lively", ["#be185d", "#fff7f9", "#2d1a22"], ["fraunces", "figtree"], "md",
    ["services", "portfolio", "about", "contact"], "York", ["florist", "flowers", "weddings", "romantic"],
    "Flowers that look freshly picked, because they are", "Seasonal bouquets, wedding flowers and weekly subscriptions grown on our own plot and in nearby gardens. Same-day delivery across the city.",
    { mood: "clean", header: "centered", footer: "light", buttons: "pill", cards: "flat", headings: "light" }, { features: "cards", proof: "cards", home: ["gallery", "services", "about", "testimonials"] }),

  f("tutor-lab", "Tutor Lab", "tutor", "Bright tuition with chunky cards", "bold", "centered", "lively", ["#2563eb", "#f5f8ff", "#0f1b3d"], ["plus-jakarta", "figtree"], "lg",
    ["services", "pricing", "team", "faq", "contact"], "Nottingham", ["tutor", "tuition", "gcse", "maths"],
    "Better grades, more confidence, less stress", "One-to-one maths, English and science tuition for ages 7 to 18, online or at home, with a progress report after every month.",
    { mood: "bold", header: "classic", footer: "band", buttons: "offset", cards: "bold", headings: "normal" }, { features: "cards", proof: "cards", home: ["services", "stats", "pricing", "faq"] }),

  f("copperpot", "Copperpot Plumbing", "plumber", "Emergency plumber with bold band", "bold", "split", "lively", ["#ea580c", "#ffffff", "#1c1917"], ["sora", "inter"], "md",
    ["services", "pricing", "faq", "contact"], "Derby", ["plumber", "heating", "boiler", "emergency"],
    "Leaks, boilers and bathrooms sorted fast", "Gas Safe engineers on call seven days a week. Upfront prices before we start, tidy work and a twelve-month guarantee on every job.",
    { mood: "bold", header: "solid", footer: "band", buttons: "sharp", cards: "raised", headings: "upper" }, { features: "cards", proof: "spotlight", home: ["services", "stats", "testimonials", "faq"] }),
  f("lockdown-rooms", "Lockdown Rooms", "escaperoom", "Neon escape rooms with floating bar", "bold", "zoom", "cinematic", ["#ff3d7f", "#0c0a14", "#f3eefc"], ["unbounded", "sora"], "md",
    ["services", "pricing", "faq", "contact"], "Leicester", ["escape room", "games", "parties", "team building", "neon"],
    "Sixty minutes. One door. Can you get out?", "Four themed escape rooms for two to eight players, built by set designers and full of puzzles you won't find online. Perfect for birthdays and team days.",
    { mood: "dark", header: "floating", footer: "giant", buttons: "pill", cards: "bold", headings: "upper" }, { features: "bento", proof: "spotlight", home: ["services", "pricing", "gallery", "faq"] }),

  f("forgeline", "Forgeline Engineering", "manufacturing", "Industrial with phone strip and blocks", "bold", "split", "subtle", ["#0369a1", "#f3f5f7", "#0b1220"], ["inter-tight", "inter"], "none",
    ["services", "about", "faq", "contact"], "Wolverhampton", ["manufacturing", "engineering", "cnc", "industrial", "b2b"],
    "Precision parts, made in Britain, delivered on time", "CNC machining, fabrication and assembly for OEMs and growing brands, from one-off prototypes to production runs of ten thousand.",
    { mood: "bold", header: "utility", footer: "columns", buttons: "sharp", cards: "bordered", headings: "upper" }, { features: "list", proof: "cards", home: ["services", "stats", "about", "faq"] }),

  f("hollow-oak-farm", "Hollow Oak Farm", "farm", "Family farm with split logo bar", "soft", "centered", "lively", ["#3f7d3a", "#f8faf4", "#17240f"], ["newsreader", "outfit"], "lg",
    ["services", "about", "contact"], "Herefordshire", ["farm", "farm shop", "local produce", "outdoor"],
    "Grown, raised and sold right here", "Grass-fed beef, free-range eggs and seasonal veg from our family farm, sold at the farm gate every Friday and Saturday and delivered to your door.",
    { mood: "clean", header: "split", footer: "light", buttons: "soft", cards: "raised", headings: "light" }, { features: "cards", proof: "spotlight", home: ["about", "services", "gallery", "testimonials"] }),

  f("edit-and-thread", "Edit & Thread", "stylist", "Fashion editorial with minimal menu", "editorial", "editorial", "cinematic", ["#a21caf", "#faf7f5", "#1a1418"], ["bodoni-moda", "geist"], "none",
    ["services", "pricing", "about", "contact"], "Edinburgh", ["personal stylist", "fashion", "wardrobe", "editorial"],
    "Get dressed in five minutes and love it", "Wardrobe edits, shopping sessions and occasion styling that work with your body, your budget and the life you actually lead.",
    { mood: "clean", header: "minimal", footer: "band", buttons: "outline", cards: "flat", headings: "light" }, { features: "list", proof: "spotlight", home: ["about", "services", "pricing", "testimonials"] }),

  f("sentinel-secure", "Sentinel Secure", "security", "Dark security firm with bold bar", "bold", "split", "lively", ["#22c55e", "#0a0f0c", "#e9f1ec"], ["space-grotesk", "inter"], "sm",
    ["services", "faq", "about", "contact"], "Liverpool", ["security", "cctv", "alarms", "guarding", "dark"],
    "Protected day and night, without the fuss", "CCTV, intruder alarms and monitored response for homes and businesses, installed by vetted engineers and watched around the clock.",
    { mood: "dark", header: "solid", footer: "minimal", buttons: "soft", cards: "raised", headings: "normal" }, { features: "cards", proof: "cards", home: ["services", "stats", "about", "faq"] }),
];
