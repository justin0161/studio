import type { ReactNode } from "react";
import { ArrowRight, Briefcase, Code2, Gift, MapPin } from "lucide-react";
import { appHref } from "@/lib/domains";
import { CardScroller } from "@/components/marketing/CardScroller";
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
  // A ring that carries on into the sign-up card
  { key: "ring-d", x: 3.6, y: 38, w: 50, node: <Ring /> },
];

const COUNT = 5;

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

/** A tilted wall of real screenshots of the app, behind the header's blue overlay. */
function ScreenWall() {
  const cols = [
    ["/home/app-chat.webp", "/home/app-site.webp", "/home/app-dash.webp"],
    ["/home/app-dash.webp", "/home/app-chat.webp", "/home/app-site.webp"],
    ["/home/app-site.webp", "/home/app-dash.webp", "/home/app-chat.webp"],
    ["/home/app-chat.webp", "/home/app-site.webp", "/home/app-dash.webp"],
  ];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 -z-20 w-full overflow-hidden lg:w-[68%]">
      <div className="absolute -right-[8%] -top-[30%] flex w-[120%] rotate-[-14deg] gap-5 opacity-60 lg:w-[105%]">
        {cols.map((col, i) => (
          <div key={i} className={`flex flex-1 flex-col gap-5 ${i % 2 ? "translate-y-[18%]" : ""}`}>
            {col.map((src, k) => (
              <span key={k} className="block rounded-[1.6rem] bg-[#0b0d14] p-[5px] shadow-[0_30px_50px_-20px_rgba(2,6,23,.6)]">
                {/* eslint-disable-next-line @next/next/no-img-element -- decorative screenshots, already optimised */}
                <img src={src} alt="" width={390} height={844} loading="lazy" decoding="async" className="block aspect-[390/844] w-full rounded-[1.3rem] object-cover object-top" />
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
    <section aria-labelledby="hero-title" className="relative overflow-hidden bg-[#f6f7fb]">
      {/* The app's header band: Maxxe in front of a wall of the app in use */}
      <div className="relative isolate overflow-hidden bg-[#1d4ed8] text-white max-md:hidden">
        <ScreenWall />
        {/* Overlays: solid blue where the words are, fading to show the app on the right */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(90deg,#1d4ed8_0%,rgba(29,78,216,.94)_38%,rgba(37,99,235,.55)_70%,rgba(79,70,229,.35)_100%)] max-lg:bg-[linear-gradient(180deg,rgba(29,78,216,.82),rgba(29,78,216,.95)_55%,#1d4ed8)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_70%_at_78%_45%,rgba(96,165,250,.45),transparent_70%),radial-gradient(40%_60%_at_0%_100%,rgba(15,23,42,.4),transparent_70%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-[#1e3a8a]/50 to-transparent" />

        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-14 pt-10 sm:px-8 sm:pb-16 sm:pt-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] lg:pb-20 lg:pt-16">
          <div className="text-center lg:text-start">
            {/* The app icon, glossy, with a slowly cycling LED rim */}
            <div className="flex items-center justify-center gap-3.5 lg:justify-start">
              <span className="app-icon-rim relative grid size-[76px] shrink-0 place-items-center rounded-[22px] p-[2.5px] shadow-[0_20px_40px_-14px_rgba(2,6,23,.7)] sm:size-[88px] sm:rounded-[26px]">
                <span className="emp-host relative grid size-full place-items-center overflow-hidden rounded-[19.5px] bg-[linear-gradient(165deg,#ffffff_0%,#eef3ff_55%,#c7d7fe_100%)] sm:rounded-[23.5px]">
                  <span aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white to-transparent opacity-90" />
                  <span aria-hidden className="absolute inset-x-[10%] bottom-[4%] h-[30%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(37,99,235,.3),transparent)]" />
                  <EmployeeAvatar id="maxxe" still className="relative size-[96%] translate-y-[5%]" />
                </span>
              </span>
              <span className="text-start">
                <span className="block text-[17px] font-semibold tracking-[-0.01em]">Maxxe</span>
                <span className="block text-[13px] text-white/70">Your AI website designer</span>
              </span>
            </div>
            <h1 id="hero-title" className="mt-7 text-balance text-[2.5rem] font-bold leading-[1.02] tracking-[-0.045em] sm:text-[3.5rem] lg:text-[4rem]">Turn your idea into a website in minutes.</h1>
            <p className="mx-auto mt-4 max-w-xl text-[1.05rem] leading-relaxed text-white/80 sm:text-[1.15rem] lg:mx-0">Tell Maxxe about your business. Get pages, words and photos, then change anything just by asking.</p>
            <div className="mt-7 flex justify-center lg:justify-start">{prompt}</div>
            <div className="mt-3 text-[14.5px] text-white/80">{redesign}</div>
          </div>

          {/* Maxxe, big, floating in front of the app */}
          <div aria-hidden className="emp-host relative mx-auto hidden w-full max-w-[420px] lg:block">
            <span className="absolute inset-[8%] rounded-full bg-[radial-gradient(closest-side,rgba(147,197,253,.6),transparent)] blur-3xl" />
            <span className="absolute inset-[2%] rounded-full border-[22px] border-white/15" />
            <span className="hero-mascot relative block">
              <EmployeeAvatar id="maxxe" mood="happy" className="w-full" />
            </span>
            <span className="absolute -left-12 top-[4%] max-w-[220px] rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[14px] font-medium leading-snug text-[#0f172a] shadow-[0_20px_40px_-14px_rgba(2,6,23,.55)]">
              Hi! What does your business do? I&apos;ll build your website.
            </span>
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
          {CARDS.map((c, i) => <Panel key={c.title} i={i} {...c} />)}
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
