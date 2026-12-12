/** Word banks for the free naming and writing tools, grouped by type of business. */

export type ToolIndustry = {
  id: string;
  label: string;
  /** Words in a description that suggest this type of business. */
  match: string[];
  /** Words that work inside a business name. */
  nouns: string[];
  /** Short endings that suit this trade, e.g. "Bakehouse". */
  endings: string[];
  /** What customers come for, for slogans. */
  benefits: string[];
};

export const TOOL_INDUSTRIES: ToolIndustry[] = [
  { id: "bakery", label: "Bakery", match: ["bakery", "bake", "baker", "baking", "bread", "cake", "cakes", "pastry", "patisserie", "sourdough", "cupcake", "brownie"], nouns: ["Crumb", "Loaf", "Oven", "Rise", "Flour", "Crust", "Dough", "Batch"], endings: ["Bakehouse", "Bakery", "Kitchen", "Ovens"], benefits: ["freshly baked", "made from scratch", "baked every morning", "real ingredients"] },
  { id: "cafe", label: "Café or coffee shop", match: ["cafe", "café", "coffee", "espresso", "tea", "brunch", "roastery", "barista"], nouns: ["Bean", "Brew", "Roast", "Cup", "Grind", "Steam", "Pour", "Mug"], endings: ["Coffee", "Café", "Roasters", "Coffee House"], benefits: ["great coffee", "a warm welcome", "freshly roasted", "your daily ritual"] },
  { id: "restaurant", label: "Restaurant or food", match: ["restaurant", "food", "catering", "caterer", "kitchen", "chef", "bistro", "takeaway", "street", "pizza", "burger", "bbq", "deli"], nouns: ["Table", "Fork", "Plate", "Feast", "Ember", "Spoon", "Supper", "Pantry"], endings: ["Kitchen", "Eatery", "Table", "Canteen"], benefits: ["honest food", "seasonal cooking", "made with care", "food worth sharing"] },
  { id: "cleaning", label: "Cleaning", match: ["cleaning", "cleaner", "cleaners", "clean", "maid", "housekeeping", "valet", "carpet", "window", "domestic"], nouns: ["Sparkle", "Shine", "Fresh", "Gleam", "Polish", "Spotless", "Pristine", "Bright"], endings: ["Cleaning", "Cleaners", "Clean Co.", "Home Care"], benefits: ["a spotless home", "more free time", "reliable cleaners", "fresh, clean spaces"] },
  { id: "plumbing", label: "Plumbing and heating", match: ["plumber", "plumbing", "heating", "boiler", "gas", "drain", "drainage", "bathroom"], nouns: ["Flow", "Pipe", "Tap", "Valve", "Torrent", "Heat", "Flame", "Current"], endings: ["Plumbing", "Plumbing & Heating", "Heating", "Services"], benefits: ["fast call-outs", "fixed prices", "work done right", "warm, working homes"] },
  { id: "electrical", label: "Electrician", match: ["electrician", "electrical", "electric", "wiring", "solar", "ev", "lighting"], nouns: ["Spark", "Volt", "Circuit", "Current", "Bright", "Watt", "Live", "Switch"], endings: ["Electrical", "Electric", "Power", "Services"], benefits: ["safe, certified work", "fast fixes", "power you can trust", "tidy, careful work"] },
  { id: "building", label: "Building and trades", match: ["builder", "building", "construction", "roofing", "roofer", "carpenter", "joinery", "joiner", "decorator", "painting", "renovation", "handyman", "plastering", "tiling", "landscaping", "brick"], nouns: ["Build", "Brick", "Craft", "Frame", "Beam", "Stone", "Mason", "Level"], endings: ["Builders", "Construction", "Building Co.", "Works"], benefits: ["built to last", "quality craftsmanship", "on time, on budget", "homes you'll love"] },
  { id: "garden", label: "Gardening and landscaping", match: ["garden", "gardening", "gardener", "landscape", "landscaping", "lawn", "tree", "plants", "florist", "flowers", "nursery"], nouns: ["Leaf", "Bloom", "Root", "Grow", "Sprout", "Meadow", "Fern", "Petal"], endings: ["Gardens", "Landscapes", "Garden Co.", "Flowers"], benefits: ["beautiful gardens", "outdoor spaces you'll love", "fresh flowers", "green, growing spaces"] },
  { id: "hair", label: "Hair salon or barber", match: ["hair", "hairdresser", "hairdressing", "salon", "barber", "barbers", "barbershop", "stylist", "braids"], nouns: ["Mane", "Strand", "Shear", "Curl", "Blade", "Fringe", "Crown", "Tress"], endings: ["Salon", "Hair", "Barbers", "Studio"], benefits: ["great hair days", "a cut above", "styles that suit you", "sharp cuts"] },
  { id: "beauty", label: "Beauty and wellbeing", match: ["beauty", "nails", "nail", "lashes", "brows", "makeup", "skincare", "spa", "facial", "massage", "aesthetics", "tanning"], nouns: ["Glow", "Bloom", "Polish", "Luxe", "Velvet", "Radiance", "Silk", "Rose"], endings: ["Beauty", "Studio", "Spa", "Rooms"], benefits: ["a little luxury", "glowing skin", "time for you", "feel your best"] },
  { id: "fitness", label: "Fitness", match: ["fitness", "gym", "personal", "trainer", "training", "yoga", "pilates", "crossfit", "boxing", "coach", "coaching", "running", "dance"], nouns: ["Fit", "Strong", "Move", "Pulse", "Core", "Stride", "Peak", "Flow"], endings: ["Fitness", "Training", "Studio", "Athletics"], benefits: ["stronger every week", "real results", "move better", "fitness that fits"] },
  { id: "health", label: "Health and therapy", match: ["therapy", "therapist", "counselling", "counsellor", "physio", "physiotherapy", "clinic", "health", "dental", "dentist", "chiropractor", "osteopath", "nutrition", "wellness", "mental"], nouns: ["Well", "Calm", "Balance", "Restore", "Harbour", "Haven", "Clear", "Thrive"], endings: ["Clinic", "Therapy", "Health", "Wellbeing"], benefits: ["care that listens", "feel like yourself again", "a calmer mind", "better health"] },
  { id: "pets", label: "Pets", match: ["dog", "dogs", "pet", "pets", "cat", "cats", "grooming", "groomer", "walker", "walking", "kennel", "vet", "puppy", "equine", "horse"], nouns: ["Paw", "Tail", "Whisker", "Bark", "Pup", "Wag", "Furry", "Hound"], endings: ["Pet Care", "Grooming", "Pets", "Pet Co."], benefits: ["happy pets", "tails wagging", "care they love", "pampered pets"] },
  { id: "photography", label: "Photography and video", match: ["photography", "photographer", "photo", "photos", "video", "videographer", "film", "filmmaker", "wedding", "portrait", "drone"], nouns: ["Lens", "Frame", "Focus", "Shutter", "Light", "Exposure", "Still", "Aperture"], endings: ["Photography", "Studio", "Films", "Pictures"], benefits: ["moments that last", "beautiful pictures", "your story, captured", "photos you'll treasure"] },
  { id: "creative", label: "Design and creative", match: ["design", "designer", "graphic", "branding", "creative", "illustration", "illustrator", "art", "artist", "studio", "agency", "marketing", "copywriting", "writer", "social", "media"], nouns: ["Canvas", "Ink", "Muse", "Form", "Pixel", "Palette", "Studio", "Spark"], endings: ["Studio", "Creative", "Design", "Agency"], benefits: ["ideas that stand out", "design that works", "brands people remember", "creative that connects"] },
  { id: "tech", label: "Technology and software", match: ["tech", "software", "app", "apps", "it", "computer", "web", "website", "developer", "development", "data", "ai", "cyber", "saas", "digital", "repair"], nouns: ["Byte", "Pixel", "Code", "Logic", "Cloud", "Stack", "Signal", "Node"], endings: ["Labs", "Tech", "Digital", "Systems"], benefits: ["technology made simple", "smarter systems", "IT that just works", "built for what's next"] },
  { id: "consulting", label: "Consulting and coaching", match: ["consulting", "consultant", "consultancy", "advisor", "advice", "strategy", "business", "life", "career", "mentor", "hr", "recruitment", "recruiter"], nouns: ["Insight", "Clarity", "Path", "Compass", "Bridge", "Summit", "Keystone", "North"], endings: ["Consulting", "Partners", "Advisory", "Group"], benefits: ["clear next steps", "growth with purpose", "advice you can use", "your path forward"] },
  { id: "finance", label: "Accounting and finance", match: ["accounting", "accountant", "accountants", "bookkeeping", "bookkeeper", "tax", "finance", "financial", "payroll", "mortgage", "insurance"], nouns: ["Ledger", "Sum", "Balance", "Figure", "Tally", "Sterling", "Crest", "Anchor"], endings: ["Accounting", "Accountants", "Finance", "Advisory"], benefits: ["numbers made simple", "stress-free tax", "books in order", "money, sorted"] },
  { id: "retail", label: "Shop or products", match: ["shop", "store", "boutique", "gifts", "gift", "handmade", "crafts", "candles", "jewellery", "jewelry", "soap", "clothing", "fashion", "vintage", "homeware", "products", "online"], nouns: ["Market", "Goods", "Finds", "Supply", "Trove", "Thread", "Nook", "Cove"], endings: ["Goods", "Supply Co.", "Shop", "Store"], benefits: ["thoughtful gifts", "made by hand", "things you'll love", "small-batch quality"] },
  { id: "property", label: "Property and homes", match: ["property", "estate", "estates", "letting", "lettings", "realtor", "homes", "home", "interior", "interiors", "removals", "storage", "airbnb", "holiday", "cottage"], nouns: ["Key", "Nest", "Hearth", "Haven", "Door", "Gable", "Keystone", "Harbour"], endings: ["Homes", "Property", "Estates", "Living"], benefits: ["the right home", "moving made easy", "spaces you'll love", "homes, handled"] },
  { id: "auto", label: "Cars and transport", match: ["car", "cars", "garage", "mechanic", "mot", "auto", "valeting", "detailing", "taxi", "driving", "instructor", "courier", "delivery", "van", "bike", "cycle"], nouns: ["Motor", "Gear", "Drive", "Torque", "Piston", "Route", "Mile", "Axle"], endings: ["Motors", "Garage", "Auto", "Logistics"], benefits: ["back on the road", "honest repairs", "on time, every time", "drive with confidence"] },
  { id: "events", label: "Events and weddings", match: ["events", "event", "weddings", "planner", "party", "parties", "dj", "venue", "balloons", "decor", "entertainment", "band", "music"], nouns: ["Moment", "Occasion", "Bliss", "Revel", "Confetti", "Spark", "Encore", "Toast"], endings: ["Events", "Occasions", "Celebrations", "Co."], benefits: ["days to remember", "stress-free planning", "every detail, sorted", "unforgettable moments"] },
  { id: "education", label: "Tutoring and education", match: ["tutor", "tutoring", "tuition", "teacher", "teaching", "lessons", "school", "classes", "course", "courses", "language", "maths", "music", "learning", "childcare", "nursery"], nouns: ["Scholar", "Mind", "Spark", "Bright", "Quill", "Learn", "Atlas", "Owl"], endings: ["Tutoring", "Academy", "Learning", "Lessons"], benefits: ["confidence that grows", "learning made fun", "results that show", "brighter futures"] },
  { id: "travel", label: "Travel and tours", match: ["travel", "tours", "tour", "guide", "guided", "adventure", "holidays", "trips", "outdoor", "camping", "glamping"], nouns: ["Roam", "Wander", "Journey", "Voyage", "Compass", "Horizon", "Trail", "Atlas"], endings: ["Travel", "Tours", "Adventures", "Escapes"], benefits: ["trips to remember", "adventures made easy", "see more", "travel, your way"] },
];

