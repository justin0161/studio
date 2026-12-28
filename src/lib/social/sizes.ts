// Every social media size Ziggy designs for: pixel sizes, how many slides a carousel can have,
// and the "safe area" where words won't be covered by the app's own buttons or cropped on phones.
// Sizes are each platform's recommended upload sizes.

export type SizePlatform =
  | "instagram" | "facebook" | "tiktok" | "x" | "linkedin" | "pinterest"
  | "youtube" | "threads" | "snapchat" | "whatsapp" | "google";

export type SizeKind = "post" | "carousel" | "story" | "cover" | "thumbnail" | "pin" | "profile" | "landscape";

/** Fractions of the width/height kept clear at each edge. */
export type Safe = { l: number; t: number; r: number; b: number };

export type SocialSize = {
  id: string;
  platform: SizePlatform;
  name: string;
  w: number;
  h: number;
  kind: SizeKind;
  /** Most slides the platform allows, for carousels. */
  maxSlides?: number;
  safe?: Safe;
  note: string;
};

export const PLATFORM_NAMES: Record<SizePlatform, string> = {
  instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", x: "X", linkedin: "LinkedIn", pinterest: "Pinterest",
  youtube: "YouTube", threads: "Threads", snapchat: "Snapchat", whatsapp: "WhatsApp", google: "Google Business",
};

/** Brand colour of each platform, for small marks in the interface only. */
export const PLATFORM_COLOR: Record<SizePlatform, string> = {
  instagram: "#d62976", facebook: "#1877f2", tiktok: "#111111", x: "#111111", linkedin: "#0a66c2", pinterest: "#e60023",
  youtube: "#ff0000", threads: "#111111", snapchat: "#f7c800", whatsapp: "#25d366", google: "#4285f4",
};

const STORY_SAFE: Safe = { l: 0.06, t: 0.13, r: 0.06, b: 0.2 };
const TIKTOK_SAFE: Safe = { l: 0.06, t: 0.12, r: 0.16, b: 0.24 };

