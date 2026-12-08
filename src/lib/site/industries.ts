import type { FontKey, IconKey } from "./schema";
import { MORE_NICHES } from "./industries-more";
import { EXTRA_NICHES } from "./industries-extra";
import { BUSINESS_DIRECTORY, BUSINESS_TYPES } from "./business-directory";

export type Industry = {
  key: string;
  label: string;
  keywords: string[];
  noun: string; // used to build a default business name, e.g. "Landscapes"
  palette: { primary: string; background: string; surface: string; text: string };
  fonts: [FontKey, FontKey];
  eyebrow: string;
  headlines: string[];
  intro: string;
  services: { icon: IconKey; title: string; text: string }[];
  about: string;
  bullets: string[];
  stats: { value: string; label: string }[];
  testimonials: { quote: string; name: string; role: string }[];
  faq: { q: string; a: string }[];
  pricing?: { name: string; price: string; period: string; description: string; features: string[]; highlighted?: boolean }[];
  ctaHeading: string;
  ctaLabel: string;
  imageWords: string[];
  galleryTitle: string;
  /** Photo set in photos.ts (defaults to the key). */
  photos?: string;
  /** Hand-written section headings, so pages never fall back to generic "What we do" copy. */
  copy?: {
    services?: string; servicesSub?: string; servicesPage?: string; servicesHero?: string; servicesHeroSub?: string;
    aboutEyebrow?: string; aboutHeading?: string; proof?: string; faq?: string; ctaText?: string; secondaryCta?: string;
    contactText?: string; menu?: boolean;
  };
  hours?: string;
  /** Pages built when the brief doesn't ask for specific ones. */
  pages?: string[];
  /** Order of blocks on the home page after the hero. */
  home?: ("services" | "about" | "stats" | "testimonials" | "gallery" | "faq" | "pricing")[];
};

