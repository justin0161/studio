import { anyPhoto } from "./photos";
import { ICONS, newId, normalizeProps, type Section, type SectionType } from "./schema";

export type Field =
  | { key: string; label: string; kind: "text" | "textarea" | "image" | "link" | "boolean" }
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
        { value: "split", label: "Text + image" }, { value: "centered", label: "Centred" }, { value: "image-bg", label: "Full image background" }, { value: "editorial", label: "Editorial (big type, wide photo)" }, { value: "gradient", label: "Animated gradient" } ] },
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
      { key: "images", label: "Images", kind: "list", itemLabel: "Image", newItem: { src: img("g-" + Date.now()), caption: "" }, fields: [
        { key: "src", label: "Image", kind: "image" }, { key: "caption", label: "Caption", kind: "text" } ] },
    ],
    defaults: () => ({ heading: "Our work", subheading: "", images: [1, 2, 3, 4, 5].map((n) => ({ src: img("gallery-" + n + newId(""), 900, 700), caption: "" })) }),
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
    style: { tone: "default", padding: "md", align: type === "hero" || type === "cta" || type === "stats" || type === "marquee" ? "center" : "left", ...(style ?? {}) },
  } as Section;
}
