import type { ReactNode } from "react";
import { ArrowRight, Briefcase, Code2, Gift, MapPin } from "lucide-react";
import { appHref } from "@/lib/domains";
import { CardScroller } from "@/components/marketing/CardScroller";
import { BuildChip, BuildScreen, ChangeScreen, ChatScreen, DemoPhone } from "@/components/marketing/BuildDemo";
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
  { key: "ring-a", x: 0.5, y: 46, w: 84, node: <Ring /> },
  { key: "ring-b", x: 1.7, y: 80, w: 60, node: <Ring thin /> },
  { key: "ring-c", x: 2.72, y: 86, w: 54, node: <Ring thin /> },
  { key: "ring-d", x: 3.6, y: 70, w: 56, node: <Ring /> },
  // Maxxe steps out of the first card to lean on the chat
  { key: "maxxe", x: 0.3, y: 33, w: 120, z: 3, float: true, node: <Mascot /> },
  // Ticks pop out of the building phone and across into the next card
  { key: "chip-1", x: 2.5, y: 36, w: 60, z: 3, node: <BuildChip k={1} label="Words written" /> },
  { key: "chip-2", x: 2.56, y: 46, w: 60, z: 3, node: <BuildChip k={2} label="Photos chosen" /> },
  { key: "chip-3", x: 2.5, y: 56, w: 60, z: 3, node: <BuildChip k={3} label="Colours and fonts" /> },
  { key: "chip-4", x: 2.56, y: 66, w: 60, z: 3, node: <BuildChip k={4} label="Pages built" /> },
];

const COUNT = 5;

const CARDS: { title: string; sr: string; screen?: ReactNode; tilt?: number }[] = [
  { title: "Meet Maxxe, your website designer.", sr: "Maxxe, the friendly ghost with a blue cap, holding a laptop." },
  { title: "Tell Maxxe about your business.", sr: "On a phone, someone tells Maxxe they run a strategy consultancy in Leeds, and Maxxe starts building.", screen: <ChatScreen />, tilt: 4 },
  { title: "Watch your website appear.", sr: "The website draws onto the phone, top to bottom, as Maxxe writes the words, picks photos, colours and fonts, and builds the pages.", screen: <BuildScreen />, tilt: -3 },
  { title: "Change anything, just by asking.", sr: "Someone asks Maxxe to change the colours to black and gold, and the website switches to the new look.", screen: <ChangeScreen />, tilt: 3 },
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
function Panel({ i, title, sr, children }: { i: number; title: string; sr?: string; children?: ReactNode }) {
  const at = (x: number) => `calc(${(x - i) * 100}% + ${(x - i) * GAP}px)`;
  return (
    <li className="relative aspect-[9/16] w-[72vw] max-w-[300px] shrink-0 snap-start overflow-hidden rounded-[30px] text-white shadow-[0_30px_60px_-30px_rgba(30,41,99,.65)] sm:w-[270px] lg:aspect-[5/7] lg:w-[calc((100%-32px)/3)] lg:max-w-none">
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
      {/* The app's header band */}
      <div className="relative isolate overflow-hidden bg-[linear-gradient(120deg,#1d4ed8,#2563eb_45%,#4f46e5)] text-white max-md:hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_85%_10%,rgba(255,255,255,.18),transparent_60%),radial-gradient(40%_60%_at_0%_100%,rgba(15,23,42,.35),transparent_70%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_left,#000,transparent_65%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pb-12 pt-10 sm:px-8 sm:pb-14 sm:pt-14 md:grid-cols-[auto_minmax(0,1fr)]">
          {/* The app icon: glossy, with a slowly cycling LED rim and Maxxe inside */}
          <span className="app-icon-rim relative mx-auto grid size-36 shrink-0 place-items-center rounded-[2.2rem] p-[3px] shadow-[0_30px_60px_-20px_rgba(2,6,23,.65)] sm:size-44 md:mx-0 md:size-52">
            <span className="emp-host relative grid size-full place-items-center overflow-hidden rounded-[calc(2.2rem-3px)] bg-[linear-gradient(165deg,#ffffff_0%,#eef3ff_55%,#c7d7fe_100%)]">
              <span aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white to-transparent opacity-90" />
              <span aria-hidden className="absolute inset-x-[10%] bottom-[4%] h-[30%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(37,99,235,.3),transparent)]" />
              <EmployeeAvatar id="maxxe" mood="happy" className="relative size-[94%] translate-y-[5%]" />
            </span>
          </span>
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
      <div className="border-b border-black/[.05] bg-white/80 backdrop-blur max-md:hidden">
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
      <div className="mx-auto max-w-6xl pb-8 pt-4 sm:py-14 lg:px-8">
        {/* On phones the header band is hidden, so the page heading lives here for screen readers */}
        <h1 className="sr-only md:hidden">Maxxe: turn your idea into a website in minutes</h1>
        <h2 className="sr-only">See Maxxe in action</h2>
        <CardScroller label="See Maxxe in action">
          {CARDS.map(({ screen, tilt, ...c }, i) => (
            <Panel key={c.title} i={i} {...c}>
              {screen && (
                <span aria-hidden className="absolute left-1/2 top-[28%] z-[2] w-[68%] -translate-x-1/2" style={{ rotate: `${tilt}deg` }}>
                  <DemoPhone>{screen}</DemoPhone>
                </span>
              )}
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
    </section>
  );
}
