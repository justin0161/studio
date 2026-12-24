import type { ReactNode } from "react";
import { ArrowRight, Briefcase, Code2, Gift, MapPin } from "lucide-react";
import { appHref } from "@/lib/domains";
import { CardScroller } from "@/components/marketing/CardScroller";
import { BuildChip, BuildScreen, ChangeScreen, ChatScreen, DEMO_ASK, DemoPhone, PublishScreen } from "@/components/marketing/BuildDemo";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";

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
  { key: "ring-a", x: 0.6, y: 58, w: 80, node: <Ring /> },
  { key: "ring-b", x: 1.72, y: 82, w: 56, node: <Ring thin /> },
  { key: "ring-c", x: 2.72, y: 86, w: 54, node: <Ring thin /> },
  { key: "ring-d", x: 3.62, y: 74, w: 54, node: <Ring /> },
  // Maxxe, near the top, half on the first card and half on the second
  { key: "maxxe", x: 0.7, y: 8, w: 48, z: 1, node: <Mascot /> },
  // Ticks pop out of the building phone as each part is done
  { key: "chip-1", x: 2.5 - 1, y: 36, w: 60, z: 3, node: <BuildChip k={1} label="Home page" /> },
  { key: "chip-2", x: 2.56 - 1, y: 46, w: 60, z: 3, node: <BuildChip k={2} label="Contact form" /> },
  { key: "chip-3", x: 2.5 - 1, y: 56, w: 60, z: 3, node: <BuildChip k={3} label="Photos chosen" /> },
  { key: "chip-4", x: 2.56 - 1, y: 66, w: 60, z: 3, node: <BuildChip k={4} label="Colours and fonts" /> },
];

const COUNT = 5;

const CARDS: { title: string; sr: string; screen: ReactNode; tilt: number }[] = [
  { title: "Just ask Maxxe.", sr: `On a phone, someone asks Maxxe: "${DEMO_ASK}". Maxxe asks what the salon is called, then builds Manchester Hair in the chat: a Home page and a Contact page with a form.`, screen: <ChatScreen />, tilt: -3 },
  { title: "Watch your website appear.", sr: "The website draws onto the phone, top to bottom, as Maxxe finishes the home page, the contact form, the photos, colours and fonts.", screen: <BuildScreen />, tilt: 3 },
  { title: "Change anything, just by asking.", sr: "Someone asks Maxxe to change the colours to black and gold, and the website switches to the new look.", screen: <ChangeScreen />, tilt: -3 },
  { title: "Put it online in one tap.", sr: "One tap on Publish and the website is online at its own address.", screen: <PublishScreen />, tilt: 3 },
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
    <span className="relative block">
      <span className="absolute inset-[12%] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,.4),transparent)] blur-2xl" />
      <EmployeeAvatar id="maxxe" mood="happy" still className="relative w-full" />
    </span>
  );
}

