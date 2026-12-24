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
  // Maxxe, peeking out from behind the phones between the first two cards
  { key: "maxxe", x: 0.58, y: 52, w: 84, z: 1, float: true, node: <Mascot /> },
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

/** The Maxxe M, drawn as shapes so it stays sharp at any size: two legs and the folded ribbon between them. */
function BrandM({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 96" className={className} aria-label="Maxxe" role="img">
      <path d="M78 0h40L64 74 44 52z" fill="#3b82f6" />
      <path d="M0 12 30 34v62H0z" fill="#2557d6" />
      <path d="M120 12 90 34v62h30z" fill="#2557d6" />
      <path d="M0 0h40l38 46-14 28z" fill="#60a5fa" />
      <path d="M64 74 78 46l12-12v14z" fill="#1d4ed8" opacity=".55" />
    </svg>
  );
}


/** A tilted wall of real screenshots (the app, and a website Maxxe made) behind the header's blue wash. */
function ScreenWall() {
  const shots = ["/home/wall-chat.webp", "/home/build-site.webp", "/home/wall-dash.webp", "/home/build-gold.webp", "/home/wall-editor.webp"];
  const cols = [0, 1, 2, 3, 4].map((c) => [0, 1, 2].map((r) => shots[(c * 2 + r) % shots.length]));
  return (
    <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 -z-20 w-[62%] overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_30%)]">
      <div className="absolute -right-[6%] -top-[45%] flex w-[112%] rotate-[-12deg] gap-4 opacity-70">
        {cols.map((col, i) => (
          <div key={i} className={`flex flex-1 flex-col gap-4 ${i % 2 ? "translate-y-[14%]" : ""}`}>
            {col.map((src, k) => (
              <span key={k} className="block rounded-[1.4rem] bg-[#0b0d14] p-[4px] shadow-[0_30px_50px_-20px_rgba(2,6,23,.6)]">
                {/* eslint-disable-next-line @next/next/no-img-element -- decorative screenshots, already optimised */}
                <img src={src} alt="" width={390} height={844} loading="lazy" decoding="async" className="block aspect-[390/844] w-full rounded-[1.15rem] object-cover object-top" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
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
      <div className="relative isolate overflow-hidden bg-[#1d4ed8] text-white">
        {/* Background: the app and a website Maxxe made, on a tilted wall behind a blue wash */}
        <ScreenWall />
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(100deg,#1d4ed8_0%,rgba(29,78,216,.96)_34%,rgba(37,99,235,.72)_60%,rgba(79,70,229,.55)_100%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(45%_70%_at_80%_20%,rgba(147,197,253,.35),transparent_70%),radial-gradient(35%_60%_at_100%_100%,rgba(139,92,246,.35),transparent_70%),radial-gradient(40%_60%_at_0%_100%,rgba(15,23,42,.35),transparent_70%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_right,#000,transparent_45%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-28 bg-gradient-to-t from-[#1e3a8a]/45 to-transparent" />
        {/* Maxxe, floating on the right with a hello */}
        <div aria-hidden className="emp-host pointer-events-none absolute bottom-6 right-[3%] hidden w-[230px] xl:block 2xl:right-[8%]">
          <span className="absolute -left-24 top-2 rounded-2xl rounded-br-md bg-white px-3.5 py-2.5 text-[13.5px] font-semibold leading-snug text-[#0f172a] shadow-[0_18px_36px_-14px_rgba(2,6,23,.55)]">Hi! Tell me about<br />your business 👋</span>
          <span className="block animate-[maxxe-bob_5s_ease-in-out_infinite] motion-reduce:animate-none">
            <EmployeeAvatar id="maxxe" mood="happy" className="w-full drop-shadow-[0_30px_30px_rgba(2,6,23,.45)]" />
          </span>
        </div>
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-5 pb-12 pt-10 sm:px-8 sm:pb-14 sm:pt-14 md:grid-cols-[auto_minmax(0,1fr)] xl:pe-56">
          {/* The app icon: glossy, with a slowly cycling LED rim and the M inside */}
          <span className="app-icon-rim relative mx-auto grid size-32 shrink-0 place-items-center rounded-[2rem] p-[3px] shadow-[0_30px_60px_-20px_rgba(2,6,23,.65)] sm:size-36 md:mx-0 md:size-40">
            <span className="relative grid size-full place-items-center overflow-hidden rounded-[calc(2rem-3px)] bg-[linear-gradient(165deg,#ffffff_0%,#eef3ff_55%,#c7d7fe_100%)]">
              <span aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white to-transparent opacity-90" />
              <span aria-hidden className="absolute inset-x-[14%] bottom-[8%] h-[24%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(37,99,235,.28),transparent)]" />
              <BrandM className="relative w-[64%] drop-shadow-[0_10px_14px_rgba(37,99,235,.35)]" />
            </span>
          </span>
          <div className="text-center md:text-start">
            <h1 id="hero-title" className="text-[2.2rem] font-bold leading-[1.04] tracking-[-0.045em] sm:text-[3rem] lg:text-[3.3rem]">Maxxe: AI Website Builder <span className="text-white/75">and Management Suite</span></h1>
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
      <div className="mx-auto max-w-6xl pb-8 pt-4 sm:py-14 lg:px-8">
        {/* On phones the header band is hidden, so the page heading lives here for screen readers */}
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
    </section>
  );
}