const BASE: Industry[] = [
  {
    key: "landscaping", photos: "garden", label: "Landscaping & gardens", noun: "Landscapes",
    keywords: ["landscap", "garden", "lawn", "tree surgeon", "horticult", "patio", "outdoor space"],
    palette: { primary: "#2f5d3a", background: "#fbf8f1", surface: "#f1ece0", text: "#1d2a20" }, fonts: ["fraunces", "dm-sans"],
    eyebrow: "Garden design & landscaping",
    headlines: ["Outdoor spaces, beautifully crafted", "Gardens designed to be lived in", "Transform your garden into your favourite room"],
    intro: "Bespoke garden design, build and maintenance for homeowners who want an outdoor space that feels considered, calm and completely their own.",
    services: [
      { icon: "leaf", title: "Garden design", text: "Considered layouts and planting plans tailored to how you live, from first sketch to final 3D visual." },
      { icon: "hammer", title: "Hard landscaping", text: "Natural stone patios, porcelain terraces, pathways, walls and steps built to last for decades." },
      { icon: "droplet", title: "Planting & lawns", text: "Mature planting schemes, new turf and irrigation that keep your garden thriving all year." },
      { icon: "sun", title: "Lighting & features", text: "Low-voltage lighting, water features and pergolas that extend your evenings outdoors." },
      { icon: "wrench", title: "Maintenance", text: "Seasonal care plans that keep every bed, border and lawn looking immaculate." },
      { icon: "award", title: "Commercial grounds", text: "Reliable grounds care for offices, developments and hospitality venues." },
    ],
    about: "We're a small team of designers and landscapers who believe a great garden starts with listening. Every project is led by the same experienced team from first visit to final planting, so nothing gets lost along the way.",
    bullets: ["Fully insured and accredited", "Dedicated project manager", "Clear, fixed-price quotes"],
    stats: [{ value: "Free", label: "Design consultation" }, { value: "3D", label: "Visuals before we build" }, { value: "Fixed", label: "Price quotes" }],
    testimonials: [
      { quote: "They completely transformed our garden. The design was thoughtful and the build quality is exceptional.", name: "Charlotte H.", role: "Garden redesign" },
      { quote: "Professional from the first visit to the final clean-up. We use our garden every single day now.", name: "Mark & Lucy B.", role: "Patio and planting" },
      { quote: "Reliable, tidy and genuinely creative. I'd recommend them without hesitation.", name: "David R.", role: "Maintenance client" },
    ],
    faq: [
      { q: "How much does a new garden cost?", a: "Every garden is different. After a free consultation we provide a detailed, fixed-price quote with no hidden extras." },
      { q: "How long does a typical project take?", a: "Most garden builds take between two and six weeks depending on size and complexity." },
      { q: "Do you offer ongoing maintenance?", a: "Yes. We offer flexible weekly, fortnightly and seasonal maintenance plans." },
    ],
    ctaHeading: "Let's create a garden you'll love",
    ctaLabel: "Get a free quote",
    imageWords: ["garden", "landscape", "patio", "plants"], galleryTitle: "Recent projects",
  },
  {
    key: "restaurant", photos: "restaurant", label: "Restaurant", noun: "Kitchen",
    keywords: ["restaurant", "bistro", "bar", "pub", "food", "dining", "pizzeria", "kitchen", "trattoria", "brasserie", "gastropub"],
    palette: { primary: "#b4462b", background: "#fffaf4", surface: "#f6ece0", text: "#2b1d16" }, fonts: ["playfair", "dm-sans"],
    eyebrow: "Seasonal food, made with care",
    headlines: ["Good food, good company, every day", "Seasonal plates in the heart of town", "Come hungry, leave happy"],
    intro: "A neighbourhood favourite serving honest, seasonal dishes made from scratch with ingredients from local growers and producers.",
    services: [
      { icon: "utensils", title: "Lunch & dinner", text: "A seasonal menu that changes with what's best each week, from light plates to hearty mains." },
      { icon: "coffee", title: "Coffee & brunch", text: "Specialty coffee, fresh pastries and an all-day brunch menu worth getting up for." },
      { icon: "gift", title: "Private dining", text: "Celebrate in our private room with set menus designed around your occasion." },
      { icon: "truck", title: "Takeaway", text: "Your favourite dishes to enjoy at home, ready for collection or local delivery." },
    ],
    about: "We opened our doors with a simple idea: cook the kind of food we love to eat, and treat every guest like a regular. Our kitchen works closely with local farms, so the menu follows the seasons.",
    bullets: ["Locally sourced ingredients", "Vegetarian and vegan options", "Dog friendly terrace"],
    stats: [{ value: "Daily", label: "Changing specials" }, { value: "Local", label: "Seasonal produce" }, { value: "Private", label: "Dining available" }],
    testimonials: [
      { quote: "The best meal we've had in years. Warm service and every dish was perfect.", name: "Hannah L.", role: "Dinner guest" },
      { quote: "Our go-to brunch spot. The coffee is fantastic and the staff are lovely.", name: "Tom W.", role: "Regular" },
      { quote: "Hosted our anniversary in the private room. They made it so special.", name: "Aisha & Ben", role: "Private dining" },
    ],
    faq: [
      { q: "Do I need to book?", a: "Walk-ins are always welcome, but we recommend booking for evenings and weekends." },
      { q: "Do you cater for dietary requirements?", a: "Absolutely. Let us know when you book and our kitchen will look after you." },
      { q: "Can I book for a large group?", a: "Yes, we can seat groups of up to 30 and offer set menus for larger parties." },
    ],
    ctaHeading: "Book your table today",
    ctaLabel: "Book a table",
    imageWords: ["restaurant", "food", "dining", "coffee"], galleryTitle: "From our kitchen",
  },
  {
    key: "trades", photos: "build", label: "Trades & home services", noun: "Services",
    keywords: ["plumb", "electric", "builder", "roof", "joiner", "carpent", "decorat", "handyman", "heating", "boiler", "construction", "renovat", "kitchen fitter", "bathroom", "locksmith"],
    palette: { primary: "#1f5fbf", background: "#ffffff", surface: "#f2f5fa", text: "#111827" }, fonts: ["manrope", "inter"],
    eyebrow: "Trusted local experts",
    headlines: ["Reliable work, done right first time", "Your local experts, on time and on budget", "Quality workmanship you can count on"],
    intro: "Fully qualified, insured and trusted by hundreds of local homeowners. We turn up when we say we will and leave every job spotless.",
    services: [
      { icon: "wrench", title: "Repairs", text: "Fast, tidy repairs with clear pricing before we start any work." },
      { icon: "home", title: "Installations", text: "New installations completed to the highest standard with full certification." },
      { icon: "hammer", title: "Renovations", text: "From single rooms to whole-house projects, managed from start to finish." },
      { icon: "clock", title: "Emergency call-outs", text: "Rapid response when you need it most, including evenings and weekends." },
      { icon: "shield", title: "Guaranteed work", text: "Every job is backed by our workmanship guarantee for complete peace of mind." },
      { icon: "check", title: "Free quotes", text: "Honest advice and a clear, written quote with no obligation." },
    ],
    about: "We're a family-run business built on recommendations. Our qualified team takes pride in doing things properly, communicating clearly and treating your home with respect.",
    bullets: ["Fully qualified and insured", "Clear written quotes", "Workmanship guarantee"],
    stats: [{ value: "Same-day", label: "Call-outs" }, { value: "Fixed", label: "Written quotes" }, { value: "12 mo", label: "Workmanship guarantee" }],
    testimonials: [
      { quote: "Turned up on time, explained everything clearly and did a brilliant job. Highly recommended.", name: "Gary P.", role: "Homeowner" },
      { quote: "Honest pricing and excellent workmanship. We've already booked them again.", name: "Sophie D.", role: "Homeowner" },
      { quote: "Came out the same day for an emergency and sorted it quickly. Lifesavers!", name: "Rachel K.", role: "Emergency call-out" },
    ],
    faq: [
      { q: "Are you insured?", a: "Yes, we carry full public liability insurance and all relevant certifications." },
      { q: "Do you charge for quotes?", a: "No. Quotes are free and come with no obligation." },
      { q: "Which areas do you cover?", a: "We cover the town and surrounding areas within roughly 25 miles." },
    ],
    ctaHeading: "Need a hand? Get a free quote",
    ctaLabel: "Get a free quote",
    imageWords: ["tools", "home", "renovation", "workshop"], galleryTitle: "Recent jobs",
  },
  {
    key: "cleaning", photos: "clean", label: "Cleaning services", noun: "Cleaning",
    keywords: ["clean", "maid", "housekeep", "laundry", "carpet", "window clean", "valet"],
    palette: { primary: "#0e8f8a", background: "#ffffff", surface: "#eef8f7", text: "#10201f" }, fonts: ["outfit", "inter"],
    eyebrow: "Professional cleaning",
    headlines: ["A spotless space, without lifting a finger", "Cleaning you can trust, every time", "Come home to clean"],
    intro: "Reliable, vetted cleaners for homes and businesses. Flexible scheduling, eco-friendly products and a satisfaction guarantee on every visit.",
    services: [
      { icon: "home", title: "Regular home cleaning", text: "Weekly or fortnightly visits from the same trusted cleaner." },
      { icon: "sparkles", title: "Deep cleans", text: "Top-to-bottom cleans for spring, special occasions or a fresh start." },
      { icon: "truck", title: "End of tenancy", text: "Landlord-approved cleans that help you get your deposit back." },
      { icon: "briefcase", title: "Office cleaning", text: "Out-of-hours commercial cleaning that keeps your workplace at its best." },
    ],
    about: "Every cleaner on our team is vetted, trained and insured. We use eco-friendly products, bring all our own equipment and guarantee every clean.",
    bullets: ["DBS-checked cleaners", "Eco-friendly products", "100% satisfaction guarantee"],
    stats: [{ value: "Same", label: "Cleaner every visit" }, { value: "Eco", label: "Friendly products" }, { value: "No", label: "Contracts or lock-ins" }],
    testimonials: [
      { quote: "Our house has never looked better. Same lovely cleaner every week.", name: "Emma F.", role: "Weekly clean" },
      { quote: "Got our full deposit back thanks to their end of tenancy clean.", name: "Luke S.", role: "Tenant" },
      { quote: "Reliable and thorough. Our office always looks fantastic.", name: "Nadia R.", role: "Office manager" },
    ],
    faq: [
      { q: "Do I need to be home?", a: "Not at all. Many customers give us a key or access code." },
      { q: "Do you bring your own supplies?", a: "Yes, we bring all equipment and eco-friendly products." },
      { q: "What if I'm not happy?", a: "Let us know within 24 hours and we'll come back and re-clean for free." },
    ],
    pricing: [
      { name: "Regular", price: "£18", period: "/hour", description: "Weekly or fortnightly", features: ["Same cleaner each visit", "All products included", "Flexible scheduling"] },
      { name: "Deep clean", price: "£180", period: "", description: "Typical 3-bed home", features: ["Inside appliances", "Skirting & doors", "Full kitchen degrease"], highlighted: true },
      { name: "End of tenancy", price: "£220", period: "", description: "Deposit-back guarantee", features: ["Landlord checklist", "Carpet refresh", "Free re-clean if needed"] },
    ],
    ctaHeading: "Book your first clean today",
    ctaLabel: "Book a clean",
    imageWords: ["clean", "interior", "home", "kitchen"], galleryTitle: "Before & after",
  },
  {
    key: "beauty", photos: "spa", label: "Salon, beauty & wellness", noun: "Studio",
    keywords: ["salon", "hair", "barber", "beauty", "nail", "spa", "lash", "brow", "massage", "skin", "aesthetic", "wellness", "yoga"],
    palette: { primary: "#a45d6e", background: "#fdf8f6", surface: "#f5ebe7", text: "#2a1d21" }, fonts: ["cormorant", "manrope"],
    eyebrow: "Beauty & wellbeing",
    headlines: ["Feel like yourself, only better", "Your time to unwind", "Thoughtful treatments, beautiful results"],
    intro: "A calm, welcoming studio offering expert treatments in a space designed for you to relax, recharge and leave feeling your best.",
    services: [
      { icon: "scissors", title: "Hair", text: "Precision cuts, colour and styling from experienced stylists." },
      { icon: "sparkles", title: "Skin & facials", text: "Results-led facials and skin treatments tailored to you." },
      { icon: "heart", title: "Massage", text: "Restorative massage therapies to release tension and restore balance." },
      { icon: "star", title: "Nails & brows", text: "Detailed, long-lasting finishes in a relaxed setting." },
    ],
    about: "Our team of experienced therapists and stylists share one goal: making every visit feel like a moment just for you. We use premium, cruelty-free products and take the time to get to know you.",
    bullets: ["Experienced, qualified team", "Premium cruelty-free products", "Easy online booking"],
    stats: [{ value: "Free", label: "Skin consultations" }, { value: "7", label: "Days a week" }, { value: "Online", label: "Booking 24/7" }],
    testimonials: [
      { quote: "The most relaxing hour of my month. I always leave feeling amazing.", name: "Olivia P.", role: "Regular client" },
      { quote: "Finally found a stylist who listens. Absolutely love my hair.", name: "Grace M.", role: "Hair client" },
      { quote: "Beautiful space and such a friendly team. Highly recommend.", name: "Zara A.", role: "Facial client" },
    ],
    faq: [
      { q: "How do I book?", a: "Send us a message or call and we'll find a time that suits you." },
      { q: "Do you offer gift vouchers?", a: "Yes, vouchers are available for any amount or treatment." },
      { q: "What is your cancellation policy?", a: "We ask for 24 hours' notice so we can offer the slot to someone else." },
    ],
    pricing: [
      { name: "Signature facial", price: "£65", period: "", description: "60 minutes", features: ["Skin consultation", "Deep cleanse", "Massage & mask"] },
      { name: "Cut & finish", price: "£48", period: "", description: "With senior stylist", features: ["Consultation", "Wash & treatment", "Blow dry"], highlighted: true },
      { name: "Full body massage", price: "£70", period: "", description: "60 minutes", features: ["Choice of oils", "Hot towels", "Relaxation time"] },
    ],
    ctaHeading: "Book your next appointment",
    ctaLabel: "Book an appointment",
    imageWords: ["salon", "spa", "beauty", "wellness"], galleryTitle: "Inside the studio",
  },
  {
    key: "fitness", photos: "fitness", label: "Fitness & coaching", noun: "Fitness",
    keywords: ["gym", "fitness", "personal train", "pilates", "crossfit", "coach", "boxing", "martial", "sport"],
    palette: { primary: "#e4572e", background: "#0f1115", surface: "#181b21", text: "#f4f4f5" }, fonts: ["space-grotesk", "inter"],
    eyebrow: "Training that works",
    headlines: ["Stronger starts today", "Train smarter. Feel unstoppable.", "Results you can see and feel"],
    intro: "Expert coaching, small group classes and personalised programmes built around your goals, whatever your starting point.",
    services: [
      { icon: "dumbbell", title: "Personal training", text: "One-to-one sessions with a programme built entirely around you." },
      { icon: "users", title: "Group classes", text: "High-energy small group sessions with expert coaching." },
      { icon: "chart", title: "Nutrition coaching", text: "Simple, sustainable nutrition plans that fit your lifestyle." },
      { icon: "calendar", title: "Online programmes", text: "Train anywhere with structured plans and weekly check-ins." },
    ],
    about: "We're coaches first. Every member gets a proper assessment, a plan that makes sense and the support to stick with it.",
    bullets: ["Free first session", "Qualified coaches", "Progress tracking"],
    stats: [{ value: "Free", label: "First session" }, { value: "1:1", label: "Coaching available" }, { value: "No", label: "Joining fee" }],
    testimonials: [
      { quote: "Lost 12kg and feel stronger than I have in my life. The coaching is brilliant.", name: "Chris D.", role: "Member" },
      { quote: "Classes are tough but so much fun. The community keeps me coming back.", name: "Fiona G.", role: "Class member" },
      { quote: "Finally a gym where I feel supported, not intimidated.", name: "Ravi N.", role: "Member" },
    ],
    faq: [
      { q: "I'm a complete beginner. Is that OK?", a: "Absolutely. Every programme is scaled to your current level." },
      { q: "Do I need to sign a long contract?", a: "No. Our memberships are rolling monthly." },
      { q: "Can I try before I join?", a: "Yes, your first session is free." },
    ],
    pricing: [
      { name: "Classes", price: "£45", period: "/month", description: "Unlimited group classes", features: ["Unlimited classes", "Open gym access", "Community events"] },
      { name: "Coaching", price: "£120", period: "/month", description: "Our most popular plan", features: ["Weekly 1:1 session", "Personal programme", "Nutrition guidance"], highlighted: true },
      { name: "Online", price: "£39", period: "/month", description: "Train anywhere", features: ["App programme", "Weekly check-in", "Form reviews"] },
    ],
    ctaHeading: "Book your free first session",
    ctaLabel: "Book a free session",
    imageWords: ["gym", "fitness", "training", "workout"], galleryTitle: "Inside the gym",
  },
  {
    key: "health", photos: "clinic", label: "Health & clinics", noun: "Clinic",
    keywords: ["dentist", "dental", "clinic", "physio", "doctor", "therapy", "therap", "chiropract", "optician", "vet", "health", "osteopath", "counsell"],
    palette: { primary: "#2563a8", background: "#ffffff", surface: "#f1f6fb", text: "#0f1c2e" }, fonts: ["manrope", "inter"],
    eyebrow: "Expert, caring treatment",
    headlines: ["Care that puts you first", "Expert treatment, close to home", "Feel better with the right care"],
    intro: "Experienced clinicians, modern facilities and a calm environment. We take the time to understand you and explain every step.",
    services: [
      { icon: "stethoscope", title: "Consultations", text: "Thorough assessments and clear advice from experienced clinicians." },
      { icon: "heart", title: "Treatment plans", text: "Personalised plans focused on long-term results." },
      { icon: "calendar", title: "Flexible appointments", text: "Early, late and weekend appointments to fit around you." },
      { icon: "shield", title: "Insurance accepted", text: "We work with most major insurers and offer self-pay options." },
    ],
    about: "Our clinic was founded to provide the kind of care we'd want for our own families: unhurried, evidence-based and genuinely personal.",
    bullets: ["Registered professionals", "Modern equipment", "Same-week appointments"],
    stats: [{ value: "Same-week", label: "Appointments" }, { value: "No", label: "GP referral needed" }, { value: "Evening", label: "Clinics available" }],
    testimonials: [
      { quote: "Kind, professional and explained everything clearly. I felt in very safe hands.", name: "Margaret S.", role: "Patient" },
      { quote: "Booked in the same week and the treatment made a real difference.", name: "Josh E.", role: "Patient" },
      { quote: "The whole team is lovely. I recommend them to everyone.", name: "Leah C.", role: "Patient" },
    ],
    faq: [
      { q: "Do I need a referral?", a: "No referral is needed. You can book directly with us." },
      { q: "Do you accept insurance?", a: "Yes, we work with most major health insurers." },
      { q: "What should I bring to my first appointment?", a: "Any relevant notes and a list of current medication." },
    ],
    ctaHeading: "Book an appointment",
    ctaLabel: "Book an appointment",
    imageWords: ["clinic", "medical", "health", "care"], galleryTitle: "Our clinic",
  },
  {
    key: "professional", photos: "office", label: "Professional services", noun: "Partners",
    keywords: ["law", "solicitor", "lawyer", "account", "consult", "financ", "advis", "insurance", "architect", "recruit", "bookkeep", "tax", "legal", "mortgage"],
    palette: { primary: "#1e3a5f", background: "#ffffff", surface: "#f4f6f8", text: "#0e1726" }, fonts: ["lora", "inter"],
    eyebrow: "Trusted advisers",
    headlines: ["Clear advice. Confident decisions.", "Expertise you can rely on", "Helping you move forward with confidence"],
    intro: "Practical, straightforward advice from experienced professionals who take the time to understand your goals.",
    services: [
      { icon: "briefcase", title: "Business advisory", text: "Strategic advice to help your business grow sustainably." },
      { icon: "scale", title: "Compliance", text: "Keep on top of your obligations with proactive support." },
      { icon: "chart", title: "Planning", text: "Forward-looking planning so you're always a step ahead." },
      { icon: "users", title: "Personal clients", text: "Tailored support for individuals and families." },
    ],
    about: "We combine deep expertise with a genuinely personal service. You'll always speak to an experienced adviser who knows your situation.",
    bullets: ["Fixed-fee options", "Dedicated adviser", "Fully regulated"],
    stats: [{ value: "Free", label: "Initial consultation" }, { value: "Fixed", label: "Fees agreed up front" }, { value: "24hr", label: "Reply guarantee" }],
    testimonials: [
      { quote: "Clear, practical advice that made a real difference to our business.", name: "Andrew L.", role: "Managing director" },
      { quote: "Responsive, knowledgeable and always easy to talk to.", name: "Kate W.", role: "Private client" },
      { quote: "They took the stress out of a complicated process.", name: "Imran H.", role: "Business owner" },
    ],
    faq: [
      { q: "How do your fees work?", a: "We offer fixed fees wherever possible so you always know the cost upfront." },
      { q: "Can we meet in person?", a: "Yes, at our office or by video call, whichever suits you best." },
      { q: "Do you work with small businesses?", a: "Absolutely. Many of our clients are owner-managed businesses." },
    ],
    ctaHeading: "Book a free initial consultation",
    ctaLabel: "Book a consultation",
    imageWords: ["office", "meeting", "business", "workspace"], galleryTitle: "Our office",
  },
  {
    key: "creative", photos: "design", label: "Portfolio & creative", noun: "Studio",
    keywords: ["photograph", "portfolio", "designer", "artist", "illustrat", "videograph", "film", "creative", "music", "band", "writer", "tattoo"],
    palette: { primary: "#111111", background: "#ffffff", surface: "#f4f4f4", text: "#111111" }, fonts: ["space-grotesk", "inter"],
    eyebrow: "Selected work",
    headlines: ["Images that tell your story", "Thoughtful work, made with intent", "Creative work with character"],
    intro: "Independent creative studio working with brands, couples and individuals who care about craft and detail.",
    services: [
      { icon: "camera", title: "Photography", text: "Editorial, brand and portrait photography with a natural, timeless style." },
      { icon: "palette", title: "Art direction", text: "Concepts, mood boards and creative direction for campaigns." },
      { icon: "sparkles", title: "Editing & retouching", text: "Careful post-production that keeps images true to life." },
    ],
    about: "I've spent over a decade working with brands and people to create work that feels honest and lasts. Every project starts with a conversation.",
    bullets: ["Published internationally", "Small number of projects a year", "Full creative process"],
    stats: [{ value: "2 wk", label: "Typical first concepts" }, { value: "Fixed", label: "Project fees" }, { value: "Full", label: "Rights handed over" }],
    testimonials: [
      { quote: "Captured exactly the feeling we wanted. The images are stunning.", name: "Ella & Sam", role: "Clients" },
      { quote: "A true creative partner. The campaign exceeded every expectation.", name: "Marcus J.", role: "Brand director" },
      { quote: "Calm, talented and a joy to work with.", name: "Isla T.", role: "Portrait client" },
    ],
    faq: [
      { q: "How far in advance should I book?", a: "Most projects book 4–8 weeks ahead, but get in touch for availability." },
      { q: "Do you travel?", a: "Yes, I work across the UK and internationally." },
      { q: "When will I receive my images?", a: "Typically within two to three weeks of the shoot." },
    ],
    ctaHeading: "Let's create something together",
    ctaLabel: "Start a project",
    imageWords: ["photography", "art", "portrait", "studio"], galleryTitle: "Selected work",
  },
  {
    key: "property", photos: "house", label: "Property & real estate", noun: "Estates",
    keywords: ["estate agent", "estate agency", "estate agents", "property", "properties", "real estate", "homes", "house sales", "lettings", "letting", "realtor", "homes for sale", "mortgage broker", "interior design"],
    palette: { primary: "#8c6a3f", background: "#fcfbf8", surface: "#f2eee6", text: "#1c1a17" }, fonts: ["playfair", "inter"],
    eyebrow: "Property specialists",
    headlines: ["Find the home that fits your life", "Local property experts", "Selling and letting, made simple"],
    intro: "Independent property specialists with deep local knowledge, honest valuations and a genuinely personal service.",
    services: [
      { icon: "home", title: "Sales", text: "Expert marketing and negotiation to achieve the best price." },
      { icon: "calendar", title: "Lettings", text: "Fully managed lettings that protect your investment." },
      { icon: "chart", title: "Valuations", text: "Accurate, free valuations backed by local market data." },
      { icon: "map", title: "Area guides", text: "Insider knowledge on schools, transport and neighbourhoods." },
    ],
    about: "We're an independent agency built on local relationships. Our team lives and works in the area and knows the market street by street.",
    bullets: ["Free valuations", "Professional photography", "Accompanied viewings"],
    stats: [{ value: "Free", label: "Valuations" }, { value: "No sale", label: "No fee options" }, { value: "7", label: "Days a week viewings" }],
    testimonials: [
      { quote: "Sold above asking within two weeks. Brilliant communication throughout.", name: "Peter & Anne", role: "Sellers" },
      { quote: "Found our dream home thanks to their local knowledge.", name: "Jade K.", role: "Buyer" },
      { quote: "Completely stress-free lettings management.", name: "Victor O.", role: "Landlord" },
    ],
    faq: [
      { q: "How much are your fees?", a: "Our fees are competitive and agreed upfront, with no hidden costs." },
      { q: "How long does a valuation take?", a: "Around 30–45 minutes. We'll follow up in writing the same day." },
      { q: "Do you offer accompanied viewings?", a: "Yes, every viewing is accompanied by a member of our team." },
    ],
    ctaHeading: "Book a free valuation",
    ctaLabel: "Book a valuation",
    imageWords: ["house", "interior", "architecture", "living room"], galleryTitle: "Featured properties",
  },
  {
    key: "tech", photos: "tech", label: "Tech, SaaS & agencies", noun: "Labs",
    keywords: ["software", "saas", "app", "startup", "agency", "marketing", "digital", "tech", "ai ", "platform", "developer", "web design", "seo"],
    palette: { primary: "#5b4cf0", background: "#ffffff", surface: "#f5f5fb", text: "#0f0f1a" }, fonts: ["space-grotesk", "inter"],
    eyebrow: "Built for modern teams",
    headlines: ["Do more with less effort", "The smarter way to grow", "Ship faster. Grow faster."],
    intro: "Powerful tools and expert support that help ambitious teams save time, reduce costs and grow with confidence.",
    services: [
      { icon: "zap", title: "Fast setup", text: "Get up and running in minutes, not weeks." },
      { icon: "chart", title: "Real-time insights", text: "Dashboards that show what's working at a glance." },
      { icon: "shield", title: "Secure by default", text: "Enterprise-grade security and privacy built in." },
      { icon: "users", title: "Built for teams", text: "Work together with roles and permissions." },
      { icon: "code", title: "Integrations", text: "Connect the tools you already use." },
      { icon: "globe", title: "Global support", text: "Real humans ready to help, wherever you are." },
    ],
    about: "We started with a simple frustration: the tools we needed were complicated and slow. So we built something better, designed around how modern teams actually work.",
    bullets: ["Free 14-day trial", "No credit card required", "Cancel anytime"],
    stats: [{ value: "14-day", label: "Free trial" }, { value: "No", label: "Card needed to start" }, { value: "UK", label: "Based support" }],
    testimonials: [
      { quote: "We cut our admin time in half within the first month.", name: "Laura C.", role: "Head of Operations" },
      { quote: "The easiest tool our team has ever adopted.", name: "Dev P.", role: "Founder" },
      { quote: "Support is outstanding. They genuinely care.", name: "Michael B.", role: "Product lead" },
    ],
    faq: [
      { q: "Is there a free trial?", a: "Yes, every plan includes a free 14-day trial." },
      { q: "Can I change plans later?", a: "You can upgrade or downgrade at any time." },
      { q: "Is my data secure?", a: "Data is encrypted in transit and at rest and hosted in the UK/EU." },
    ],
    pricing: [
      { name: "Starter", price: "£19", period: "/month", description: "For individuals", features: ["Core features", "1 user", "Email support"] },
      { name: "Team", price: "£49", period: "/month", description: "For growing teams", features: ["Everything in Starter", "10 users", "Priority support"], highlighted: true },
      { name: "Business", price: "£129", period: "/month", description: "For larger organisations", features: ["Everything in Team", "Unlimited users", "SSO & audit logs"] },
    ],
    ctaHeading: "Start your free trial today",
    ctaLabel: "Start free trial",
    imageWords: ["technology", "laptop", "team", "workspace"], galleryTitle: "Product tour",
  },
  {
    key: "events", photos: "wedding", label: "Weddings & events", noun: "Events",
    keywords: ["wedding", "event", "florist", "flower", "venue", "party", "catering", "planner", "dj"],
    palette: { primary: "#9b7b4b", background: "#fffdf9", surface: "#f6f0e6", text: "#2a241c" }, fonts: ["cormorant", "dm-sans"],
    eyebrow: "Unforgettable occasions",
    headlines: ["Moments worth remembering", "Celebrations, beautifully planned", "Your day, exactly as you imagined"],
    intro: "From intimate gatherings to grand celebrations, we design and deliver events full of detail, warmth and personality.",
    services: [
      { icon: "calendar", title: "Full planning", text: "Every detail handled from first idea to final dance." },
      { icon: "sparkles", title: "Styling & design", text: "Cohesive styling that brings your vision to life." },
      { icon: "gift", title: "On-the-day coordination", text: "Relax and enjoy while we manage everything." },
      { icon: "heart", title: "Bespoke packages", text: "Flexible packages to suit every occasion and budget." },
    ],
    about: "We believe every celebration should feel completely personal. We listen closely, plan meticulously and take care of the details so you can be present.",
    bullets: ["Trusted supplier network", "Dedicated planner", "Flexible packages"],
    stats: [{ value: "Free", label: "Planning call" }, { value: "One", label: "Point of contact" }, { value: "Full", label: "On-the-day management" }],
    testimonials: [
      { quote: "Our wedding was more beautiful than we ever imagined. Thank you!", name: "Sophie & Daniel", role: "Wedding" },
      { quote: "Flawless organisation and stunning styling.", name: "Amelia R.", role: "Birthday celebration" },
      { quote: "They took every worry away. Worth every penny.", name: "Jon & Priya", role: "Wedding" },
    ],
    faq: [
      { q: "How far in advance should we book?", a: "For weddings, 9–18 months ahead is ideal. Smaller events can be arranged sooner." },
      { q: "Do you travel?", a: "Yes, we plan events across the UK and abroad." },
      { q: "Can you work to our budget?", a: "Absolutely. We'll build a plan that fits your budget." },
    ],
    ctaHeading: "Let's start planning",
    ctaLabel: "Start planning",
    imageWords: ["wedding", "flowers", "celebration", "event"], galleryTitle: "Recent celebrations",
  },
  {
    key: "general", photos: "office", label: "General business", noun: "Co.",
    keywords: [],
    palette: { primary: "#4f46e5", background: "#ffffff", surface: "#f6f6f9", text: "#15151c" }, fonts: ["manrope", "inter"],
    eyebrow: "Welcome",
    headlines: ["Quality you can count on", "Built around you", "Doing what we do best"],
    intro: "We help our customers with friendly, professional service and results that speak for themselves.",
    services: [
      { icon: "star", title: "Quality service", text: "We take pride in getting the details right every time." },
      { icon: "users", title: "Friendly team", text: "Experienced people who genuinely care about helping you." },
      { icon: "clock", title: "Fast response", text: "Quick replies and flexible scheduling to suit you." },
    ],
    about: "We're an independent business built on great service and long-term relationships with our customers.",
    bullets: ["Experienced team", "Clear pricing", "Customer-first approach"],
    stats: [{ value: "Free", label: "Initial chat" }, { value: "Fixed", label: "Clear prices" }, { value: "Fast", label: "Friendly replies" }],
    testimonials: [
      { quote: "Excellent service from start to finish.", name: "Sarah M.", role: "Customer" },
      { quote: "Friendly, professional and great value.", name: "Tom H.", role: "Customer" },
      { quote: "Highly recommended. We'll be back.", name: "Nina P.", role: "Customer" },
    ],
    faq: [
      { q: "How do I get started?", a: "Simply get in touch and we'll take it from there." },
      { q: "Where are you based?", a: "We're local and serve customers across the surrounding area." },
      { q: "How quickly do you respond?", a: "We aim to reply to every enquiry within one working day." },
    ],
    ctaHeading: "Tell us what you need",
    ctaLabel: "Get in touch",
    imageWords: ["business", "team", "office", "work"], galleryTitle: "Gallery",
  },
];