export const SOCIAL_SIZES: SocialSize[] = [
  // Instagram
  { id: "ig-portrait", platform: "instagram", name: "Feed post (portrait)", w: 1080, h: 1350, kind: "post", note: "The best size for the feed: it takes up the most room on screen." },
  { id: "ig-square", platform: "instagram", name: "Feed post (square)", w: 1080, h: 1080, kind: "post", note: "The classic square post." },
  { id: "ig-landscape", platform: "instagram", name: "Feed post (landscape)", w: 1080, h: 566, kind: "landscape", note: "Wide photos. Shows smaller in the feed." },
  { id: "ig-carousel", platform: "instagram", name: "Carousel", w: 1080, h: 1350, kind: "carousel", maxSlides: 20, note: "Up to 20 slides people swipe through. Every slide must be the same size." },
  { id: "ig-story", platform: "instagram", name: "Story", w: 1080, h: 1920, kind: "story", safe: STORY_SAFE, note: "Full screen. Keep words away from the top and bottom, where Instagram puts its buttons." },
  { id: "ig-reel-cover", platform: "instagram", name: "Reel cover", w: 1080, h: 1920, kind: "story", safe: { l: 0.06, t: 0.18, r: 0.06, b: 0.26 }, note: "Shows as 1080 × 1440 in your profile grid, so keep the middle clear of the edges." },
  { id: "ig-profile", platform: "instagram", name: "Profile photo", w: 320, h: 320, kind: "profile", note: "Shown as a circle." },
  // Facebook
  { id: "fb-portrait", platform: "facebook", name: "Feed post (portrait)", w: 1080, h: 1350, kind: "post", note: "Takes up the most room in the news feed on phones." },
  { id: "fb-square", platform: "facebook", name: "Feed post (square)", w: 1080, h: 1080, kind: "post", note: "Looks right on phones and computers." },
  { id: "fb-landscape", platform: "facebook", name: "Link or landscape post", w: 1200, h: 630, kind: "landscape", note: "The size Facebook uses when you share a link." },
  { id: "fb-carousel", platform: "facebook", name: "Carousel", w: 1080, h: 1080, kind: "carousel", maxSlides: 10, note: "Up to 10 square cards." },
  { id: "fb-story", platform: "facebook", name: "Story", w: 1080, h: 1920, kind: "story", safe: STORY_SAFE, note: "Full screen. Keep words in the middle." },
  { id: "fb-cover", platform: "facebook", name: "Page cover", w: 1640, h: 624, kind: "cover", safe: { l: 0.14, t: 0.12, r: 0.14, b: 0.12 }, note: "Phones crop the sides, so words stay in the middle." },
  { id: "fb-event", platform: "facebook", name: "Event cover", w: 1920, h: 1005, kind: "landscape", note: "The banner at the top of an event." },
  { id: "fb-profile", platform: "facebook", name: "Profile photo", w: 720, h: 720, kind: "profile", note: "Shown as a circle." },
  // TikTok
  { id: "tt-video", platform: "tiktok", name: "Video cover / photo", w: 1080, h: 1920, kind: "story", safe: TIKTOK_SAFE, note: "Full screen. TikTok's buttons sit on the right and the caption at the bottom." },
  { id: "tt-carousel", platform: "tiktok", name: "Photo carousel", w: 1080, h: 1920, kind: "carousel", maxSlides: 35, safe: TIKTOK_SAFE, note: "Photo mode: up to 35 slides people swipe." },
  { id: "tt-profile", platform: "tiktok", name: "Profile photo", w: 200, h: 200, kind: "profile", note: "Shown as a circle." },
  // X
  { id: "x-post", platform: "x", name: "Post image", w: 1600, h: 900, kind: "landscape", note: "Shows in full in the timeline." },
  { id: "x-square", platform: "x", name: "Square post", w: 1080, h: 1080, kind: "post", note: "Also shows in full." },
  { id: "x-header", platform: "x", name: "Header", w: 1500, h: 500, kind: "cover", safe: { l: 0.22, t: 0.14, r: 0.06, b: 0.2 }, note: "Your profile photo covers the bottom left." },
  { id: "x-profile", platform: "x", name: "Profile photo", w: 400, h: 400, kind: "profile", note: "Shown as a circle." },
  // LinkedIn
  { id: "li-square", platform: "linkedin", name: "Post (square)", w: 1200, h: 1200, kind: "post", note: "Works everywhere on LinkedIn." },
  { id: "li-portrait", platform: "linkedin", name: "Post (portrait)", w: 1080, h: 1350, kind: "post", note: "Takes up more room on phones." },
  { id: "li-landscape", platform: "linkedin", name: "Post (landscape)", w: 1200, h: 627, kind: "landscape", note: "The link-share size." },
  { id: "li-carousel", platform: "linkedin", name: "Document carousel", w: 1080, h: 1350, kind: "carousel", maxSlides: 20, note: "Upload the slides as a PDF document; people swipe through them." },
  { id: "li-company-cover", platform: "linkedin", name: "Company page cover", w: 1128, h: 191, kind: "cover", safe: { l: 0.04, t: 0.12, r: 0.04, b: 0.12 }, note: "A thin strip: keep it simple." },
  { id: "li-banner", platform: "linkedin", name: "Personal banner", w: 1584, h: 396, kind: "cover", safe: { l: 0.3, t: 0.12, r: 0.05, b: 0.12 }, note: "Your profile photo covers the left side." },
  { id: "li-logo", platform: "linkedin", name: "Logo / profile photo", w: 400, h: 400, kind: "profile", note: "Square for companies, a circle for people." },
  // Pinterest
  { id: "pin-standard", platform: "pinterest", name: "Standard pin", w: 1000, h: 1500, kind: "pin", note: "The 2:3 pin Pinterest recommends." },
  { id: "pin-square", platform: "pinterest", name: "Square pin", w: 1000, h: 1000, kind: "post", note: "Smaller in the feed than a standard pin." },
  { id: "pin-carousel", platform: "pinterest", name: "Carousel pin", w: 1000, h: 1500, kind: "carousel", maxSlides: 5, note: "2 to 5 slides." },
  { id: "pin-story", platform: "pinterest", name: "Idea pin", w: 1080, h: 1920, kind: "story", safe: STORY_SAFE, note: "Full screen, like a story." },
  // YouTube
  { id: "yt-thumb", platform: "youtube", name: "Video thumbnail", w: 1280, h: 720, kind: "thumbnail", safe: { l: 0.05, t: 0.06, r: 0.16, b: 0.16 }, note: "The video length sits in the bottom right corner." },
  { id: "yt-banner", platform: "youtube", name: "Channel banner", w: 2560, h: 1440, kind: "cover", safe: { l: 0.198, t: 0.353, r: 0.198, b: 0.353 }, note: "Only the middle 1546 × 423 shows on every screen, so everything important goes there." },
  { id: "yt-short", platform: "youtube", name: "Shorts cover", w: 1080, h: 1920, kind: "story", safe: TIKTOK_SAFE, note: "Full screen, buttons on the right." },
  { id: "yt-post", platform: "youtube", name: "Community post", w: 1080, h: 1080, kind: "post", note: "Square image post." },
  { id: "yt-profile", platform: "youtube", name: "Profile photo", w: 800, h: 800, kind: "profile", note: "Shown as a circle." },
  // Threads
  { id: "th-portrait", platform: "threads", name: "Post (portrait)", w: 1080, h: 1350, kind: "post", note: "The tallest image Threads shows in full." },
  { id: "th-square", platform: "threads", name: "Post (square)", w: 1080, h: 1080, kind: "post", note: "The classic square." },
  { id: "th-carousel", platform: "threads", name: "Carousel", w: 1080, h: 1350, kind: "carousel", maxSlides: 20, note: "Up to 20 images people swipe." },
  // Snapchat, WhatsApp, Google
  { id: "snap-story", platform: "snapchat", name: "Story", w: 1080, h: 1920, kind: "story", safe: STORY_SAFE, note: "Full screen." },
  { id: "wa-status", platform: "whatsapp", name: "Status", w: 1080, h: 1920, kind: "story", safe: STORY_SAFE, note: "Full screen, like a story." },
  { id: "wa-square", platform: "whatsapp", name: "Image to share", w: 1080, h: 1080, kind: "post", note: "Sends sharp in chats and groups." },
  { id: "wa-profile", platform: "whatsapp", name: "Business profile photo", w: 640, h: 640, kind: "profile", note: "Shown as a circle." },
  { id: "gbp-post", platform: "google", name: "Google post", w: 1200, h: 900, kind: "landscape", note: "Updates and offers on your Google listing." },
  { id: "gbp-cover", platform: "google", name: "Cover photo", w: 1080, h: 608, kind: "landscape", note: "The big photo at the top of your listing." },
  { id: "gbp-logo", platform: "google", name: "Logo", w: 720, h: 720, kind: "profile", note: "Square." },
];

