import type { FontKey, IconKey } from "./schema";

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
};

export const INDUSTRIES: Industry[] = [
  {
    key: "landscaping", label: "Landscaping & gardens", noun: "Landscapes",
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
    stats: [{ value: "15+", label: "Years designing gardens" }, { value: "600+", label: "Projects completed" }, { value: "4.9★", label: "Average client rating" }],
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
    key: "restaurant", label: "Restaurant & café", noun: "Kitchen",
    keywords: ["restaurant", "cafe", "café", "bistro", "bar", "pub", "bakery", "coffee", "food", "dining", "pizzeria", "kitchen"],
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
    stats: [{ value: "2,000+", label: "Happy guests a month" }, { value: "12", label: "Local suppliers" }, { value: "4.8★", label: "Guest rating" }],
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
    key: "trades", label: "Trades & home services", noun: "Services",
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
    stats: [{ value: "20+", label: "Years in business" }, { value: "3,000+", label: "Jobs completed" }, { value: "5★", label: "Average review" }],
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
    key: "cleaning", label: "Cleaning services", noun: "Cleaning",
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
    stats: [{ value: "1,200+", label: "Homes cleaned monthly" }, { value: "98%", label: "Customers rebook" }, { value: "4.9★", label: "Rating" }],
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
    key: "beauty", label: "Salon, beauty & wellness", noun: "Studio",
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
    stats: [{ value: "10+", label: "Years experience" }, { value: "8", label: "Expert therapists" }, { value: "4.9★", label: "Client rating" }],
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
    key: "fitness", label: "Fitness & coaching", noun: "Fitness",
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
    stats: [{ value: "500+", label: "Members trained" }, { value: "40", label: "Classes weekly" }, { value: "92%", label: "Hit their goals" }],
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
    key: "health", label: "Health & clinics", noun: "Clinic",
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
    stats: [{ value: "25+", label: "Years combined experience" }, { value: "10,000+", label: "Patients treated" }, { value: "4.9★", label: "Patient rating" }],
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
    key: "professional", label: "Professional services", noun: "Partners",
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
    stats: [{ value: "30+", label: "Years of expertise" }, { value: "800+", label: "Clients supported" }, { value: "98%", label: "Client retention" }],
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
    key: "creative", label: "Portfolio & creative", noun: "Studio",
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
    stats: [{ value: "10+", label: "Years creating" }, { value: "250+", label: "Projects delivered" }, { value: "40", label: "Brands worked with" }],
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
    key: "property", label: "Property & real estate", noun: "Estates",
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
    stats: [{ value: "1,500+", label: "Homes sold" }, { value: "21", label: "Days average to offer" }, { value: "4.9★", label: "Client rating" }],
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
    key: "tech", label: "Tech, SaaS & agencies", noun: "Labs",
    keywords: ["software", "saas", "app", "startup", "agency", "marketing", "digital", "tech", "ai ", "platform", "developer", "web design", "seo"],
    palette: { primary: "#5b4cf0", background: "#ffffff", surface: "#f5f5fb", text: "#0f0f1a" }, fonts: ["space-grotesk", "inter"],
    eyebrow: "Built for modern teams",
    headlines: ["Do more with less effort", "The smarter way to grow", "Ship faster. Grow faster."],
    intro: "Powerful tools and expert support that help ambitious teams save time, reduce costs and grow with confidence.",
    services: [
      { icon: "zap", title: "Fast setup", text: "Get up and running in minutes, not weeks." },
      { icon: "chart", title: "Real-time insights", text: "Dashboards that show what's working at a glance." },
      { icon: "shield", title: "Secure by default", text: "Enterprise-grade security and privacy built in." },
      { icon: "users", title: "Built for teams", text: "Collaborate seamlessly with roles and permissions." },
      { icon: "code", title: "Integrations", text: "Connect the tools you already use." },
      { icon: "globe", title: "Global support", text: "Real humans ready to help, wherever you are." },
    ],
    about: "We started with a simple frustration: the tools we needed were complicated and slow. So we built something better, designed around how modern teams actually work.",
    bullets: ["Free 14-day trial", "No credit card required", "Cancel anytime"],
    stats: [{ value: "10k+", label: "Teams onboard" }, { value: "99.9%", label: "Uptime" }, { value: "4.8★", label: "Customer rating" }],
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
    key: "events", label: "Weddings & events", noun: "Events",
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
    stats: [{ value: "350+", label: "Events delivered" }, { value: "12", label: "Years experience" }, { value: "5★", label: "Average review" }],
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
    key: "general", label: "General business", noun: "Co.",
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
    stats: [{ value: "10+", label: "Years in business" }, { value: "1,000+", label: "Happy customers" }, { value: "4.9★", label: "Average rating" }],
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
    ctaHeading: "Get in touch today",
    ctaLabel: "Get in touch",
    imageWords: ["business", "team", "office", "work"], galleryTitle: "Gallery",
  },
];

export function detectIndustry(text: string): Industry {
  const t = " " + text.toLowerCase() + " ";
  let best: Industry | null = null;
  let bestScore = 0;
  for (const ind of INDUSTRIES) {
    let score = 0;
    // Keywords must start at a word boundary ("app" shouldn't match "happy").
    for (const k of ind.keywords) if (new RegExp("(^|[^a-z])" + k.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(t)) score += k.length > 5 ? 2 : 1;
    if (score > bestScore) { best = ind; bestScore = score; }
  }
  return best ?? INDUSTRIES[INDUSTRIES.length - 1];
}