// ------------------------------------------------------------------ niches
// Specific business types, each hand-written. A niche inherits anything it
// doesn't override from its broader base industry.

export type NicheDef = Partial<Industry> & Pick<Industry, "key" | "label" | "keywords">;
function niche(baseKey: string, def: NicheDef): Industry {
  const base = BASE.find((b) => b.key === baseKey)!;
  return { ...base, ...def, copy: { ...base.copy, ...def.copy } };
}

const NICHES: Industry[] = [
  niche("restaurant", {
    key: "bakery", label: "Bakery & patisserie", noun: "Bakehouse", photos: "bakery",
    keywords: ["bakery", "bakehouse", "baker", "patisserie", "sourdough", "bread", "cake", "cakes", "pastry", "pastries", "cupcake", "doughnut", "croissant"],
    palette: { primary: "#9a4a24", background: "#fbf6ee", surface: "#f3e9da", text: "#2a1c14" }, fonts: ["fraunces", "dm-sans"],
    eyebrow: "Baked fresh every morning",
    headlines: ["Real bread, baked before sunrise", "Slow-proved bread and very good cake", "Your daily bread, done properly"],
    intro: "Naturally leavened loaves, buttery pastries and celebration cakes, made by hand in small batches every morning. Come early for the cinnamon buns.",
    services: [
      { icon: "sun", title: "Daily bread", text: "Sourdough, rye, focaccia and seeded loaves, proved for up to 36 hours for proper flavour and crust." },
      { icon: "coffee", title: "Pastries & coffee", text: "Croissants, cardamom buns and seasonal bakes, with a good flat white to go alongside." },
      { icon: "gift", title: "Celebration cakes", text: "Birthday, wedding and occasion cakes designed with you and baked to order." },
      { icon: "truck", title: "Wholesale", text: "Fresh deliveries to cafés, delis and restaurants across the area, six days a week." },
    ],
    about: "We started baking in a tiny kitchen with one oven and a sourdough starter called Doug. Today the starter is still going, and so is the rule: nothing leaves the bakery unless we'd happily eat it ourselves.\n\nWe use stoneground flour from British mills, real butter and nothing artificial.",
    bullets: ["Stoneground British flour", "Long, slow fermentation", "Vegan and gluten-aware bakes"],
    stats: [{ value: "36hr", label: "Slow-proved sourdough" }, { value: "7am", label: "Doors open daily" }, { value: "100%", label: "Made on site" }],
    testimonials: [
      { quote: "The sourdough is the best I've had outside of San Francisco. I'm in every Saturday.", name: "Priya S.", role: "Regular" },
      { quote: "They made our wedding cake and it was the talk of the day. Beautiful and delicious.", name: "Ellie & James", role: "Wedding cake" },
      { quote: "The cardamom buns are dangerous. Lovely team too.", name: "Marcus T.", role: "Local" },
    ],
    faq: [
      { q: "Can I pre-order bread?", a: "Yes. Order by 2pm and we'll have it bagged and waiting for you the next morning." },
      { q: "How far ahead should I order a celebration cake?", a: "Two weeks is ideal, and longer for weddings. Get in touch and we'll check our diary." },
      { q: "Do you cater for allergies?", a: "We bake vegan and gluten-aware options daily, but everything is made in a kitchen that handles gluten, nuts and dairy." },
    ],
    pricing: undefined,
    ctaHeading: "Order a cake or reserve your loaf",
    ctaLabel: "Order now",
    galleryTitle: "Fresh out of the oven",
    hours: "Tue–Sat 7am–3pm · Sun 8am–1pm",
    copy: { services: "Made by hand, every day", aboutEyebrow: "Our story", aboutHeading: "Flour, water, salt and time", proof: "Kind words from our regulars", ctaText: "Celebration cakes, wholesale orders or tomorrow's loaf. Tell us what you need.", secondaryCta: "What we bake", servicesPage: "What we bake", servicesHero: "Baked fresh, every morning", faq: "Good to know" },
    home: ["about", "services", "gallery", "testimonials"],
    pages: ["services", "about", "contact"],
  }),
  niche("restaurant", {
    key: "cafe", label: "Café & coffee shop", noun: "Coffee", photos: "cafe",
    keywords: ["cafe", "café", "coffee", "coffee shop", "espresso", "roastery", "brunch", "tea room", "tearoom"],
    palette: { primary: "#6b4226", background: "#faf7f2", surface: "#f0e8dc", text: "#21170f" }, fonts: ["bricolage", "dm-sans"],
    eyebrow: "Specialty coffee & all-day brunch",
    headlines: ["Good coffee, slow mornings", "Your new favourite corner table", "Coffee worth crossing town for"],
    intro: "Seasonal single-origin coffee, brunch cooked to order and cakes baked in-house. Pull up a chair, the wifi is free and nobody's rushing you.",
    services: [
      { icon: "coffee", title: "Specialty coffee", text: "Rotating single-origin espresso and filter, roasted in small batches by people we know." },
      { icon: "utensils", title: "All-day brunch", text: "Proper eggs, sourdough toast and a seasonal menu that changes every few weeks." },
      { icon: "heart", title: "Homemade cakes", text: "Banana bread, brownies and bakes from our kitchen, with vegan options every day." },
      { icon: "gift", title: "Private hire", text: "Book the café for birthdays, workshops and small celebrations after hours." },
    ],
    about: "We opened because we wanted the kind of café we'd want to spend a whole Sunday in: great coffee, food made from scratch and a room that feels like a friend's kitchen.\n\nEverything on the counter is made here, and our beans come from a roastery twenty minutes up the road.",
    bullets: ["Locally roasted beans", "Dog and laptop friendly", "Vegan options daily"],
    stats: [{ value: "8am", label: "Open every day" }, { value: "6", label: "Local suppliers" }, { value: "0", label: "Microwaves in our kitchen" }],
    testimonials: [
      { quote: "Best flat white in town and the brunch is genuinely excellent. It's become our Saturday ritual.", name: "Hannah L.", role: "Regular" },
      { quote: "A calm place to work for a few hours with really friendly staff.", name: "Tom W.", role: "Remote worker" },
      { quote: "They hosted my daughter's baby shower and made it feel so special.", name: "Aisha B.", role: "Private hire" },
    ],
    faq: [
      { q: "Do I need to book?", a: "No, we're walk-in only. Weekends get busy from 10am, so come early if you can." },
      { q: "Do you have dairy-free milk?", a: "Yes: oat, almond and soya, at no extra charge." },
      { q: "Can I bring my dog?", a: "Absolutely. There's water and treats at the counter." },
    ],
    pricing: undefined,
    ctaHeading: "Come in for a coffee",
    ctaLabel: "Find us",
    galleryTitle: "Inside the café",
    hours: "Mon–Fri 8am–4pm · Sat–Sun 9am–4pm",
    copy: { services: "What's on the counter", aboutEyebrow: "About us", aboutHeading: "A café that feels like home", proof: "What people say", ctaText: "We're open seven days a week. Private hire enquiries are welcome too.", secondaryCta: "See the menu", servicesPage: "Menu", servicesHero: "Coffee, brunch and cake", menu: true, faq: "Before you visit" },
    home: ["about", "services", "gallery", "testimonials"],
    pages: ["menu", "about", "contact"],
  }),
  niche("restaurant", {
    key: "hotel", label: "Hotel & B&B", noun: "House", photos: "hotel",
    keywords: ["hotel", "b&b", "bed and breakfast", "guest house", "guesthouse", "inn", "boutique hotel", "holiday let", "cottage", "glamping", "resort", "retreat"],
    palette: { primary: "#7a5a3a", background: "#fbf9f5", surface: "#f1ece3", text: "#1f1a15" }, fonts: ["cormorant", "manrope"],
    eyebrow: "Boutique stays",
    headlines: ["Stay a while", "A quiet place to stay, beautifully done", "Rooms worth slowing down for"],
    intro: "Thoughtfully designed rooms, a breakfast worth getting up for and a team that remembers how you take your coffee.",
    services: [
      { icon: "home", title: "Rooms & suites", text: "Each room is individually designed, with handmade beds, rainfall showers and blackout blinds." },
      { icon: "coffee", title: "Breakfast", text: "Cooked to order from local produce and served until 11am, because holidays shouldn't need alarms." },
      { icon: "heart", title: "Celebrations", text: "Anniversaries, proposals and small gatherings, with the details taken care of." },
      { icon: "map", title: "Local knowledge", text: "Walks, pubs and hidden spots, from people who've lived here all their lives." },
    ],
    about: "We restored this house room by room, keeping the original features and adding the comforts we'd want ourselves. It's small on purpose, so every guest gets proper attention.",
    bullets: ["Free parking and wifi", "Locally sourced breakfast", "Flexible check-out"],
    stats: [{ value: "12", label: "Individually designed rooms" }, { value: "11am", label: "Breakfast until" }, { value: "5 min", label: "Walk to the town centre" }],
    testimonials: [
      { quote: "The most comfortable bed I've ever slept in, and breakfast was a highlight of our trip.", name: "Claire D.", role: "Weekend stay" },
      { quote: "Beautiful rooms and such thoughtful hosts. We've already booked again.", name: "Ravi & Anna", role: "Anniversary" },
      { quote: "Quiet, stylish and perfectly located. Exactly what we hoped for.", name: "George F.", role: "Business stay" },
    ],
    faq: [
      { q: "What time is check-in?", a: "From 3pm, and check-out is by 11am. Let us know if you need to arrive earlier or leave later." },
      { q: "Is parking available?", a: "Yes, there's free private parking for every room." },
      { q: "Are dogs welcome?", a: "Well-behaved dogs are welcome in our garden rooms. Just mention it when you book." },
    ],
    pricing: undefined,
    ctaHeading: "Check availability",
    ctaLabel: "Check availability",
    galleryTitle: "Around the house",
    hours: "Reception open 7am–10pm",
    copy: { services: "Your stay", aboutEyebrow: "The house", aboutHeading: "Small on purpose", proof: "From our guests", ctaText: "Tell us your dates and we'll confirm availability within a few hours.", secondaryCta: "See the rooms", servicesPage: "Rooms", servicesHero: "Rooms & suites" },
    home: ["about", "services", "gallery", "testimonials"],
    pages: ["services", "about", "contact"],
  }),
  niche("beauty", {
    key: "hair", label: "Hair salon", noun: "Hair", photos: "hair",
    keywords: ["hair salon", "hairdresser", "hairdressing", "hair stylist", "colourist", "colorist", "balayage", "blow dry", "salon"],
    palette: { primary: "#9c5b4f", background: "#fcf8f6", surface: "#f4e9e4", text: "#221816" }, fonts: ["playfair", "plus-jakarta"],
    eyebrow: "Hair salon",
    headlines: ["Hair you'll want to show off", "Great hair, without the fuss", "Colour, cuts and care that lasts"],
    intro: "Precision cuts, lived-in colour and honest advice from stylists who listen first. Leave feeling like the best version of yourself.",
    services: [
      { icon: "scissors", title: "Cut & finish", text: "A proper consultation, a cut that suits your hair and how you live, and a finish you can recreate at home." },
      { icon: "palette", title: "Colour", text: "Balayage, highlights, glosses and full colour, always with a strand test and aftercare advice." },
      { icon: "sparkles", title: "Treatments", text: "Bond-building and smoothing treatments that bring tired hair back to life." },
      { icon: "heart", title: "Bridal & occasion", text: "Trials, styling on the day and a calm, unhurried experience for the whole party." },
    ],
    about: "Our stylists are trained in the latest cutting and colour techniques, but what clients come back for is the time we take. Every appointment starts with a conversation, never a rush.",
    bullets: ["Free consultations", "Olaplex and vegan colour options", "Late opening Thursdays"],
    stats: [{ value: "Free", label: "Colour consultations" }, { value: "Thu", label: "Late opening until 8pm" }, { value: "Vegan", label: "Colour options" }],
    testimonials: [
      { quote: "Finally found a colourist who listens. My balayage looks incredible and grows out beautifully.", name: "Sophie R.", role: "Colour client" },
      { quote: "Relaxed, friendly and my hair has never been in better condition.", name: "Jess M.", role: "Regular" },
      { quote: "They did hair for my whole bridal party. Calm, organised and stunning results.", name: "Amelia K.", role: "Bride" },
    ],
    faq: [
      { q: "Do I need a patch test?", a: "Yes, for any colour service we ask for a quick patch test at least 48 hours before your appointment." },
      { q: "How long does balayage take?", a: "Usually two to three hours, depending on your hair's length and thickness." },
      { q: "What's your cancellation policy?", a: "We ask for 24 hours' notice so we can offer the slot to someone else." },
    ],
    pricing: [
      { name: "Cut & finish", price: "From £48", period: "", description: "Consultation, wash, cut and style", features: ["Personal consultation", "Wash and treatment", "Blow-dry finish"] },
      { name: "Balayage", price: "From £140", period: "", description: "Our most requested colour", features: ["Strand test included", "Gloss and toner", "Cut and finish", "Aftercare plan"], highlighted: true },
      { name: "Bridal", price: "From £95", period: "", description: "Trial and wedding-day styling", features: ["Full trial", "On-the-day styling", "Travel available"] },
    ],
    ctaHeading: "Book your appointment",
    ctaLabel: "Book now",
    galleryTitle: "Recent work",
    hours: "Tue–Sat 9am–6pm · Thu until 8pm",
    copy: { services: "Cuts, colour and care", aboutEyebrow: "The salon", aboutHeading: "Every appointment starts with a conversation", proof: "From our clients", ctaText: "Choose a time that suits you, or ask us anything before you book.", secondaryCta: "Prices", servicesPage: "Services & prices", servicesHero: "Services & prices" },
    home: ["services", "about", "gallery", "testimonials"],
    pages: ["services", "about", "contact"],
  }),
  niche("beauty", {
    key: "barber", label: "Barbershop", noun: "Barbers", photos: "barber",
    keywords: ["barber", "barbers", "barbershop", "barber shop", "fade", "beard trim", "hot towel shave", "men's grooming", "mens grooming"],
    palette: { primary: "#b3763c", background: "#141312", surface: "#1e1c1a", text: "#f1ece4" }, fonts: ["bricolage", "inter"],
    eyebrow: "Traditional barbers",
    headlines: ["Sharp cuts. Proper shaves.", "Walk in scruffy, walk out sharp", "The barbershop, done right"],
    intro: "Skin fades, scissor cuts and hot towel shaves from barbers who take their time. Book online or walk in, and the kettle's always on.",
    services: [
      { icon: "scissors", title: "Haircuts", text: "Skin fades, tapers and classic scissor cuts, finished with a hot towel and styling." },
      { icon: "star", title: "Beard trims", text: "Shape, line-up and condition, with a beard that looks good for weeks rather than days." },
      { icon: "droplet", title: "Hot towel shaves", text: "The full traditional wet shave: hot towels, a proper lather and a straight razor." },
      { icon: "users", title: "Kids' cuts", text: "Patient barbers and a relaxed chair for younger clients, every day of the week." },
    ],
    about: "We're a team of experienced barbers who believe a good haircut should never feel rushed. Book a slot or drop in. Either way you'll get our full attention and a chat if you want one.",
    bullets: ["Walk-ins welcome", "Online booking", "Card and cash accepted"],
    stats: [{ value: "7", label: "Days a week" }, { value: "30 min", label: "Typical appointment" }, { value: "Walk-ins", label: "Always welcome" }],
    testimonials: [
      { quote: "Best fade I've had in years. These guys properly know what they're doing.", name: "Jordan A.", role: "Regular" },
      { quote: "The hot towel shave is a genuine treat. Great atmosphere too.", name: "Callum P.", role: "Shave client" },
      { quote: "Patient with my son and he actually enjoys getting his hair cut now.", name: "Steve L.", role: "Dad of two" },
    ],
    faq: [
      { q: "Do I need to book?", a: "Walk-ins are welcome, but booking online guarantees your slot, especially on Saturdays." },
      { q: "How long does a cut take?", a: "Around 30 minutes for a haircut, 45 with a beard trim." },
      { q: "Do you cut children's hair?", a: "Yes, every day. Under-12s get a reduced price." },
    ],
    pricing: [
      { name: "Haircut", price: "£22", period: "", description: "Any style, any length", features: ["Consultation", "Hot towel finish", "Styling"] },
      { name: "Cut & beard", price: "£32", period: "", description: "The full tidy-up", features: ["Haircut", "Beard shape and line-up", "Hot towel and oil"], highlighted: true },
      { name: "Hot towel shave", price: "£26", period: "", description: "Traditional wet shave", features: ["Hot towels", "Straight razor", "Balm and finish"] },
    ],
    ctaHeading: "Grab a chair",
    ctaLabel: "Book a cut",
    galleryTitle: "In the chair",
    hours: "Mon–Sat 9am–7pm · Sun 10am–4pm",
    copy: { services: "Cuts, beards and shaves", aboutEyebrow: "The shop", aboutHeading: "Good haircuts take time", proof: "Word on the street", ctaText: "Book online in seconds, or just walk in.", secondaryCta: "Price list", servicesPage: "Prices", servicesHero: "Cuts, shaves and prices" },
    home: ["services", "about", "gallery", "testimonials"],
    pages: ["services", "about", "contact"],
  }),
  niche("fitness", {
    key: "yoga", label: "Yoga & Pilates studio", noun: "Studio", photos: "yoga",
    keywords: ["yoga", "pilates", "reformer", "meditation", "breathwork", "barre", "mindfulness"],
    palette: { primary: "#5c6a4b", background: "#f8f6f1", surface: "#eceadf", text: "#22251d" }, fonts: ["fraunces", "dm-sans"],
    eyebrow: "Yoga & Pilates studio",
    headlines: ["Move well. Breathe deeper.", "A calmer, stronger you", "Room to breathe"],
    intro: "Small classes for every level, from gentle flow to strong reformer Pilates, in a light-filled studio designed to help you switch off.",
    services: [
      { icon: "sun", title: "Vinyasa flow", text: "Dynamic, breath-led classes that build strength, balance and flexibility." },
      { icon: "heart", title: "Reformer Pilates", text: "Small-group reformer classes focused on core strength, posture and control." },
      { icon: "leaf", title: "Yin & restore", text: "Slow, deeply relaxing classes to release tension and calm a busy mind." },
      { icon: "users", title: "Beginners' courses", text: "Four-week foundations courses so you can start with confidence." },
    ],
    about: "We keep classes small so every teacher knows your name and your body. Whether you're brand new or have practised for years, you'll find a class that meets you where you are.",
    bullets: ["Maximum 12 per class", "Mats and props provided", "Beginner friendly"],
    stats: [{ value: "12", label: "People per class, max" }, { value: "30+", label: "Classes every week" }, { value: "All", label: "Levels welcome" }],
    testimonials: [
      { quote: "The teachers are wonderful and the studio is the calmest place I know.", name: "Lucy H.", role: "Member" },
      { quote: "Reformer here has completely sorted my back. I'm hooked.", name: "Daniel O.", role: "Pilates member" },
      { quote: "I was nervous as a total beginner, but the foundations course was perfect.", name: "Fatima N.", role: "New member" },
    ],
    faq: [
      { q: "I've never done yoga. Where do I start?", a: "Our four-week beginners' course or any class marked 'all levels' is a great place to begin." },
      { q: "What should I bring?", a: "Just comfortable clothes and water. Mats and props are provided." },
      { q: "Can I try before committing?", a: "Yes. Your first class is half price, with no membership needed." },
    ],
    pricing: [
      { name: "Drop-in", price: "£14", period: "/class", description: "Pay as you go", features: ["Any mat class", "Mats and props included"] },
      { name: "Unlimited", price: "£89", period: "/month", description: "Our best value", features: ["Unlimited mat classes", "2 reformer classes", "Member workshops"], highlighted: true },
      { name: "10-class pass", price: "£120", period: "", description: "Valid for 3 months", features: ["Any mat class", "Share with a friend"] },
    ],
    ctaHeading: "Your first class is half price",
    ctaLabel: "Book a class",
    galleryTitle: "Inside the studio",
    copy: { services: "Classes", aboutEyebrow: "The studio", aboutHeading: "Small classes, big difference", proof: "From our community", ctaText: "Book online, and come ten minutes early so we can say hello.", secondaryCta: "Timetable", servicesPage: "Classes", servicesHero: "Classes for every body" },
    home: ["services", "about", "pricing", "testimonials"],
    pages: ["services", "pricing", "about", "contact"],
  }),
  niche("health", {
    key: "dental", label: "Dental practice", noun: "Dental", photos: "dental",
    keywords: ["dentist", "dental", "orthodont", "invisalign", "teeth whitening", "implants", "hygienist"],
    palette: { primary: "#1f6f8b", background: "#ffffff", surface: "#f0f6f8", text: "#10232b" }, fonts: ["plus-jakarta", "inter"],
    eyebrow: "Family & cosmetic dentistry",
    headlines: ["Dentistry that puts you at ease", "Healthy smiles for the whole family", "Calm, gentle, modern dentistry"],
    intro: "From check-ups to Invisalign, we take the time to explain everything and make every visit as comfortable as possible. Nervous patients are very welcome.",
    services: [
      { icon: "shield", title: "Check-ups & hygiene", text: "Thorough examinations and gentle hygiene appointments that keep problems from starting." },
      { icon: "sparkles", title: "Teeth whitening", text: "Safe, dentist-led whitening with results you'll notice in a couple of weeks." },
      { icon: "star", title: "Invisalign", text: "Nearly invisible aligners to straighten your teeth, with a 3D preview of your new smile." },
      { icon: "award", title: "Implants & crowns", text: "Long-lasting restorations that look, feel and work like natural teeth." },
      { icon: "heart", title: "Nervous patients", text: "Longer appointments, clear explanations and sedation options if you need them." },
      { icon: "users", title: "Children's dentistry", text: "Friendly, fun visits that help children build healthy habits for life." },
    ],
    about: "Our practice was built around one idea: nobody should dread going to the dentist. We use the latest technology, but it's our unhurried, honest approach that patients tell their friends about.",
    bullets: ["Accepting new patients", "0% finance available", "Emergency appointments"],
    stats: [{ value: "Same-day", label: "Emergency appointments" }, { value: "0%", label: "Finance available" }, { value: "Sat", label: "Morning clinics" }],
    testimonials: [
      { quote: "I've been terrified of dentists my whole life. This team changed that completely.", name: "Rebecca J.", role: "Nervous patient" },
      { quote: "My Invisalign results are fantastic and the whole process was explained clearly.", name: "Oliver M.", role: "Invisalign patient" },
      { quote: "Our kids actually look forward to their check-ups now.", name: "Nadia & Sam", role: "Family patients" },
    ],
    faq: [
      { q: "Are you taking new patients?", a: "Yes. Book a new patient examination online or give us a call." },
      { q: "Do you offer payment plans?", a: "Yes, 0% finance is available on treatments over £500, subject to status." },
      { q: "What if I have a dental emergency?", a: "Call us first thing. We keep same-day slots free for emergencies." },
    ],
    pricing: [
      { name: "New patient exam", price: "£65", period: "", description: "Your first visit", features: ["Full examination", "X-rays if needed", "Treatment plan"] },
      { name: "Membership", price: "£16", period: "/month", description: "Spread the cost of care", features: ["2 check-ups a year", "2 hygiene visits", "10% off treatment"], highlighted: true },
      { name: "Whitening", price: "£295", period: "", description: "Dentist-led home whitening", features: ["Custom trays", "Professional gel", "Review appointment"] },
    ],
    ctaHeading: "Book your appointment",
    ctaLabel: "Book an appointment",
    galleryTitle: "Our practice",
    hours: "Mon–Fri 8am–6pm · Sat 9am–1pm",
    copy: { services: "Treatments", aboutEyebrow: "About the practice", aboutHeading: "Nobody should dread the dentist", proof: "What our patients say", ctaText: "New patients are always welcome. Book online or ask us a question.", secondaryCta: "Our treatments", servicesPage: "Treatments", servicesHero: "Treatments & fees" },
    home: ["services", "about", "stats", "testimonials", "faq"],
    pages: ["services", "about", "contact"],
  }),
  niche("professional", {
    key: "accountant", label: "Accountants & bookkeepers", noun: "Accountants", photos: "accountant",
    keywords: ["accountant", "accountants", "accountancy", "bookkeep", "tax return", "self assessment", "payroll", "vat", "chartered accountant"],
    palette: { primary: "#1d4e6b", background: "#ffffff", surface: "#f1f5f8", text: "#0f1c24" }, fonts: ["plus-jakarta", "inter"],
    eyebrow: "Chartered accountants",
    headlines: ["Numbers sorted. Business growing.", "Accounting that actually helps you grow", "Fewer surprises, better decisions"],
    intro: "Fixed-fee accounting, tax and bookkeeping for small businesses and sole traders, with a named accountant who answers your calls.",
    services: [
      { icon: "chart", title: "Accounts & tax", text: "Year-end accounts, corporation tax and self assessment, filed accurately and on time." },
      { icon: "briefcase", title: "Bookkeeping", text: "Monthly bookkeeping in Xero or QuickBooks, so you always know where you stand." },
      { icon: "users", title: "Payroll", text: "Payroll, pensions and RTI submissions handled for teams of one to one hundred." },
      { icon: "scale", title: "VAT returns", text: "Making Tax Digital-ready VAT returns, with checks to make sure you're not overpaying." },
      { icon: "zap", title: "Advisory", text: "Cash-flow forecasts and regular reviews to help you plan, price and grow." },
      { icon: "check", title: "Start-ups", text: "Company formation, registrations and setting up your systems properly from day one." },
    ],
    about: "We work with owner-managed businesses who want more than a once-a-year set of accounts. You'll have one accountant who knows your business, clear fixed fees and answers in plain English.",
    bullets: ["Fixed monthly fees", "Xero and QuickBooks partners", "Named accountant"],
    stats: [{ value: "Fixed", label: "Monthly fees" }, { value: "24hr", label: "Reply guarantee" }, { value: "Free", label: "Initial consultation" }],
    testimonials: [
      { quote: "They saved us more in the first year than their fees cost. Proactive, clear and always available.", name: "Andrew L.", role: "Managing director" },
      { quote: "Finally an accountant who explains things without jargon.", name: "Kate W.", role: "Sole trader" },
      { quote: "Moving our bookkeeping to them was the best decision we made last year.", name: "Imran H.", role: "Retail business owner" },
    ],
    faq: [
      { q: "How much do you charge?", a: "We agree a fixed monthly fee up front based on what you need, so there are no surprise bills." },
      { q: "Can you take over from my current accountant?", a: "Yes. We handle the handover and contact your previous accountant for you." },
      { q: "Do you work with sole traders?", a: "Absolutely. Many of our clients are sole traders and freelancers." },
    ],
    pricing: [
      { name: "Sole trader", price: "From £45", period: "/month", description: "For freelancers", features: ["Self assessment", "Bookkeeping software", "Email support"] },
      { name: "Limited company", price: "From £120", period: "/month", description: "Most popular", features: ["Year-end accounts", "Corporation tax", "Director's tax return", "Quarterly reviews"], highlighted: true },
      { name: "Growth", price: "From £295", period: "/month", description: "For growing teams", features: ["Everything in Limited", "Monthly management accounts", "Payroll", "Cash-flow forecasting"] },
    ],
    ctaHeading: "Book a free consultation",
    ctaLabel: "Book a free call",
    galleryTitle: "Our office",
    copy: { services: "How we help", aboutEyebrow: "About us", aboutHeading: "An accountant who picks up the phone", proof: "Why clients stay with us", ctaText: "A 30-minute call, no obligation, and a clear fixed quote afterwards.", secondaryCta: "Our services", servicesPage: "Services", servicesHero: "Accounting, tax and advice" },
    home: ["services", "about", "stats", "testimonials", "faq"],
    pages: ["services", "pricing", "about", "contact"],
  }),
  niche("professional", {
    key: "law", label: "Solicitors & law firms", noun: "Law", photos: "law",
    keywords: ["solicitor", "solicitors", "law firm", "lawyer", "lawyers", "legal", "barrister", "conveyancing", "family law", "employment law", "probate"],
    palette: { primary: "#7a2e3a", background: "#fbfaf8", surface: "#f1eeea", text: "#1a1517" }, fonts: ["libre-baskerville", "inter"],
    eyebrow: "Solicitors",
    headlines: ["Clear legal advice when it matters most", "Straight answers. Strong representation.", "On your side, from the first call"],
    intro: "Practical legal advice for individuals and businesses, explained in plain English, with transparent fees agreed before we start.",
    services: [
      { icon: "home", title: "Residential conveyancing", text: "Buying or selling a home with a fixed fee, regular updates and no surprises." },
      { icon: "heart", title: "Family law", text: "Divorce, separation and children matters handled with sensitivity and focus." },
      { icon: "briefcase", title: "Employment law", text: "Advice for employers and employees on contracts, disputes and tribunals." },
      { icon: "scale", title: "Wills & probate", text: "Wills, lasting powers of attorney and estate administration done properly." },
      { icon: "shield", title: "Commercial law", text: "Contracts, terms and disputes for growing businesses." },
      { icon: "users", title: "Dispute resolution", text: "Resolving disagreements efficiently, in or out of court." },
    ],
    about: "We're a regulated firm of experienced solicitors who believe good legal advice should be clear, honest and affordable. You'll always know who is handling your matter, what happens next and what it will cost.",
    bullets: ["Regulated solicitors", "Fixed-fee options", "Free 20-minute first call"],
    stats: [{ value: "Fixed", label: "Fee options" }, { value: "Free", label: "20-minute first call" }, { value: "Plain", label: "English, always" }],
    testimonials: [
      { quote: "Calm, clear and incredibly reassuring through a very difficult time.", name: "Helen G.", role: "Family law client" },
      { quote: "Our house purchase completed on time with updates every step of the way.", name: "Michael & Zara", role: "Conveyancing" },
      { quote: "Practical advice that saved our business a costly dispute.", name: "David K.", role: "Company director" },
    ],
    faq: [
      { q: "How much will it cost?", a: "We'll explain our fees in writing before any work starts, and many services are available for a fixed fee." },
      { q: "Do you offer a free consultation?", a: "Yes, a free 20-minute call to understand your situation and explain your options." },
      { q: "Can we meet in person?", a: "Of course. We meet at our office, by video or by phone, whichever suits you." },
    ],
    pricing: undefined,
    ctaHeading: "Speak to a solicitor",
    ctaLabel: "Arrange a call",
    galleryTitle: "Our offices",
    copy: { services: "How we can help", aboutEyebrow: "The firm", aboutHeading: "Honest advice, clearly explained", proof: "Client feedback", ctaText: "Tell us briefly what's happening and a solicitor will call you back.", secondaryCta: "Practice areas", servicesPage: "Practice areas", servicesHero: "Practice areas", faq: "Common questions" },
    home: ["services", "about", "testimonials", "faq"],
    pages: ["services", "about", "contact"],
  }),
  niche("creative", {
    key: "photographer", label: "Photographer", noun: "Photography", photos: "photo",
    keywords: ["photographer", "photography", "photo shoot", "photoshoot", "headshots", "portrait photograph", "wedding photograph", "videographer"],
    palette: { primary: "#c2410c", background: "#0f0f10", surface: "#19191b", text: "#f2f0ec" }, fonts: ["syne", "inter"],
    eyebrow: "Photography",
    headlines: ["Real moments, beautifully kept", "Photographs that feel like you", "Light, story and a little magic"],
    intro: "Relaxed, natural photography for weddings, portraits and brands. Less posing, more real moments you'll want to look at for years.",
    services: [
      { icon: "heart", title: "Weddings", text: "Documentary-style coverage from the morning preparations to the last dance." },
      { icon: "camera", title: "Portraits", text: "Relaxed sessions on location or in the studio, for individuals, couples and families." },
      { icon: "briefcase", title: "Brand & headshots", text: "Consistent, professional imagery for websites, LinkedIn and press." },
    ],
    about: "I photograph people the way they actually are: laughing, a bit nervous, completely themselves. My approach is calm and unobtrusive, so you can enjoy the moment while I take care of the pictures.",
    bullets: ["Fully insured", "Online gallery in 3 weeks", "Travel throughout the UK"],
    stats: [{ value: "3 wks", label: "Typical turnaround" }, { value: "UK-wide", label: "Travel" }, { value: "Online", label: "Private galleries" }],
    testimonials: [
      { quote: "Every time we look at our wedding photos we cry happy tears. Absolutely perfect.", name: "Megan & Josh", role: "Wedding" },
      { quote: "Made me feel completely at ease. Best headshots I've ever had.", name: "Laura P.", role: "Headshots" },
      { quote: "Our family photos are now on every wall in the house.", name: "The Ahmed family", role: "Family portraits" },
    ],
    faq: [
      { q: "How far in advance should we book?", a: "Weddings are usually booked 12 to 18 months ahead. Portraits can often be arranged within a few weeks." },
      { q: "How do we receive our photos?", a: "In a private online gallery you can download from and share with family and friends." },
      { q: "Do you travel?", a: "Yes, anywhere in the UK and further afield for the right project." },
    ],
    pricing: [
      { name: "Portrait session", price: "£295", period: "", description: "One hour on location", features: ["1-hour session", "40+ edited images", "Online gallery"] },
      { name: "Full-day wedding", price: "£1,850", period: "", description: "Most booked", features: ["Preparations to first dance", "500+ edited images", "Online gallery", "Engagement shoot"], highlighted: true },
      { name: "Brand shoot", price: "£495", period: "", description: "Half day", features: ["Half-day shoot", "Usage licence", "Web and print files"] },
    ],
    ctaHeading: "Check my availability",
    ctaLabel: "Check availability",
    galleryTitle: "Selected work",
    copy: { services: "What I shoot", aboutEyebrow: "About me", aboutHeading: "Less posing, more real moments", proof: "Kind words", ctaText: "Tell me about your plans and I'll come back with availability and ideas.", secondaryCta: "See my work", servicesPage: "Packages", servicesHero: "Packages & pricing" },
    home: ["gallery", "about", "services", "testimonials"],
    pages: ["portfolio", "services", "about", "contact"],
  }),
  niche("property", {
    key: "interiors", label: "Architects & interior design", noun: "Studio", photos: "interior",
    keywords: ["interior design", "interior designer", "interiors", "architect", "architects", "architecture", "home design", "extension design"],
    palette: { primary: "#8a6a4a", background: "#f8f6f2", surface: "#ede8e0", text: "#1d1b18" }, fonts: ["cormorant", "manrope"],
    eyebrow: "Architecture & interiors",
    headlines: ["Spaces designed around how you live", "Calm, considered spaces", "Design that feels like home"],
    intro: "Residential architecture and interior design for people who care about light, materials and how a space feels to live in.",
    services: [
      { icon: "home", title: "Architecture", text: "Extensions, refurbishments and new homes, from first sketch to planning and build." },
      { icon: "palette", title: "Interior design", text: "Full-service interiors: layouts, materials, lighting, joinery and furniture." },
      { icon: "check", title: "Project management", text: "We coordinate builders and suppliers so your project runs on time and on budget." },
    ],
    about: "We're a small studio of architects and interior designers. Every project begins by understanding how you live, then shaping light, materials and proportion around it.",
    bullets: ["RIBA-registered architects", "3D visuals for every project", "Planning applications handled"],
    stats: [{ value: "3D", label: "Visuals for every scheme" }, { value: "End-to-end", label: "Design to completion" }, { value: "Free", label: "Initial site visit" }],
    testimonials: [
      { quote: "They understood exactly how we wanted to live. The extension has changed our lives.", name: "Charlotte & Ben", role: "Kitchen extension" },
      { quote: "Every detail was considered. Our home feels calm and beautiful.", name: "Sarah N.", role: "Full interior" },
      { quote: "They managed planning and the builders brilliantly.", name: "Tom R.", role: "New build" },
    ],
    faq: [
      { q: "What does a project cost?", a: "Fees depend on scope. After a free site visit we'll send a clear proposal with fixed stages." },
      { q: "Do you handle planning permission?", a: "Yes, we prepare and submit applications and liaise with the council for you." },
      { q: "Can you work on a single room?", a: "Yes. We take on single rooms as well as whole houses." },
    ],
    pricing: undefined,
    ctaHeading: "Start your project",
    ctaLabel: "Book a consultation",
    galleryTitle: "Selected projects",
    copy: { services: "What we do", aboutEyebrow: "The studio", aboutHeading: "Light, materials and proportion", proof: "From our clients", ctaText: "Tell us about your home and your plans. The first site visit is free.", secondaryCta: "View projects", servicesPage: "Services", servicesHero: "Architecture & interiors" },
    home: ["gallery", "services", "about", "testimonials"],
    pages: ["portfolio", "services", "about", "contact"],
  }),
  niche("trades", {
    key: "electrician", label: "Electrician", noun: "Electrical", photos: "electrician",
    keywords: ["electrician", "electrical", "rewire", "rewiring", "fuse board", "consumer unit", "ev charger", "eicr"],
    palette: { primary: "#d97706", background: "#ffffff", surface: "#f7f5f0", text: "#16130f" }, fonts: ["bricolage", "inter"],
    eyebrow: "NICEIC-approved electricians",
    headlines: ["Safe, certified electrical work", "Electrics done properly, first time", "Your local, approved electricians"],
    intro: "Rewires, fuse boards, EV chargers and fault-finding for homes and businesses, all certified, insured and tidied up afterwards.",
    services: [
      { icon: "zap", title: "Fault finding & repairs", text: "Tripping circuits, dead sockets or flickering lights traced and fixed safely." },
      { icon: "shield", title: "Fuse board upgrades", text: "Modern consumer units with full RCD protection and certification." },
      { icon: "home", title: "Rewires", text: "Full and partial rewires planned to cause as little disruption as possible." },
      { icon: "truck", title: "EV chargers", text: "Approved home charger installations, with grant advice where available." },
      { icon: "sun", title: "Lighting", text: "Indoor and outdoor lighting design and installation." },
      { icon: "check", title: "EICR testing", text: "Electrical safety certificates for landlords, buyers and businesses." },
    ],
    about: "Every job is carried out by qualified, approved electricians and comes with the right certification. We turn up on time, explain what we're doing, and leave your home as we found it.",
    bullets: ["NICEIC approved", "Fully insured", "All work certified"],
    stats: [{ value: "Same-day", label: "Emergency call-outs" }, { value: "Certified", label: "Every job" }, { value: "Fixed", label: "Written quotes" }],
    testimonials: [
      { quote: "Replaced our fuse board in a day and left everything spotless. Really professional.", name: "Gary P.", role: "Homeowner" },
      { quote: "Clear quote, on time and great value. They've done three jobs for us now.", name: "Sophie D.", role: "Landlord" },
      { quote: "Our EV charger was installed quickly and they explained everything.", name: "Rachel K.", role: "EV charger" },
    ],
    faq: [
      { q: "Are you NICEIC approved?", a: "Yes, and every job comes with the appropriate certificate." },
      { q: "Do you do emergency call-outs?", a: "Yes. Call us and we'll aim to be with you the same day." },
      { q: "Do you charge for quotes?", a: "No. Quotes are free and fixed in writing before we start." },
    ],
    pricing: undefined,
    ctaHeading: "Get a free, fixed quote",
    ctaLabel: "Get a quote",
    galleryTitle: "Recent work",
    copy: { services: "Electrical services", aboutEyebrow: "Why us", aboutHeading: "Qualified, certified and tidy", proof: "Customer reviews", ctaText: "Tell us what you need and we'll reply the same day with a clear price.", secondaryCta: "Our services", servicesPage: "Services", servicesHero: "Electrical services" },
    home: ["services", "about", "stats", "testimonials", "faq"],
    pages: ["services", "about", "contact"],
  }),
  niche("trades", {
    key: "plumber", label: "Plumbing & heating", noun: "Plumbing", photos: "plumber",
    keywords: ["plumber", "plumbing", "boiler", "heating engineer", "central heating", "gas safe", "leak", "bathroom fitter", "bathroom installation"],
    palette: { primary: "#1d4ed8", background: "#ffffff", surface: "#f1f4fb", text: "#0e1526" }, fonts: ["bricolage", "inter"],
    eyebrow: "Gas Safe plumbing & heating",
    headlines: ["Plumbing and heating, sorted", "Warm homes, working showers", "Fast, friendly, Gas Safe registered"],
    intro: "Boiler installs, servicing, leaks and bathroom fitting from Gas Safe registered engineers who turn up when they say they will.",
    services: [
      { icon: "zap", title: "Boiler installation", text: "Energy-efficient boilers fitted with up to 10 years' manufacturer warranty." },
      { icon: "wrench", title: "Repairs & servicing", text: "Annual servicing and fast repairs to keep your heating running safely." },
      { icon: "droplet", title: "Leaks & emergencies", text: "Burst pipes and leaks fixed quickly, with same-day call-outs." },
      { icon: "home", title: "Bathrooms", text: "Complete bathroom design and installation, managed from start to finish." },
    ],
    about: "We're Gas Safe registered engineers who care about doing the job properly. You'll get a clear price up front, a heads-up before we arrive and a tidy home when we leave.",
    bullets: ["Gas Safe registered", "Fixed-price quotes", "12-month workmanship guarantee"],
    stats: [{ value: "Same-day", label: "Emergency call-outs" }, { value: "10 yr", label: "Boiler warranties" }, { value: "Gas Safe", label: "Registered" }],
    testimonials: [
      { quote: "New boiler fitted in a day, explained everything and left the place spotless.", name: "Mark T.", role: "Boiler installation" },
      { quote: "Came out the same evening for a burst pipe. Genuine lifesavers.", name: "Laura S.", role: "Emergency call-out" },
      { quote: "Our new bathroom is beautiful. Great communication throughout.", name: "Chris & Dee", role: "Bathroom fit" },
    ],
    faq: [
      { q: "Are you Gas Safe registered?", a: "Yes. You can check our registration number with Gas Safe at any time." },
      { q: "How quickly can you come out?", a: "For emergencies we aim to be with you the same day." },
      { q: "Do you offer finance on boilers?", a: "Yes, flexible finance is available on new boiler installations." },
    ],
    pricing: undefined,
    ctaHeading: "Get a free quote",
    ctaLabel: "Get a quote",
    galleryTitle: "Recent installations",
    copy: { services: "Plumbing & heating", aboutEyebrow: "Why us", aboutHeading: "On time, on budget, no mess", proof: "Customer reviews", ctaText: "Send us a few details and we'll come back with a fixed price.", secondaryCta: "Our services", servicesPage: "Services", servicesHero: "Plumbing & heating services" },
    home: ["services", "about", "stats", "testimonials", "faq"],
    pages: ["services", "about", "contact"],
  }),
  niche("trades", {
    key: "builder", label: "Builders & renovation", noun: "Build", photos: "build",
    keywords: ["builder", "builders", "building company", "construction", "extension", "extensions", "renovation", "loft conversion", "refurbish", "joiner", "carpenter", "carpentry"],
    palette: { primary: "#b45309", background: "#faf9f7", surface: "#f1eee9", text: "#1a1714" }, fonts: ["manrope", "inter"],
    eyebrow: "Builders & renovation specialists",
    headlines: ["Extensions and renovations, built properly", "Building homes people love living in", "From first sketch to final finish"],
    intro: "Extensions, loft conversions and full renovations, with one project manager, a fixed schedule and a site you'll be happy to walk around.",
    services: [
      { icon: "home", title: "Extensions", text: "Single and double-storey extensions designed, managed and built by one team." },
      { icon: "hammer", title: "Loft conversions", text: "Dormer, hip-to-gable and Velux conversions that add space and value." },
      { icon: "wrench", title: "Renovations", text: "Whole-house refurbishments, kitchens and structural alterations." },
      { icon: "check", title: "Project management", text: "Planning, building control and trades coordinated for you." },
    ],
    about: "We're a family-run building company that's grown by recommendation. Every project has a dedicated manager, a clear schedule and weekly updates, so you always know what's happening.",
    bullets: ["Fully insured", "Dedicated project manager", "Building control handled"],
    stats: [{ value: "Fixed", label: "Price contracts" }, { value: "Weekly", label: "Progress updates" }, { value: "10 yr", label: "Structural guarantee" }],
    testimonials: [
      { quote: "Our extension was finished on time and the quality is outstanding.", name: "James & Ruth", role: "Kitchen extension" },
      { quote: "Clean, organised and great to deal with. We'd use them again tomorrow.", name: "Priya K.", role: "Loft conversion" },
      { quote: "They managed everything, including the planning. Brilliant team.", name: "Neil S.", role: "Full renovation" },
    ],
    faq: [
      { q: "Do you handle planning permission?", a: "Yes. We work with architects and manage planning and building control for you." },
      { q: "How long does an extension take?", a: "Most single-storey extensions take 10 to 14 weeks from start on site." },
      { q: "Are your prices fixed?", a: "Yes. You'll receive a detailed fixed-price quote before any work starts." },
    ],
    pricing: undefined,
    ctaHeading: "Tell us about your project",
    ctaLabel: "Get a quote",
    galleryTitle: "Recent projects",
    copy: { services: "What we build", aboutEyebrow: "About us", aboutHeading: "One team from start to finish", proof: "From homeowners we've built for", ctaText: "Send us a few details and we'll arrange a free site visit.", secondaryCta: "Our projects", servicesPage: "Services", servicesHero: "Extensions, lofts and renovations" },
    home: ["services", "about", "gallery", "testimonials"],
    pages: ["services", "portfolio", "about", "contact"],
  }),
  niche("trades", {
    key: "garage", label: "Garage & mechanic", noun: "Motors", photos: "garage",
    keywords: ["garage", "mechanic", "mot", "car service", "car repair", "auto repair", "tyres", "motor", "vehicle"],
    palette: { primary: "#dc2626", background: "#ffffff", surface: "#f4f4f5", text: "#111113" }, fonts: ["bricolage", "inter"],
    eyebrow: "Independent garage",
    headlines: ["Honest repairs. Fair prices.", "Your car, in good hands", "MOTs, servicing and repairs you can trust"],
    intro: "MOTs, servicing and repairs on all makes and models, with main-dealer quality at independent prices and no work done without your say-so.",
    services: [
      { icon: "check", title: "MOT testing", text: "Fast MOTs while you wait, with free retests within 10 working days." },
      { icon: "wrench", title: "Servicing", text: "Manufacturer-schedule servicing that protects your warranty." },
      { icon: "zap", title: "Diagnostics", text: "Warning lights and faults traced with the latest diagnostic equipment." },
      { icon: "shield", title: "Brakes & tyres", text: "Brakes, tyres and suspension checked, quoted and fitted the same day." },
    ],
    about: "We're an independent, family-run garage. We'll always call before doing extra work, show you the old parts and explain everything in plain English.",
    bullets: ["All makes and models", "Courtesy cars", "12-month parts and labour warranty"],
    stats: [{ value: "Same-day", label: "Most repairs" }, { value: "12 mo", label: "Parts & labour warranty" }, { value: "Free", label: "MOT retests" }],
    testimonials: [
      { quote: "Honest, quick and fairly priced. Finally a garage I trust.", name: "Paul R.", role: "Customer" },
      { quote: "They called before doing any extra work and saved me a fortune.", name: "Jade W.", role: "Service customer" },
      { quote: "MOT done while I had a coffee. Great service.", name: "Ahmed K.", role: "MOT customer" },
    ],
    faq: [
      { q: "Can I wait while my car is MOT'd?", a: "Yes, most MOTs take under an hour and we have a comfortable waiting area." },
      { q: "Will servicing with you affect my warranty?", a: "No. We service to the manufacturer's schedule using approved parts." },
      { q: "Do you offer a courtesy car?", a: "Yes, subject to availability. Just ask when you book." },
    ],
    pricing: undefined,
    ctaHeading: "Book your MOT or service",
    ctaLabel: "Book in",
    galleryTitle: "In the workshop",
    hours: "Mon–Fri 8am–6pm · Sat 8am–1pm",
    copy: { services: "What we do", aboutEyebrow: "About us", aboutHeading: "No surprises, ever", proof: "Customer reviews", ctaText: "Choose a day that suits you, or ask us for a quote.", secondaryCta: "Services", servicesPage: "Services", servicesHero: "MOTs, servicing and repairs" },
    home: ["services", "about", "stats", "testimonials"],
    pages: ["services", "about", "contact"],
  }),
  niche("events", {
    key: "florist", label: "Florist", noun: "Flowers", photos: "florist",
    keywords: ["florist", "flowers", "flower", "flower delivery", "flower shop", "bouquet", "bouquets", "floral"],
    palette: { primary: "#9d4b6a", background: "#fdf9f8", surface: "#f6ecee", text: "#23181c" }, fonts: ["fraunces", "dm-sans"],
    eyebrow: "Florist",
    headlines: ["Flowers that say it for you", "Seasonal flowers, beautifully arranged", "Fresh from the market, arranged with love"],
    intro: "Seasonal bouquets, wedding flowers and same-day local delivery, arranged by hand with flowers chosen fresh from the market each morning.",
    services: [
      { icon: "gift", title: "Bouquets & gifts", text: "Hand-tied bouquets in season, ready to collect or delivered the same day." },
      { icon: "heart", title: "Wedding flowers", text: "Bridal bouquets, buttonholes and venue styling, designed around your day." },
      { icon: "star", title: "Events & corporate", text: "Weekly arrangements for offices, hotels and restaurants, plus event installations." },
      { icon: "leaf", title: "Sympathy flowers", text: "Thoughtful funeral tributes and sympathy arrangements, delivered with care." },
    ],
    about: "We buy fresh from the market every morning and arrange everything by hand. Every bouquet is made to order, so it looks its best when it arrives and lasts.",
    bullets: ["Same-day local delivery", "Seasonal, British-grown where possible", "Plastic-free wrapping"],
    stats: [{ value: "Same-day", label: "Local delivery" }, { value: "Daily", label: "Fresh from the market" }, { value: "0", label: "Plastic in our wrapping" }],
    testimonials: [
      { quote: "The most beautiful bouquet I've ever received. It lasted almost two weeks.", name: "Grace T.", role: "Birthday flowers" },
      { quote: "Our wedding flowers were a dream. Everyone asked who did them.", name: "Holly & Sam", role: "Wedding" },
      { quote: "Gorgeous weekly arrangements for our restaurant. Always on time.", name: "Marco B.", role: "Corporate client" },
    ],
    faq: [
      { q: "What time do I need to order for same-day delivery?", a: "Order before 1pm Monday to Saturday for same-day local delivery." },
      { q: "Can I choose specific flowers?", a: "Yes. Tell us your favourites and we'll do our best with what's in season." },
      { q: "How early should we book wedding flowers?", a: "Six to twelve months ahead is ideal, especially for summer weddings." },
    ],
    pricing: [
      { name: "Classic", price: "£45", period: "", description: "A generous hand-tied bouquet", features: ["Seasonal flowers", "Gift wrapped", "Card message"] },
      { name: "Luxe", price: "£75", period: "", description: "Our most loved", features: ["Premium stems", "Vase included", "Same-day delivery"], highlighted: true },
      { name: "Subscription", price: "£35", period: "/week", description: "Fresh flowers weekly", features: ["Weekly delivery", "Seasonal variety", "Pause anytime"] },
    ],
    ctaHeading: "Send flowers today",
    ctaLabel: "Order flowers",
    galleryTitle: "Recent arrangements",
    hours: "Mon–Sat 8am–5pm",
    copy: { services: "What we do", aboutEyebrow: "The shop", aboutHeading: "Fresh from the market, every morning", proof: "Kind words", ctaText: "Order before 1pm for same-day local delivery, or ask us about wedding flowers.", secondaryCta: "Shop bouquets", servicesPage: "Flowers", servicesHero: "Bouquets, weddings & events" },
    home: ["gallery", "services", "about", "testimonials"],
    pages: ["services", "about", "contact"],
  }),
  niche("general", {
    key: "pets", label: "Pet care & grooming", noun: "Pets", photos: "pets",
    keywords: ["dog groom", "grooming", "groomer", "pet", "pets", "dog walk", "dog walker", "dog walking", "cattery", "kennel", "doggy daycare", "puppy", "dog training"],
    palette: { primary: "#0f766e", background: "#fbfaf6", surface: "#eef4f1", text: "#14201d" }, fonts: ["bricolage", "dm-sans"],
    eyebrow: "Dog grooming & pet care",
    headlines: ["Happy pets, happy owners", "Pampered pets, every time", "Gentle care for your best friend"],
    intro: "Calm, patient grooming and care from people who adore animals. Your pet gets one-to-one attention and goes home looking and feeling great.",
    services: [
      { icon: "scissors", title: "Full groom", text: "Bath, blow-dry, breed-standard or custom cut, nails and ears." },
      { icon: "droplet", title: "Bath & tidy", text: "A refreshing bath, brush-out and tidy between full grooms." },
      { icon: "heart", title: "Puppy introductions", text: "Short, gentle sessions to help puppies enjoy being groomed." },
      { icon: "map", title: "Dog walking", text: "Insured, reliable walks in small groups or one-to-one." },
    ],
    about: "We're qualified groomers and lifelong animal lovers. We only take one dog at a time, so there are no cages, no stress and no rushing.",
    bullets: ["Qualified and insured", "One dog at a time", "Cage-free"],
    stats: [{ value: "1", label: "Dog at a time" }, { value: "0", label: "Cages, ever" }, { value: "Insured", label: "& first-aid trained" }],
    testimonials: [
      { quote: "Our nervous rescue dog actually wags his tail when we arrive. Amazing team.", name: "Emma F.", role: "Owner of Bear" },
      { quote: "Always looks gorgeous and smells amazing for days.", name: "Luke S.", role: "Owner of Poppy" },
      { quote: "Patient, kind and genuinely love what they do.", name: "Nadia R.", role: "Owner of Biscuit" },
    ],
    faq: [
      { q: "How long does a full groom take?", a: "Usually two to three hours, depending on breed, size and coat condition." },
      { q: "My dog is nervous. Can you help?", a: "Yes. We take things slowly, use calm handling and only groom one dog at a time." },
      { q: "Do you need my dog's vaccination details?", a: "Yes, please bring up-to-date vaccination records to the first appointment." },
    ],
    pricing: [
      { name: "Small dogs", price: "From £35", period: "", description: "Full groom", features: ["Bath and blow-dry", "Cut and style", "Nails and ears"] },
      { name: "Medium dogs", price: "From £45", period: "", description: "Full groom", features: ["Bath and blow-dry", "Cut and style", "Nails and ears", "Teeth clean"], highlighted: true },
      { name: "Large dogs", price: "From £60", period: "", description: "Full groom", features: ["Bath and blow-dry", "Cut and style", "Nails and ears"] },
    ],
    ctaHeading: "Book your pet in",
    ctaLabel: "Book now",
    galleryTitle: "Happy customers",
    hours: "Tue–Sat 8.30am–5pm",
    copy: { services: "Grooming and care", aboutEyebrow: "About us", aboutHeading: "One dog at a time, never rushed", proof: "From happy owners", ctaText: "Tell us about your pet and we'll find a time that suits you both.", secondaryCta: "Prices", servicesPage: "Services & prices", servicesHero: "Grooming & care" },
    home: ["services", "about", "gallery", "testimonials"],
    pages: ["services", "about", "contact"],
  }),
  niche("general", {
    key: "retail", label: "Shop & boutique", noun: "Store", photos: "retail",
    keywords: ["boutique", "shop", "store", "clothing", "fashion", "gift shop", "homeware", "retail", "concept store"],
    palette: { primary: "#1f1f1f", background: "#faf9f7", surface: "#f0eeea", text: "#151515" }, fonts: ["syne", "inter"],
    eyebrow: "Independent boutique",
    headlines: ["Thoughtfully chosen, made to last", "Find something you'll keep forever", "Small shop, good things"],
    intro: "An independent shop of clothing, homeware and gifts from small makers and brands we love. Come in and say hello.",
    services: [
      { icon: "star", title: "Clothing", text: "Considered everyday pieces and seasonal favourites, chosen for quality and fit." },
      { icon: "home", title: "Homeware", text: "Ceramics, textiles and objects from independent makers." },
      { icon: "gift", title: "Gifts", text: "Gifts for every occasion, wrapped beautifully for free." },
    ],
    about: "We opened the shop to bring together beautiful, well-made things from small brands and local makers. Everything is chosen by us, and we're always happy to help you find the right thing.",
    bullets: ["Independent makers", "Free gift wrapping", "Click and collect"],
    stats: [{ value: "40+", label: "Independent makers" }, { value: "Free", label: "Gift wrapping" }, { value: "7", label: "Days a week" }],
    testimonials: [
      { quote: "My favourite shop in town. Always something special and the staff are lovely.", name: "Rosie L.", role: "Customer" },
      { quote: "Beautifully curated and the gift wrapping is gorgeous.", name: "Ben T.", role: "Customer" },
      { quote: "I've found so many wonderful makers here.", name: "Amira K.", role: "Customer" },
    ],
    faq: [
      { q: "Do you sell online?", a: "We offer click and collect. Message us and we'll put items aside for you." },
      { q: "Can I return items?", a: "Yes, within 28 days with proof of purchase." },
      { q: "Do you stock local makers?", a: "Yes, and we're always on the lookout for new ones. Get in touch." },
    ],
    pricing: undefined,
    ctaHeading: "Come and visit",
    ctaLabel: "Visit us",
    galleryTitle: "In the shop",
    hours: "Mon–Sat 10am–5.30pm · Sun 11am–4pm",
    copy: { services: "What you'll find", aboutEyebrow: "The shop", aboutHeading: "Chosen with care", proof: "What customers say", ctaText: "Pop in, or message us to reserve something.", secondaryCta: "What we stock", servicesPage: "Shop", servicesHero: "What we stock" },
    home: ["about", "services", "gallery", "testimonials"],
    pages: ["services", "about", "contact"],
  }),
  niche("general", {
    key: "tutor", label: "Tutoring & education", noun: "Tutors", photos: "edu",
    keywords: ["tutor", "tutoring", "tuition", "lessons", "school", "nursery", "teacher", "gcse", "a level", "11+", "language school", "driving school", "music lessons"],
    palette: { primary: "#4338ca", background: "#ffffff", surface: "#f3f3fb", text: "#14142b" }, fonts: ["plus-jakarta", "inter"],
    eyebrow: "Tutoring",
    headlines: ["Confidence first, grades follow", "Tutoring that actually clicks", "Help your child reach their potential"],
    intro: "One-to-one and small-group tutoring from qualified teachers, online or in person, with progress reports after every session.",
    services: [
      { icon: "star", title: "Primary & 11+", text: "Building strong foundations in maths and English, plus focused 11+ preparation." },
      { icon: "award", title: "GCSE & A level", text: "Subject specialists for maths, sciences and English, with exam technique built in." },
      { icon: "globe", title: "Online lessons", text: "Interactive online sessions that are just as effective as being in the room." },
      { icon: "users", title: "Small groups", text: "Groups of up to four students for focused, affordable support." },
    ],
    about: "Our tutors are qualified teachers who know the curriculum inside out. We match every student with the right tutor and keep parents updated after every lesson.",
    bullets: ["Qualified teachers", "DBS checked", "Progress reports"],
    stats: [{ value: "1:1", label: "Or groups of four" }, { value: "DBS", label: "Checked tutors" }, { value: "Free", label: "First consultation" }],
    testimonials: [
      { quote: "My son went from a 4 to a 7 in maths and actually enjoys it now.", name: "Claire B.", role: "Parent" },
      { quote: "Patient, encouraging and really knows the exam inside out.", name: "Ethan M.", role: "A level student" },
      { quote: "Our daughter passed her 11+ with flying colours. Thank you!", name: "Raj & Meena", role: "Parents" },
    ],
    faq: [
      { q: "How do you match tutors?", a: "We talk to you about your child's needs, subjects and personality, then introduce the right tutor." },
      { q: "Do you offer online lessons?", a: "Yes. Online lessons use an interactive whiteboard and work brilliantly." },
      { q: "How often should my child have lessons?", a: "Most students have one hour a week, increasing before exams." },
    ],
    pricing: [
      { name: "Primary", price: "£38", period: "/hour", description: "Ages 5–11", features: ["Maths and English", "11+ preparation", "Progress reports"] },
      { name: "GCSE", price: "£45", period: "/hour", description: "Most popular", features: ["Subject specialists", "Exam technique", "Past papers", "Progress reports"], highlighted: true },
      { name: "A level", price: "£55", period: "/hour", description: "Ages 16–18", features: ["Specialist tutors", "University prep", "Progress reports"] },
    ],
    ctaHeading: "Book a free consultation",
    ctaLabel: "Book a free call",
    galleryTitle: "Learning with us",
    copy: { services: "How we help", aboutEyebrow: "About us", aboutHeading: "The right tutor makes all the difference", proof: "From parents and students", ctaText: "A free, no-obligation call to talk about your child's needs.", secondaryCta: "Subjects", servicesPage: "Subjects", servicesHero: "Subjects & prices" },
    home: ["services", "about", "testimonials", "faq"],
    pages: ["services", "about", "contact"],
  }),
];