/** Words that suit almost any business name. */
export const GENERAL = {
  positive: ["Bright", "True", "Golden", "Little", "Bold", "Blue", "North", "Wild", "Clever", "Happy", "Simple", "Fresh", "Silver", "Urban", "Prime", "Honest", "Kind", "Swift", "Rising", "Good", "First", "Merry", "Lucky", "Grand"],
  nature: ["Oak", "Maple", "Willow", "Fern", "Harbour", "Meadow", "River", "Stone", "Cedar", "Ember", "Birch", "Summit", "Haven", "Orchard", "Lark", "Wren", "Fox", "Juniper", "Hazel", "Pine", "Heron", "Bramble", "Linden", "Moss"],
  classic: ["& Co.", "House", "Works", "Studio", "Collective", "Supply", "Company", "Partners", "Club", "Room", "Workshop", "Guild"],
  brand: ["ly", "ify", "io", "o", "a", "ora", "ix", "eo", "able", "ster", "ful", "hub", "wise", "nest", "craft", "base", "box", "spot", "lab", "kit", "go", "mate"],
  premium: ["Atelier", "Maison", "Aurum", "Lumen", "Verde", "Nova", "Vela", "Solace", "Arbor", "Alder", "Ivory", "Noble", "Sterling", "Crest", "Regal", "Opal"],
  web: ["hq", "hub", "online", "central", "daily", "life", "world", "zone", "base", "lab", "spot", "corner", "notes", "guide", "insider"],
};

/** The best-matching type of business for a description, or undefined. */
export function detectToolIndustry(words: string[]): ToolIndustry | undefined {
  let best: ToolIndustry | undefined;
  let score = 0;
  for (const ind of TOOL_INDUSTRIES) {
    const s = words.reduce((n, w) => n + (ind.match.includes(w) ? 2 : ind.match.some((m) => m.length > 3 && (w.startsWith(m) || m.startsWith(w))) ? 1 : 0), 0);
    if (s > score) { score = s; best = ind; }
  }
  return best;
}

export const industryById = (id?: string) => TOOL_INDUSTRIES.find((i) => i.id === id);
