import { anyPhoto } from "./photos";
import { ICONS, newId, normalizeProps, type Section, type SectionType } from "./schema";

export type Field =
  | { key: string; label: string; kind: "text" | "textarea" | "image" | "link" | "boolean" | "color" }
  | { key: string; label: string; kind: "select"; options: { value: string; label: string }[] }
  | { key: string; label: string; kind: "stringList"; itemLabel: string }
  | { key: string; label: string; kind: "list"; itemLabel: string; fields: Field[]; newItem: Record<string, unknown> };

export const img = (seed: string, w = 1200, h = 800) => anyPhoto(seed, w, h);

const iconOptions = ICONS.map((i) => ({ value: i, label: i }));

export const SECTION_LIBRARY: Record<SectionType, { label: string; description: string; fields: Field[]; defaults: () => Record<string, unknown> }> = {
  hero: {
    label: "Hero",
    description: "Big headline, intro and buttons",
    fields: [
      { key: "eyebrow", label: "Small label", kind: "text" },
      { key: "heading", label: "Headline", kind: "textarea" },
      { key: "subheading", label: "Intro text", kind: "textarea" },
      { key: "primaryCta", label: "Main button", kind: "link" },
      { key: "secondaryCta", label: "Second button", kind: "link" },
      { key: "image", label: "Image", kind: "image" },
      { key: "layout", label: "Layout", kind: "select", options: [
        { value: "split", label: "Text + image" }, { value: "centered", label: "Centred" }, { value: "image-bg", label: "Full image background" }, { value: "editorial", label: "Editorial (big type, wide photo)" }, { value: "gradient", label: "Animated gradient" }, { value: "zoom", label: "Zoom-in photo (grows as you scroll)" } ] },
    ],
    defaults: () => ({
      eyebrow: "Welcome", heading: "A headline that says what you do", subheading: "One or two sentences that explain who you help and why they should choose you.",
      primaryCta: { label: "Get started", href: "/contact" }, secondaryCta: { label: "Learn more", href: "#" }, image: img("hero-" + newId("")), layout: "split",
    }),
  },
  features: {
    label: "Services / features",
    description: "A grid of cards with icons",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "subheading", label: "Intro", kind: "textarea" },
      { key: "variant", label: "Style", kind: "select", options: [{ value: "cards", label: "Cards with icons" }, { value: "list", label: "Numbered list" }, { value: "bento", label: "Feature mosaic" }] },
      { key: "columns", label: "Columns (cards style)", kind: "select", options: [{ value: "2", label: "2" }, { value: "3", label: "3" }, { value: "4", label: "4" }] },
      { key: "items", label: "Cards", kind: "list", itemLabel: "Card", newItem: { icon: "sparkles", title: "New item", text: "Describe this item." }, fields: [
        { key: "icon", label: "Icon", kind: "select", options: iconOptions },
        { key: "title", label: "Title", kind: "text" },
        { key: "text", label: "Text", kind: "textarea" },
      ] },
    ],
    defaults: () => ({
      heading: "What we offer", subheading: "", columns: 3, variant: "cards",
      items: [
        { icon: "sparkles", title: "First service", text: "A short description of this service." },
        { icon: "shield", title: "Second service", text: "A short description of this service." },
        { icon: "clock", title: "Third service", text: "A short description of this service." },
      ],
    }),
  },
  textImage: {
    label: "Text + image",
    description: "A story block with a photo",
    fields: [
      { key: "eyebrow", label: "Small label", kind: "text" },
      { key: "heading", label: "Heading", kind: "text" },
      { key: "text", label: "Text", kind: "textarea" },
      { key: "bullets", label: "Bullet points", kind: "stringList", itemLabel: "Point" },
      { key: "image", label: "Image", kind: "image" },
      { key: "imageSide", label: "Image side", kind: "select", options: [{ value: "right", label: "Right" }, { value: "left", label: "Left" }] },
      { key: "cta", label: "Button", kind: "link" },
    ],
    defaults: () => ({ eyebrow: "About us", heading: "Our story", text: "Tell visitors who you are, what you believe and what makes you different.", bullets: [], image: img("about-" + newId("")), imageSide: "right", cta: { label: "", href: "#" } }),
  },
  stats: {
    label: "Stats",
    description: "Key numbers in a row",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "items", label: "Numbers", kind: "list", itemLabel: "Stat", newItem: { value: "100+", label: "Label" }, fields: [
        { key: "value", label: "Value", kind: "text" }, { key: "label", label: "Label", kind: "text" } ] },
    ],
    defaults: () => ({ heading: "", items: [{ value: "10+", label: "Years experience" }, { value: "500+", label: "Happy clients" }, { value: "4.9★", label: "Average rating" }] }),
  },
  gallery: {
    label: "Gallery",
    description: "A grid of photos",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "subheading", label: "Intro", kind: "textarea" },
      { key: "variant", label: "Style", kind: "select", options: [{ value: "grid", label: "Mosaic with one big photo" }, { value: "masonry", label: "Masonry (mixed heights)" }, { value: "filmstrip", label: "Filmstrip (photos glide past)" }] },
      { key: "images", label: "Images", kind: "list", itemLabel: "Image", newItem: { src: img("g-" + Date.now()), caption: "" }, fields: [
        { key: "src", label: "Image", kind: "image" }, { key: "caption", label: "Caption", kind: "text" } ] },
    ],
    defaults: () => ({ heading: "Our work", subheading: "", variant: "grid", images: [1, 2, 3, 4, 5].map((n) => ({ src: img("gallery-" + n + newId(""), 900, 700), caption: "" })) }),
  },
  testimonials: {
    label: "Testimonials",
    description: "Quotes from happy customers",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "variant", label: "Style", kind: "select", options: [{ value: "cards", label: "Cards" }, { value: "spotlight", label: "One big quote" }] },
      { key: "items", label: "Testimonials", kind: "list", itemLabel: "Testimonial", newItem: { quote: "A great experience.", name: "Customer name", role: "" }, fields: [
        { key: "quote", label: "Quote", kind: "textarea" }, { key: "name", label: "Name", kind: "text" }, { key: "role", label: "Role / location", kind: "text" } ] },
    ],
    defaults: () => ({ heading: "Kind words from our customers", variant: "cards", items: [
      { quote: "Professional, friendly and the results speak for themselves.", name: "Sarah M.", role: "Customer" },
      { quote: "I wouldn't hesitate to recommend them to anyone.", name: "James T.", role: "Customer" },
      { quote: "Fantastic service from start to finish.", name: "Priya K.", role: "Customer" } ] }),
  },
  pricing: {
    label: "Pricing",
    description: "Packages or price list",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "subheading", label: "Intro", kind: "textarea" },
      { key: "plans", label: "Packages", kind: "list", itemLabel: "Package", newItem: { name: "Package", price: "£99", period: "", description: "", features: ["Feature"], cta: { label: "Choose", href: "/contact" }, highlighted: false }, fields: [
        { key: "name", label: "Name", kind: "text" }, { key: "price", label: "Price", kind: "text" }, { key: "period", label: "Period (e.g. /month)", kind: "text" },
        { key: "description", label: "Description", kind: "text" }, { key: "features", label: "Includes", kind: "stringList", itemLabel: "Feature" },
        { key: "cta", label: "Button", kind: "link" }, { key: "highlighted", label: "Highlight this package", kind: "boolean" } ] },
    ],
    defaults: () => ({ heading: "Simple, transparent pricing", subheading: "", plans: [
      { name: "Essential", price: "£49", period: "", description: "For smaller jobs", features: ["Consultation", "Standard service"], cta: { label: "Enquire", href: "/contact" }, highlighted: false },
      { name: "Premium", price: "£99", period: "", description: "Our most popular option", features: ["Everything in Essential", "Priority booking", "Aftercare"], cta: { label: "Enquire", href: "/contact" }, highlighted: true },
      { name: "Complete", price: "£199", period: "", description: "The full package", features: ["Everything in Premium", "Dedicated contact"], cta: { label: "Enquire", href: "/contact" }, highlighted: false } ] }),
  },
  team: {
    label: "Team",
    description: "People behind the business",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "subheading", label: "Intro", kind: "textarea" },
      { key: "members", label: "Team members", kind: "list", itemLabel: "Person", newItem: { name: "Name", role: "Role", image: img("person-" + Date.now(), 600, 700) }, fields: [
        { key: "name", label: "Name", kind: "text" }, { key: "role", label: "Role", kind: "text" }, { key: "image", label: "Photo", kind: "image" } ] },
    ],
    defaults: () => ({ heading: "Meet the team", subheading: "", members: ["Alex Morgan|Founder", "Sam Patel|Operations", "Jo Williams|Lead specialist"].map((s, i) => { const [name, role] = s.split("|"); return { name, role, image: img("team-" + i + newId(""), 600, 700) }; }) }),
  },
  faq: {
    label: "FAQ",
    description: "Common questions and answers",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "items", label: "Questions", kind: "list", itemLabel: "Question", newItem: { q: "New question?", a: "Answer." }, fields: [
        { key: "q", label: "Question", kind: "text" }, { key: "a", label: "Answer", kind: "textarea" } ] },
    ],
    defaults: () => ({ heading: "Frequently asked questions", items: [
      { q: "How do I book?", a: "Get in touch using the contact form and we'll reply within one working day." },
      { q: "Which areas do you cover?", a: "We cover the local area and surrounding towns." },
      { q: "Are you insured?", a: "Yes, we're fully insured for all work we carry out." } ] }),
  },
  cta: {
    label: "Call to action",
    description: "A bold banner with a button",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "text", label: "Text", kind: "textarea" },
      { key: "button", label: "Button", kind: "link" },
    ],
    defaults: () => ({ heading: "Ready to get started?", text: "Tell us what you need and we'll get back to you quickly.", button: { label: "Get in touch", href: "/contact" } }),
  },
  marquee: {
    label: "Moving ticker",
    description: "A band of short phrases that scrolls across the page",
    fields: [{ key: "items", label: "Phrases", kind: "stringList", itemLabel: "Phrase" }],
    defaults: () => ({ items: ["Free quotes", "Fully insured", "Local and friendly", "Fast turnaround"] }),
  },
  story: {
    label: "Scroll story",
    description: "Full-screen scenes that play one after another as visitors scroll",
    fields: [
      { key: "eyebrow", label: "Small label", kind: "text" },
      { key: "heading", label: "Opening line", kind: "text" },
      { key: "scenes", label: "Scenes", kind: "list", itemLabel: "Scene", newItem: { title: "Next.", text: "", detail: "", image: img("story-" + Date.now(), 2000, 1300) }, fields: [
        { key: "title", label: "Big word", kind: "text" }, { key: "text", label: "Caption", kind: "textarea" },
        { key: "detail", label: "Small detail (e.g. 18 g · 25 seconds)", kind: "text" }, { key: "image", label: "Photo", kind: "image" } ] },
    ],
    defaults: () => ({ eyebrow: "How it's made", heading: "Scroll to see how we do it", scenes: [
      { title: "Chosen.", text: "It starts with the best ingredients we can find.", detail: "Step 01", image: img("story-a" + newId(""), 2000, 1300) },
      { title: "Crafted.", text: "Then made by hand, slowly and carefully.", detail: "Step 02", image: img("story-b" + newId(""), 2000, 1300) },
      { title: "Yours.", text: "Finished, checked and ready for you.", detail: "Step 03", image: img("story-c" + newId(""), 2000, 1300) } ] }),
  },
  showcase: {
    label: "3D showcase",
    description: "A pinned stage where each item brings its own colour, big word and turning photo",
    fields: [
      { key: "eyebrow", label: "Small label", kind: "text" },
      { key: "heading", label: "Heading", kind: "text" },
      { key: "variant", label: "Style", kind: "select", options: [{ value: "word", label: "Giant word behind the photo" }, { value: "stage", label: "Big number with a turning photo" }] },
      { key: "items", label: "Items", kind: "list", itemLabel: "Item", newItem: { title: "New item", value: "", text: "", image: img("show-" + Date.now(), 900, 900), color: "#2b2b2b" }, fields: [
        { key: "title", label: "Name", kind: "text" }, { key: "value", label: "Big number (stage style)", kind: "text" }, { key: "text", label: "Description", kind: "textarea" },
        { key: "image", label: "Photo", kind: "image" }, { key: "color", label: "Background colour", kind: "color" } ] },
    ],
    defaults: () => ({ eyebrow: "Our favourites", heading: "", variant: "word", items: [
      { title: "Classic", value: "01", text: "The one everyone comes back for.", image: img("show-a" + newId(""), 900, 900), color: "#3b2a22" },
      { title: "Seasonal", value: "02", text: "Changes with whatever's best right now.", image: img("show-b" + newId(""), 900, 900), color: "#c96f4a" },
      { title: "Signature", value: "03", text: "Only made here, and worth the trip.", image: img("show-c" + newId(""), 900, 900), color: "#ece6dc" } ] }),
  },
  orbit: {
    label: "3D carousel",
    description: "A ring of photos that turns in 3D as visitors scroll",
    fields: [
      { key: "eyebrow", label: "Small label", kind: "text" },
      { key: "heading", label: "Heading", kind: "text" },
      { key: "text", label: "Intro", kind: "textarea" },
      { key: "images", label: "Photos", kind: "list", itemLabel: "Photo", newItem: { src: img("orbit-" + Date.now(), 700, 900), caption: "" }, fields: [
        { key: "src", label: "Image", kind: "image" }, { key: "caption", label: "Caption", kind: "text" } ] },
    ],
    defaults: () => ({ eyebrow: "Take a look", heading: "A closer look at our work", text: "", images: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ src: img("orbit-" + n + newId(""), 700, 900), caption: "" })) }),
  },
  depth: {
    label: "Fly-through",
    description: "Photos rush past towards the viewer as they scroll, then your message lands",
    fields: [
      { key: "eyebrow", label: "Small label", kind: "text" },
      { key: "heading", label: "Heading", kind: "text" },
      { key: "text", label: "Text", kind: "textarea" },
      { key: "cta", label: "Button", kind: "link" },
      { key: "images", label: "Photos", kind: "list", itemLabel: "Photo", newItem: { src: img("depth-" + Date.now(), 800, 600), caption: "" }, fields: [
        { key: "src", label: "Image", kind: "image" }, { key: "caption", label: "Caption", kind: "text" } ] },
    ],
    defaults: () => ({ eyebrow: "", heading: "Step inside", text: "", cta: { label: "Get in touch", href: "/contact" }, images: [1, 2, 3, 4, 5, 6].map((n) => ({ src: img("depth-" + n + newId(""), 800, 600), caption: "" })) }),
  },
  space: {
    label: "3D scene",
    description: "Your photos built into a 3D cube, spiral, card deck or tilted wall that moves as visitors scroll",
    fields: [
      { key: "variant", label: "Shape", kind: "select", options: [
        { value: "cube", label: "Turning cube (one side per photo)" }, { value: "helix", label: "Spiral staircase of photos" },
        { value: "stack", label: "Deck of cards, dealt one by one" }, { value: "wall", label: "Tilted wall of photos" } ] },
      { key: "eyebrow", label: "Small label", kind: "text" },
      { key: "heading", label: "Heading", kind: "text" },
      { key: "text", label: "Intro", kind: "textarea" },
      { key: "cta", label: "Button", kind: "link" },
      { key: "items", label: "Photos", kind: "list", itemLabel: "Photo", newItem: { title: "New photo", text: "", image: img("space-" + Date.now(), 900, 900) }, fields: [
        { key: "image", label: "Image", kind: "image" }, { key: "title", label: "Title", kind: "text" }, { key: "text", label: "Description", kind: "textarea" } ] },
    ],
    defaults: () => ({ eyebrow: "Take a look", heading: "Everything we do, from every side", text: "", cta: { label: "", href: "/contact" }, variant: "cube", items: ["One", "Two", "Three", "Four"].map((title, n) => ({ title, text: "", image: img("space-" + n + newId(""), 900, 900) })) }),
  },
  banner: {
    label: "Photo banner",
    description: "A big photo moment: words over a full-width photo, a giant word filled with your photo, or a framed photo",
    fields: [
      { key: "variant", label: "Style", kind: "select", options: [
        { value: "overlay", label: "Words over a full-width photo" }, { value: "cutout", label: "Giant word filled with the photo" }, { value: "framed", label: "Framed photo with a floating card" } ] },
      { key: "image", label: "Photo", kind: "image" },
      { key: "eyebrow", label: "Small label", kind: "text" },
      { key: "heading", label: "Headline (keep it short for the giant word style)", kind: "text" },
      { key: "text", label: "Text", kind: "textarea" },
      { key: "cta", label: "Button", kind: "link" },
    ],
    defaults: () => ({ eyebrow: "", heading: "Made for moments like this", text: "", image: img("banner-" + newId(""), 2200, 1300), cta: { label: "Book now", href: "/contact" }, variant: "overlay" }),
  },
  slider: {
    label: "Photo slider",
    description: "Big photo cards in a row that visitors swipe or click through",
    fields: [
      { key: "eyebrow", label: "Small label", kind: "text" },
      { key: "heading", label: "Heading", kind: "text" },
      { key: "subheading", label: "Intro", kind: "textarea" },
      { key: "items", label: "Cards", kind: "list", itemLabel: "Card", newItem: { image: img("slide-" + Date.now(), 900, 1100), title: "New card", text: "", tag: "" }, fields: [
        { key: "image", label: "Photo", kind: "image" }, { key: "tag", label: "Small tag (e.g. a price)", kind: "text" }, { key: "title", label: "Title", kind: "text" }, { key: "text", label: "Text", kind: "textarea" } ] },
    ],
    defaults: () => ({ eyebrow: "Featured", heading: "Have a look around", subheading: "", items: ["Signature", "Seasonal", "Classic", "New in", "Favourite"].map((title, n) => ({ image: img("slide-" + n + newId(""), 900, 1100), title, text: "A sentence or two about this one.", tag: "" })) }),
  },
  compare: {
    label: "Before & after",
    description: "Two photos with a handle visitors drag to compare them",
    fields: [
      { key: "eyebrow", label: "Small label", kind: "text" },
      { key: "heading", label: "Heading", kind: "text" },
      { key: "text", label: "Intro", kind: "textarea" },
      { key: "beforeLabel", label: "Before label", kind: "text" },
      { key: "afterLabel", label: "After label", kind: "text" },
      { key: "items", label: "Comparisons", kind: "list", itemLabel: "Comparison", newItem: (() => { const ph = img("compare-" + Date.now(), 1400, 1000); return { before: ph, after: ph, caption: "" }; })(), fields: [
        { key: "before", label: "Before photo", kind: "image" }, { key: "after", label: "After photo", kind: "image" }, { key: "caption", label: "Caption", kind: "text" } ] },
    ],
    defaults: () => ({ eyebrow: "The difference", heading: "See the difference for yourself", text: "Drag the handle to compare.", beforeLabel: "Before", afterLabel: "After", items: [(() => { const ph = img("compare-" + newId(""), 1400, 1000); return { before: ph, after: ph, caption: "" }; })()] }),
  },
  steps: {
    label: "Steps",
    description: "How it works, step by step, with photos or as a numbered row",
    fields: [
      { key: "variant", label: "Style", kind: "select", options: [{ value: "timeline", label: "Zig-zag with photos" }, { value: "row", label: "Numbered row" }] },
      { key: "eyebrow", label: "Small label", kind: "text" },
      { key: "heading", label: "Heading", kind: "text" },
      { key: "subheading", label: "Intro", kind: "textarea" },
      { key: "items", label: "Steps", kind: "list", itemLabel: "Step", newItem: { title: "Next step", text: "", image: img("step-" + Date.now(), 1200, 900) }, fields: [
        { key: "title", label: "Title", kind: "text" }, { key: "text", label: "Text", kind: "textarea" }, { key: "image", label: "Photo (zig-zag style)", kind: "image" } ] },
    ],
    defaults: () => ({ eyebrow: "How it works", heading: "Simple from start to finish", subheading: "", variant: "timeline", items: [
      { title: "Get in touch", text: "Tell us what you need. It only takes a minute.", image: img("step-a" + newId(""), 1200, 900) },
      { title: "We plan it with you", text: "We agree the details, the time and the price before anything starts.", image: img("step-b" + newId(""), 1200, 900) },
      { title: "Sit back", text: "We take care of the rest and keep you updated along the way.", image: img("step-c" + newId(""), 1200, 900) } ] }),
  },
  panels: {
    label: "Expanding photos",
    description: "Tall photo panels side by side; the one under the pointer opens wide",
    fields: [
      { key: "eyebrow", label: "Small label", kind: "text" },
      { key: "heading", label: "Heading", kind: "text" },
      { key: "items", label: "Panels", kind: "list", itemLabel: "Panel", newItem: { image: img("panel-" + Date.now(), 1200, 1500), title: "New panel", text: "" }, fields: [
        { key: "image", label: "Photo", kind: "image" }, { key: "title", label: "Title", kind: "text" }, { key: "text", label: "Text", kind: "textarea" } ] },
    ],
    defaults: () => ({ eyebrow: "Explore", heading: "Find what you're looking for", items: ["Inside", "Outside", "Details", "People"].map((title, n) => ({ image: img("panel-" + n + newId(""), 1200, 1500), title, text: "A short line about this." })) }),
  },
  reveal: {
    label: "Hover list",
    description: "A list of big bold lines; hovering one shows its photo",
    fields: [
      { key: "eyebrow", label: "Small label", kind: "text" },
      { key: "heading", label: "Heading", kind: "text" },
      { key: "items", label: "Lines", kind: "list", itemLabel: "Line", newItem: { title: "New line", text: "", tag: "", image: img("reveal-" + Date.now(), 900, 1100) }, fields: [
        { key: "title", label: "Title", kind: "text" }, { key: "tag", label: "Right-hand label (e.g. a price)", kind: "text" }, { key: "text", label: "Short description", kind: "text" }, { key: "image", label: "Photo", kind: "image" } ] },
      { key: "cta", label: "Button", kind: "link" },
    ],
    defaults: () => ({ eyebrow: "What we do", heading: "Everything we offer", cta: { label: "", href: "/contact" }, items: ["Consultations", "Full service", "Repairs", "Aftercare"].map((title, n) => ({ title, text: "One line about it.", tag: "", image: img("reveal-" + n + newId(""), 900, 1100) })) }),
  },
  contact: {
    label: "Contact form",
    description: "Enquiry form and contact details",
    fields: [
      { key: "heading", label: "Heading", kind: "text" },
      { key: "text", label: "Intro", kind: "textarea" },
      { key: "email", label: "Email", kind: "text" },
      { key: "phone", label: "Phone", kind: "text" },
      { key: "address", label: "Address", kind: "textarea" },
      { key: "hours", label: "Opening hours", kind: "text" },
      { key: "formTitle", label: "Form title", kind: "text" },
      { key: "submitLabel", label: "Button label", kind: "text" },
      { key: "showPhoneField", label: "Ask for phone number", kind: "boolean" },
    ],
    defaults: () => ({ heading: "Get in touch", text: "Send us a message and we'll get back to you within one working day.", email: "", phone: "", address: "", hours: "", formTitle: "Send us a message", submitLabel: "Send message", showPhoneField: true }),
  },
};

export function createSection(type: SectionType, overrides?: Record<string, unknown>, style?: Partial<Section["style"]>): Section {
  const props = normalizeProps(type, { ...SECTION_LIBRARY[type].defaults(), ...(overrides ?? {}) });
  return {
    id: newId("s"),
    type,
    props,
    style: { tone: "default", padding: "md", effect: "none", bg: "none", align: type === "hero" || type === "cta" || type === "stats" || type === "marquee" ? "center" : "left", ...(style ?? {}) },
  } as Section;
}