export const sizeById = (id: string) => SOCIAL_SIZES.find((s) => s.id === id);
export const sizesFor = (p: SizePlatform) => SOCIAL_SIZES.filter((s) => s.platform === p);
export const PLATFORM_ORDER = Object.keys(PLATFORM_NAMES) as SizePlatform[];
export const isCarousel = (s: SocialSize) => s.kind === "carousel";

/** "4:5", "9:16" and so on. */
export function ratioLabel(w: number, h: number) {
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  const known: [number, string][] = [[4 / 5, "4:5"], [1, "1:1"], [9 / 16, "9:16"], [16 / 9, "16:9"], [2 / 3, "2:3"], [1.91, "1.91:1"], [3, "3:1"], [4, "4:1"], [4 / 3, "4:3"]];
  const r = w / h;
  const hit = known.find(([v]) => Math.abs(v - r) < 0.02);
  if (hit) return hit[1];
  const d = g(w, h);
  return w / d <= 32 && h / d <= 32 ? `${w / d}:${h / d}` : `${(Math.max(w, h) / Math.min(w, h)).toFixed(2).replace(/\.?0+$/, "")}:1`;
}

/* ------------------------------------------------------------------ reading a request */

const PLATFORM_WORDS: [SizePlatform, RegExp][] = [
  ["instagram", /\b(instagram|insta|ig)\b/],
  ["facebook", /\b(facebook|fb)\b/],
  ["tiktok", /\b(tik ?tok)\b/],
  ["linkedin", /\b(linked ?in)\b/],
  ["pinterest", /\b(pinterest|pins?)\b/],
  ["youtube", /\b(youtube|yt|shorts?)\b/],
  ["threads", /\bthreads\b/],
  ["snapchat", /\b(snapchat|snap)\b/],
  ["whatsapp", /\b(whatsapp|whats app)\b/],
  ["google", /\b(google business|google post|google listing|gbp|google)\b/],
  ["x", /\b(twitter|tweet|x post|on x|for x)\b/],
];

/** Which platforms a request names, in the order they appear. */
export function platformsIn(text: string): SizePlatform[] {
  const t = ` ${text.toLowerCase()} `;
  return PLATFORM_WORDS.filter(([, re]) => re.test(t)).map(([p]) => p);
}

/** Words that mean a particular kind of design. */
function kindIn(t: string): SizeKind | "square" | "portrait" | null {
  if (/\b(carousel|slides?|swipe|slideshow|photo dump)\b/.test(t)) return "carousel";
  if (/\b(story|stories|status|reels?|shorts?|full ?screen|vertical)\b/.test(t)) return "story";
  if (/\b(cover|banner|header)\b/.test(t)) return "cover";
  if (/\bthumbnails?\b/.test(t)) return "thumbnail";
  if (/\b(profile (photo|picture|pic|image)|avatar|logo|pfp)\b/.test(t)) return "profile";
  if (/\bsquare\b/.test(t)) return "square";
  if (/\b(landscape|wide|link post)\b/.test(t)) return "landscape";
  if (/\b(portrait|tall)\b/.test(t)) return "portrait";
  if (/\bpins?\b/.test(t)) return "pin";
  return null;
}

/** The size a request is asking for, e.g. "an Instagram story" is ig-story. */
export function sizeFor(text: string, fallback = "ig-portrait"): SocialSize {
  const t = text.toLowerCase();
  const platform = platformsIn(t)[0] ?? null;
  const kind = kindIn(t);
  const pool = platform ? sizesFor(platform) : SOCIAL_SIZES.filter((s) => s.platform === "instagram");
  const pick = (k: SizeKind | "square" | "portrait") => {
    if (k === "square") return pool.find((s) => s.w === s.h && s.kind !== "profile");
    if (k === "portrait") return pool.find((s) => s.h > s.w && s.kind === "post");
    if (k === "cover") return pool.find((s) => s.kind === "cover") ?? pool.find((s) => s.kind === "landscape");
    if (k === "thumbnail") return pool.find((s) => s.kind === "thumbnail") ?? pool.find((s) => s.kind === "landscape");
    if (k === "pin") return pool.find((s) => s.kind === "pin");
    return pool.find((s) => s.kind === k);
  };
  return (kind && pick(kind)) || pool[0] || sizeById(fallback)!;
}