// Business types added with the template library; a few build on earlier niches (e.g. retail).
const MORE: Industry[] = MORE_NICHES.map(([baseKey, def]) => {
  const base = [...BASE, ...NICHES].find((b) => b.key === baseKey);
  if (!base) throw new Error(`Unknown base industry ${baseKey}`);
  return { ...base, ...def, copy: { ...base.copy, ...def.copy } };
});
NICHES.push(...MORE);
NICHES.push(...EXTRA_NICHES.map(([baseKey, def]) => {
  const base = NICHES.find((b) => b.key === baseKey) ?? BASE.find((b) => b.key === baseKey);
  if (!base) throw new Error(`Unknown base industry ${baseKey}`);
  return { ...base, ...def, copy: { ...base.copy, ...def.copy } };
}));

// The business directory (business-directory.ts): hundreds more types, each hand-written.
NICHES.push(...BUSINESS_TYPES.map(([baseKey, def]) => {
  const base = NICHES.find((b) => b.key === baseKey) ?? BASE.find((b) => b.key === baseKey);
  if (!base) throw new Error(`Unknown base industry ${baseKey}`);
  return { ...base, ...def, copy: { ...base.copy, ...def.copy } };
}));

export const INDUSTRIES: Industry[] = [...NICHES, ...BASE];

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
/** "Pizza shops" also matches "pizza shop"; "Breweries" also "brewery"; "Coaches" also "coach". */
const forms = (phrase: string): string[] => {
  const words = plain(phrase).split(" ");
  const last = words.pop()!;
  const ends = new Set([last]);
  if (/ies$/.test(last)) ends.add(last.slice(0, -3) + "y");
  else if (/(ch|sh|x|ss)es$/.test(last)) ends.add(last.slice(0, -2));
  else if (/[^s]s$/.test(last)) ends.add(last.slice(0, -1));
  return [...ends].map((e) => [...words, e].join(" "));
};
// Every name a business type goes by: its label and the directory's names for it, longest first.
let PHRASES: [phrase: string, key: string][] | null = null;
const longestFirst = (list: [string, string][]) => list.sort((a, b) => b[0].length - a[0].length);
const phrases = () => PHRASES ??= [
  ...longestFirst([
    ...BUSINESS_DIRECTORY.flatMap((g) => g.items.flatMap(([label, key]) => forms(label).map((f) => [f, key] as [string, string]))),
    ...INDUSTRIES.filter((i) => i.key !== "general").flatMap((i) => forms(i.label).map((f) => [f, i.key] as [string, string])),
  ]),
  // Then two-word keywords, specific enough to name a business too ("wedding photography").
  ...longestFirst(BUSINESS_TYPES.flatMap(([, def]) => def.keywords.filter((k) => k.includes(" ")).map((k) => [plain(k), def.key] as [string, string]))),
];

