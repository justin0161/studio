import type { ReactNode } from "react";
import { Briefcase, Code2, Gift, MapPin } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";

/** A real screenshot of Maxxe on a phone, in a slim modern frame. */
function Phone({ src }: { src: string }) {
  return (
    <span className="relative block w-full rounded-[2.1rem] bg-[#0b0d14] p-[6px] shadow-[0_40px_60px_-20px_rgba(10,12,40,.7),0_0_0_1px_rgba(255,255,255,.18)_inset]">
      <span className="absolute left-1/2 top-[11px] z-10 h-[14px] w-[34%] -translate-x-1/2 rounded-full bg-black" />
      {/* eslint-disable-next-line @next/next/no-img-element -- real screenshots of the app, already optimised */}
      <img src={src} alt="" width={390} height={844} loading="lazy" decoding="async" className="block aspect-[390/844] w-full rounded-[1.75rem] object-cover object-top" />
    </span>
  );
}

/** The gap between the cards, in px. The panorama's maths depends on it. */
const GAP = 16;

/**
 * Something placed on the panorama rather than in one card, so it can cross from one card
 * into the next. `x` is where its left edge sits, counted in card widths from the first
 * card's left edge (gaps included); `y` and `w` are percentages of a card's height and width.
 */
type Piece = { key: string; x: number; y: number; w: number; tilt?: number; z?: number; float?: boolean; node: ReactNode };

const PIECES: Piece[] = [
  // Soft white rings that run across the joins
  { key: "ring-a", x: 0.5, y: 46, w: 84, node: <Ring /> },
  { key: "ring-b", x: 1.7, y: 80, w: 60, node: <Ring thin /> },
  { key: "ring-c", x: 2.66, y: 74, w: 66, node: <Ring /> },
  // Card 2's chat, with Maxxe leaning on it from card 1
  { key: "chat", x: 1.3, y: 30, w: 64, tilt: 5, z: 1, node: <Phone src="/home/app-chat.webp" /> },
  { key: "maxxe", x: 0.3, y: 33, w: 120, z: 2, float: true, node: <Mascot /> },
  // A finished website swinging out of card 3 into card 4
  { key: "dash", x: 3.36, y: 47, w: 60, tilt: -9, z: 1, node: <Phone src="/home/app-dash.webp" /> },
  { key: "site", x: 2.42, y: 36, w: 76, tilt: 11, z: 2, node: <Phone src="/home/app-site.webp" /> },
];

const CARDS = [
  { title: "Meet Maxxe, your website designer.", sr: "Maxxe, the friendly ghost with a blue cap, holding a laptop." },
  { title: "Just say what you want.", sr: "A chat with Maxxe on a phone." },
  { title: "Your website, ready in minutes.", sr: "A website Maxxe made, shown on a phone." },
  { title: "See who's visiting, live.", sr: "The dashboard with a live globe of visitors." },
];

function Ring({ thin }: { thin?: boolean }) {
  return (
    <span className="relative block aspect-square w-full">
      <span className={`absolute inset-0 rounded-full border-white/85 ${thin ? "border-[18px]" : "border-[28px]"}`} />
      <span className="absolute inset-[30%] rounded-full bg-white/[.07]" />
    </span>
  );
}

function Mascot() {
  return (
    <span className="emp-host relative block">
      <span className="absolute inset-[12%] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,.4),transparent)] blur-2xl" />
      <EmployeeAvatar id="maxxe" mood="happy" className="relative w-full" />
    </span>
  );
}

/** One card of the panorama: its slice of the shared background, every piece that reaches it, and its headline. */
function Panel({ i, title, sr }: { i: number; title: string; sr: string }) {
  const at = (x: number) => `calc(${(x - i) * 100}% + ${(x - i) * GAP}px)`;
  return (
    <li className="relative aspect-[9/16] w-[72vw] max-w-[300px] shrink-0 snap-start overflow-hidden rounded-[30px] text-white shadow-[0_30px_60px_-30px_rgba(30,41,99,.65)] sm:w-[270px] lg:w-auto lg:max-w-none">
      {/* This card's slice of one long background */}
      <span aria-hidden className="absolute inset-y-0" style={{ left: at(0), width: `calc(400% + ${3 * GAP}px)` }}>
        <span className="absolute inset-0 bg-[linear-gradient(100deg,#1d4ed8_0%,#2563eb_22%,#4f46e5_45%,#6d28d9_66%,#312e81_84%,#0f172a_100%)]" />
        <span className="absolute inset-0 bg-[radial-gradient(18%_40%_at_14%_78%,rgba(255,255,255,.22),transparent_70%),radial-gradient(16%_36%_at_60%_20%,rgba(244,114,182,.25),transparent_70%),radial-gradient(18%_45%_at_92%_75%,rgba(56,189,248,.28),transparent_70%)]" />
        <span className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.1)_1px,transparent_1px)] [background-size:20px_20px] [mask-image:linear-gradient(to_bottom,transparent,#000_60%)]" />
      </span>
      {PIECES.map((p) => (
        <span key={p.key} aria-hidden className={`pointer-events-none absolute block ${p.float ? "hero-mascot" : ""}`} style={{ left: at(p.x), top: `${p.y}%`, width: `${p.w}%`, zIndex: p.z, transform: p.tilt ? `rotate(${p.tilt}deg)` : undefined }}>
          {p.node}
        </span>
      ))}
      <p className="relative z-10 p-6 text-balance text-[1.5rem] font-semibold leading-[1.1] tracking-[-0.03em] [text-shadow:0_2px_16px_rgba(15,23,42,.25)]">{title}</p>
      <span className="sr-only">{sr}</span>
    </li>
  );
}

