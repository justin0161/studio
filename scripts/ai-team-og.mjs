// Draws the social share images for the AI team pages (public/og/ai-team-*.png).
// Run after changing a teammate's name, role or colours: node scripts/ai-team-og.mjs
import sharp from "sharp";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const PEOPLE = [
  ["caspa", "morgan", "Morgan", "AI business manager", "Plans your next steps and hands jobs to your AI team", "#9b6bff", "#7428ea", "#f3edff", "#4c1d95"],
  ["pip", "pip", "Pip", "AI enquiry assistant", "Replies to every enquiry from your website", "#34d399", "#059669", "#ecfdf5", "#0b6b4b"],
  ["bruno", "bruno", "Bruno", "AI operations assistant", "Runs your follow-ups and workflows on their own", "#fbbf24", "#d97706", "#fffbeb", "#92400e"],
  ["millie", "millie", "Millie", "AI review reply assistant", "Writes a caring reply to every customer review", "#fb923c", "#ea580c", "#fff7ed", "#9a3412"],
  ["ziggy", "ziggy", "Ziggy", "AI social media assistant", "Designs a week of posts, carousels and videos", "#f472b6", "#db2777", "#fdf2f8", "#9d174d"],
  ["dot", "dot", "Dot", "AI receptionist", "Texts back every missed call", "#f87171", "#dc2626", "#fef2f2", "#991b1b"],
  ["ace", "ace", "Ace", "AI marketing assistant", "Gets you found, reviewed and chosen", "#818cf8", "#4f46e5", "#eef2ff", "#312e81"],
  ["penny", "penny", "Penny", "AI email marketing assistant", "Writes newsletters and emails people open", "#a3e635", "#65a30d", "#f7fee7", "#3f6212"],
  ["maxxe", "maxxe", "Maxxe", "AI web designer", "Builds and updates your website", "#60a5fa", "#2563eb", "#eff6ff", "#1e3a8a"],
  ["scout", "scout", "Scout", "AI marketing expert", "Marketing advice made for your business", "#b3b07a", "#6b6a2a", "#f6f5ea", "#34340f"],
  ["quinn", "quinn", "Quinn", "AI quotes assistant", "Sends quotes customers accept in one tap", "#6fb8ae", "#0f766e", "#ecf6f4", "#134e4a"],
];
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const W = 1200, H = 630;

async function card([id, slug, name, role, line, from, to, soft, face]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${soft}"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
      <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${from}" stop-opacity=".55"/><stop offset="1" stop-color="${from}" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#bg)"/>
    <circle cx="905" cy="320" r="300" fill="url(#glow)"/>
    <rect x="64" y="70" rx="22" width="${role.length * 13.2 + 56}" height="44" fill="#ffffff" stroke="${to}" stroke-opacity=".25"/>
    <circle cx="90" cy="92" r="6" fill="${to}"/>
    <text x="106" y="100" font-family="Inter" font-weight="600" font-size="22" fill="${face}">${esc(role)}</text>
    <text x="62" y="250" font-family="Inter Display, Inter" font-weight="700" font-size="128" letter-spacing="-5" fill="#151420">${esc(name)}</text>
    <text x="66" y="330" font-family="Inter" font-weight="500" font-size="34" fill="#4a4658">${esc(line.length > 34 ? line.slice(0, line.lastIndexOf(" ", 34)) : line)}</text>
    ${line.length > 34 ? `<text x="66" y="376" font-family="Inter" font-weight="500" font-size="34" fill="#4a4658">${esc(line.slice(line.lastIndexOf(" ", 34) + 1))}</text>` : ""}
    <text x="66" y="560" font-family="Inter Display, Inter" font-weight="700" font-size="40" letter-spacing="-1" fill="#151420">Maxxe</text>
    <text x="200" y="558" font-family="Inter" font-weight="500" font-size="24" fill="#77748a">· Your AI team for small business</text>
    <rect x="0" y="${H - 10}" width="${W}" height="10" fill="${to}"/>
  </svg>`;
  const avatar = await sharp(join(ROOT, `public/employees/${id}.webp`)).resize(470, 470).png().toBuffer();
  await sharp(Buffer.from(svg)).composite([{ input: avatar, left: 670, top: 70 }]).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(join(ROOT, `public/og/ai-team-${slug}.png`));
}

async function hub() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs><radialGradient id="bg" cx="0.5" cy="0" r="1.1"><stop offset="0" stop-color="#2a1065"/><stop offset=".55" stop-color="#14082f"/><stop offset="1" stop-color="#0b0618"/></radialGradient></defs>
    <rect width="100%" height="100%" fill="url(#bg)"/>
    <text x="600" y="132" text-anchor="middle" font-family="Inter Display, Inter" font-weight="700" font-size="76" letter-spacing="-3" fill="#ffffff">Meet your AI team</text>
    <text x="600" y="186" text-anchor="middle" font-family="Inter" font-weight="500" font-size="28" fill="#ffffff" fill-opacity=".7">Nine AI employees for small businesses · Maxxe</text>
  </svg>`;
  const order = ["pip", "bruno", "millie", "maxxe", "caspa", "ziggy", "dot", "ace", "penny"];
  const comps = [];
  const small = 104, big = 208;
  let x = (W - (small * (order.length - 1) + big)) / 2;
  for (const id of order) {
    const size = id === "caspa" ? big : small;
    const buf = await sharp(join(ROOT, `public/employees/${id}.webp`)).resize(size, size).png().toBuffer();
    comps.push({ input: buf, left: Math.round(x), top: id === "caspa" ? 250 : 360 });
    x += size;
  }
  await sharp(Buffer.from(svg)).composite(comps).png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(join(ROOT, "public/og/ai-team.png"));
}

for (const p of PEOPLE) await card(p);
await hub();
console.log("done");