/** One card of the panorama: its slice of the shared background, every piece that reaches it, and its headline. */
function Panel({ i, title, sr, children }: { i: number; title: string; sr?: string; children?: ReactNode }) {
  const at = (x: number) => `calc(${(x - i) * 100}% + ${(x - i) * GAP}px)`;
  return (
    <li className="relative aspect-[4/5] w-[66vw] max-w-[300px] sm:aspect-[9/16] shrink-0 snap-start overflow-hidden rounded-[30px] text-white shadow-[0_18px_36px_-24px_rgba(30,41,99,.4)] sm:w-[270px] lg:aspect-[5/7] lg:w-[calc((100%-32px)/3)] lg:max-w-none">
      {/* This card's slice of one long background */}
      <span aria-hidden className="absolute inset-y-0" style={{ left: at(0), width: `calc(${COUNT * 100}% + ${(COUNT - 1) * GAP}px)` }}>
        <span className="absolute inset-0 bg-[linear-gradient(100deg,#1d4ed8_0%,#2563eb_18%,#4f46e5_36%,#6d28d9_53%,#312e81_68%,#0f172a_80%,#1e40af_92%,#2563eb_100%)]" />
        <span className="absolute inset-0 bg-[radial-gradient(15%_40%_at_11%_78%,rgba(255,255,255,.22),transparent_70%),radial-gradient(13%_36%_at_48%_20%,rgba(244,114,182,.25),transparent_70%),radial-gradient(14%_45%_at_74%_75%,rgba(56,189,248,.28),transparent_70%),radial-gradient(12%_40%_at_92%_40%,rgba(255,255,255,.2),transparent_70%)]" />
        <span className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.1)_1px,transparent_1px)] [background-size:20px_20px] [mask-image:linear-gradient(to_bottom,transparent,#000_60%)]" />
      </span>
      {PIECES.map((p) => (
        <span key={p.key} aria-hidden className={`pointer-events-none absolute block ${p.float ? "hero-mascot" : ""}`} style={{ left: at(p.x), top: `${p.y}%`, width: `${p.w}%`, zIndex: p.z, transform: p.tilt ? `rotate(${p.tilt}deg)` : undefined }}>
          {p.node}
        </span>
      ))}
      <p className="relative z-10 p-6 text-balance text-[1.5rem] font-semibold leading-[1.1] tracking-[-0.03em] [text-shadow:0_2px_16px_rgba(15,23,42,.25)] lg:p-7 lg:text-[1.75rem]">{title}</p>
      {sr && <span className="sr-only">{sr}</span>}
      {children}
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
    <section aria-labelledby="hero-title" className="mk-demo relative overflow-hidden bg-[#f6f7fb]">
      {/* Tall cards with real screenshots, swipe on a phone */}
      <div className="mx-auto max-w-6xl pb-2 pt-4 sm:pb-4 sm:pt-8 lg:px-8">
        <h2 className="sr-only">See Maxxe in action</h2>
        <CardScroller label="See Maxxe in action">
          {CARDS.map(({ screen, tilt, ...c }, i) => (
            <Panel key={c.title} i={i} {...c}>
              <span aria-hidden className="absolute left-1/2 top-[25%] z-[2] w-[70%] -translate-x-1/2" style={{ rotate: `${tilt}deg` }}>
                <DemoPhone>{screen}</DemoPhone>
              </span>
            </Panel>
          ))}
          {/* The last card is just a way in */}
          <Panel i={4} title="Ready when you are.">
            <a href={appHref("/signup")} className="group/cta emp-host absolute inset-0 z-20 flex flex-col justify-end p-6 lg:p-7">
              <span aria-hidden className="absolute left-1/2 top-[21%] w-[62%] -translate-x-1/2">
                <span className="absolute inset-[14%] rounded-full bg-[radial-gradient(closest-side,rgba(96,165,250,.55),transparent)] blur-2xl" />
                <EmployeeAvatar id="maxxe" className="relative w-full" />
              </span>
              <span className="relative text-[15px] leading-snug text-white/80">Make your website with Maxxe today. Free to start, no card needed.</span>
              <span className="relative mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[15.5px] font-semibold text-[#0f172a] shadow-[0_16px_40px_-12px_rgba(2,6,23,.6)] transition group-hover/cta:scale-[1.02] group-hover/cta:shadow-[0_20px_50px_-12px_rgba(2,6,23,.7)]">
                Sign up free<ArrowRight className="size-4 transition group-hover/cta:translate-x-0.5" />
              </span>
            </a>
          </Panel>
        </CardScroller>
      </div>

      {/* Ask Maxxe: the heading and the box, right under the cards */}
      <div className="relative px-5 pb-10 pt-6 text-center sm:px-8 sm:pb-14 sm:pt-8">
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-full max-w-4xl bg-[radial-gradient(50%_60%_at_50%_45%,rgba(37,99,235,.12),transparent_70%)]" />
        <h1 id="hero-title" className="relative text-balance text-[1.9rem] font-bold leading-[1.08] tracking-[-0.04em] text-[#0f172a] sm:text-[2.6rem] lg:text-[2.9rem]">Easily build your website in minutes</h1>
        <div className="relative mx-auto mt-5 flex max-w-[52rem] justify-center sm:mt-6">{prompt}</div>
        <p className="relative mt-3 text-[14px] text-[#64748b]">Free to start · No card needed · Works on any phone, tablet or computer</p>
        <div className="relative mt-1.5 text-[14.5px] text-[#475569]">{redesign}</div>
      </div>

      {/* Plain facts, like the row under an app's name: one slim line */}
      <div className="border-y border-black/[.05] bg-white/80 backdrop-blur">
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

    </section>
  );
}