/**
 * The top of the homepage, laid out like an app's store page: the app icon and name,
 * a row of plain facts, then tall cards with real screenshots of Maxxe in use.
 */
export function AppStoreHero({ prompt, redesign }: { prompt: ReactNode; redesign: ReactNode }) {
  const facts = [
    { k: "Price", v: "Free to start", sub: "No card needed", icon: Gift },
    { k: "Category", v: "Business websites", sub: "Built by AI", icon: Briefcase },
    { k: "Made in", v: "Made in the UK", sub: "For UK businesses", icon: MapPin },
    { k: "Coding", v: "No coding", sub: "Just ask Maxxe", icon: Code2 },
  ];
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden bg-[#f6f7fb]">
      {/* The app's header band */}
      <div className="relative isolate overflow-hidden bg-[linear-gradient(120deg,#1d4ed8,#2563eb_45%,#4f46e5)] text-white">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_85%_10%,rgba(255,255,255,.18),transparent_60%),radial-gradient(40%_60%_at_0%_100%,rgba(15,23,42,.35),transparent_70%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_left,#000,transparent_65%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pb-12 pt-10 sm:px-8 sm:pb-14 sm:pt-14 md:grid-cols-[auto_minmax(0,1fr)]">
          {/* The app icon, with Maxxe in it */}
          <div className="emp-host relative mx-auto grid size-36 place-items-center overflow-hidden rounded-[2.2rem] bg-[linear-gradient(160deg,#ffffff,#dbe6ff)] shadow-[0_30px_60px_-20px_rgba(2,6,23,.6),0_0_0_1px_rgba(255,255,255,.6)_inset] sm:size-44 md:mx-0 md:size-52">
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(70%_100%_at_50%_100%,rgba(37,99,235,.25),transparent)]" />
            <EmployeeAvatar id="maxxe" mood="happy" className="relative size-[92%] translate-y-[6%]" />
          </div>
          <div className="text-center md:text-start">
            <h1 id="hero-title" className="text-[2.4rem] font-bold leading-[1.02] tracking-[-0.045em] sm:text-[3.6rem]">Maxxe: AI Website Builder</h1>
            <p className="mt-2 text-[1.15rem] font-semibold text-white/90 sm:text-[1.4rem]">Turn your idea into a website in minutes.</p>
            <p className="mt-2 text-[14.5px] text-white/70">Free to start · No card needed · Works on any phone, tablet or computer</p>
            <div className="mt-6 flex justify-center md:justify-start">{prompt}</div>
            <div className="mt-3 text-[14.5px] text-white/80">{redesign}</div>
          </div>
        </div>
      </div>

      {/* Plain facts, like the row under an app's name: one slim line */}
      <div className="border-b border-black/[.05] bg-white/80 backdrop-blur">
        <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-y-1 px-5 py-3 sm:grid-cols-4 sm:px-8">
          {facts.map((f, i) => (
            <div key={f.k} className={`flex items-center justify-start gap-2.5 py-1.5 sm:justify-center ${i ? "sm:border-s sm:border-black/[.06]" : ""}`}>
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#eef3ff] text-[#2563eb]"><f.icon className="size-3.5" strokeWidth={2.2} /></span>
              <div className="flex min-w-0 flex-col leading-tight">
                <dt className="sr-only">{f.k}</dt>
                <dd className="text-[14px] font-semibold tracking-[-0.01em] text-[#0f172a]">{f.v}</dd>
                <dd className="truncate text-[11.5px] text-[#64748b]">{f.sub}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>

      {/* Tall cards with real screenshots, swipe on a phone */}
      <div className="mx-auto max-w-6xl py-10 sm:py-14 lg:px-8">
        <h2 className="sr-only">See Maxxe in action</h2>
        <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-6 pt-2 [scrollbar-width:none] sm:scroll-px-8 sm:px-8 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
          {CARDS.map((c, i) => <Panel key={c.title} i={i} {...c} />)}
        </ul>
      </div>
    </section>
  );
}