export function detectIndustry(text: string): Industry {
  // In a short description, a business named outright ("we're a fish and chip shop") wins
  // over keyword guessing. Whole websites mention too many things for that to be safe.
  if (text.length <= 240) {
    const said = ` ${plain(text)} `;
    const named = phrases().find(([p]) => said.includes(` ${p} `));
    if (named) return INDUSTRIES.find((i) => i.key === named[1])!;
  }
  const t = " " + text.toLowerCase() + " ";
  let best: Industry | null = null;
  let bestScore = 0;
  for (const ind of INDUSTRIES) {
    let score = 0;
    // Keywords must start at a word boundary ("app" shouldn't match "happy").
    for (const k of ind.keywords) if (new RegExp("(^|[^a-z])" + k.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(t)) score += k.length > 5 ? 2 : 1;
    if (NICHES.includes(ind)) score *= 1.5; // specific beats generic
    if (score > bestScore) { best = ind; bestScore = score; }
  }
  return best ?? INDUSTRIES[INDUSTRIES.length - 1];
}

// ------------------------------------------------------------------ design personality
/**
 * Each business type gets a design personality so sites don't all share one layout:
 * - editorial: big serif-led type, numbered service lists, one spotlight review
 * - bold: a moving ticker band, a bento grid of services, punchy contrast
 * - soft: calm cards, generous spacing, gentle motion
 */
export type Look = "editorial" | "bold" | "soft";
const LOOKS: Record<string, Look> = {
  bakery: "editorial", cafe: "editorial", hotel: "editorial", florist: "editorial", interiors: "editorial",
  photographer: "editorial", law: "editorial", restaurant: "editorial", creative: "editorial", property: "editorial", events: "editorial",
  barber: "bold", fitness: "bold", garage: "bold", electrician: "bold", plumber: "bold", builder: "bold", tech: "bold", trades: "bold", landscaping: "bold", retail: "bold",
  yoga: "soft", dental: "soft", hair: "soft", pets: "soft", tutor: "soft", accountant: "soft", beauty: "soft", health: "soft",
  cleaning: "soft", professional: "soft", general: "soft",
  bar: "editorial", brewery: "bold", vineyard: "editorial", streetfood: "bold", catering: "editorial",
  physio: "soft", counselling: "soft", vet: "soft", optician: "editorial", lifecoach: "editorial",
  nails: "soft", tattoo: "bold", removals: "bold", solar: "bold", decorator: "editorial", roofer: "bold", detailing: "bold",
  agency: "bold", itsupport: "soft", consultant: "editorial", financial: "soft", recruitment: "bold",
  videographer: "editorial", musician: "bold", artist: "editorial", author: "editorial", freelancer: "editorial",
  jewellery: "editorial", bookshop: "editorial", holidaylet: "editorial", tours: "editorial", venue: "editorial",
  nursery: "soft", driving: "bold", musicteacher: "soft", charity: "soft", church: "soft", sportsclub: "bold",
};
export const lookFor = (ind: Pick<Industry, "key">): Look => LOOKS[ind.key] ?? "soft";
