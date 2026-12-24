import type { ReactNode } from "react";
import { Briefcase, Code2, Gift, MapPin } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";

/** A real screenshot of Maxxe on a phone, in a slim modern frame. */
function Phone({ src, alt, tilt = 0, className = "" }: { src: string; alt: string; tilt?: number; className?: string }) {
  return (
    <div className={`relative w-[78%] rounded-[2.1rem] bg-[#0b0d14] p-[6px] shadow-[0_40px_60px_-24px_rgba(10,12,40,.65),0_0_0_1px_rgba(255,255,255,.18)_inset] ${className}`} style={{ transform: tilt ? `rotate(${tilt}deg)` : undefined }}>
      <span aria-hidden className="absolute left-1/2 top-[11px] z-10 h-[14px] w-[34%] -translate-x-1/2 rounded-full bg-black" />
      {/* eslint-disable-next-line @next/next/no-img-element -- real screenshots of the app, already optimised */}
      <img src={src} alt={alt} width={390} height={844} loading="lazy" decoding="async" className="block aspect-[390/844] w-full rounded-[1.75rem] object-cover object-top" />
    </div>
  );
}

/** Soft white rings in the corner of a card, like a sticker on the background. */
function Rings({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`pointer-events-none absolute ${className}`}>
      <span className="absolute inset-0 rounded-full border-[26px] border-white/90" />
      <span className="absolute inset-[38%] rounded-full bg-white/10" />
    </span>
  );
}

type Card = { title: string; tone: string; phone?: { src: string; alt: string; tilt?: number }; mascot?: boolean; rings: string; layout: "top" | "side" };

const CARDS: Card[] = [
  { title: "Meet Maxxe, your website designer.", tone: "from-[#2563eb] to-[#1e40af]", mascot: true, rings: "-right-28 -bottom-24 size-64", layout: "top" },
  { title: "Tell Maxxe about your business.", tone: "from-[#4f46e5] to-[#3730a3]", phone: { src: "/home/app-chat.webp", alt: "Chatting with Maxxe in the app" }, rings: "-left-24 -bottom-24 size-60", layout: "top" },
  { title: "Your idea becomes a website in minutes.", tone: "from-[#6d28d9] to-[#4c1d95]", phone: { src: "/home/app-site.webp", alt: "A website Maxxe made, on a phone", tilt: 9 }, rings: "-left-20 -bottom-20 size-56", layout: "side" },
  { title: "Change anything, just by asking.", tone: "from-[#2563eb] to-[#4338ca]", phone: { src: "/home/app-thread.webp", alt: "Maxxe showing new looks in the chat" }, rings: "-right-24 -bottom-24 size-56", layout: "top" },
  { title: "Edit on your phone. Publish in one tap.", tone: "from-[#0ea5e9] to-[#1d4ed8]", phone: { src: "/home/app-editor.webp", alt: "The website editor on a phone", tilt: -8 }, rings: "-left-20 -bottom-20 size-56", layout: "side" },
  { title: "See who's on your website, live.", tone: "from-[#1e293b] to-[#0b1020]", phone: { src: "/home/app-dash.webp", alt: "The dashboard with the live visitors globe" }, rings: "-left-16 -bottom-16 size-52", layout: "top" },
];

function Shot({ c }: { c: Card }) {
  return (
    <li className={`group relative flex aspect-[9/16] w-[72vw] max-w-[300px] shrink-0 snap-start flex-col overflow-hidden rounded-[30px] bg-gradient-to-br p-6 text-white shadow-[0_30px_60px_-30px_rgba(30,41,99,.6)] ring-1 ring-black/5 transition duration-500 hover:-translate-y-1.5 sm:w-[270px] ${c.tone}`}>
      <Rings className={c.rings} />
      <p className={`relative z-20 text-balance font-semibold leading-[1.12] tracking-[-0.03em] ${c.layout === "side" ? "max-w-[62%] text-[1.55rem]" : "text-center text-[1.35rem]"}`}>{c.title}</p>
      {c.mascot ? (
        <div className="emp-host relative mt-auto flex flex-1 items-end justify-center">
          <span aria-hidden className="absolute bottom-[12%] left-1/2 size-[75%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,.35),transparent)] blur-xl" />
          <EmployeeAvatar id="maxxe" mood="happy" className="relative -mb-4 w-[108%] max-w-none transition duration-500 group-hover:-translate-y-2" />
        </div>
      ) : c.layout === "side" ? (
        <div className="absolute -bottom-28 -right-10 w-[70%] transition duration-500 group-hover:-translate-y-2">
          <Phone {...c.phone!} className="w-full" />
        </div>
      ) : (
        <div className="relative mt-5 flex flex-1 justify-center">
          <div className="absolute top-0 w-[82%] transition duration-500 group-hover:-translate-y-2">
            <Phone {...c.phone!} className="w-full" />
          </div>
        </div>
      )}
    </li>
  );
}

/**
 * The top of the homepage, laid out like an app's store page: the app icon and name,
 * a row of plain facts, then tall cards with real screenshots of Maxxe in use.
 */
export function AppStoreHero({ prompt, redesign }: { prompt: ReactNode; redesign: ReactNode }) {
  const facts = [
    { k: "Price", v: "Free", sub: "to start", icon: Gift },
    { k: "Category", v: "Business", sub: "Websites", icon: Briefcase },
    { k: "Made in", v: "UK", sub: "For UK businesses", icon: MapPin },
    { k: "Coding", v: "None", sub: "Just ask Maxxe", icon: Code2 },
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

      {/* Plain facts, like the row under an app's name */}
      <div className="border-b border-black/[.06] bg-white">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 divide-black/[.07] px-5 py-5 sm:grid-cols-4 sm:divide-x sm:px-8 rtl:divide-x-reverse">
          {facts.map((f) => (
            <div key={f.k} className="flex flex-col items-center py-2 text-center">
              <dt className="text-[11.5px] font-semibold uppercase tracking-[.12em] text-[#64748b]">{f.k}</dt>
              <dd className="mt-1.5 flex items-center gap-1.5 text-[1.45rem] font-bold tracking-[-0.03em] text-[#0f172a]"><f.icon className="size-5 text-[#64748b]" strokeWidth={2} />{f.v}</dd>
              <dd className="text-[13px] text-[#64748b]">{f.sub}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Tall cards with real screenshots, swipe on a phone */}
      <div className="mx-auto max-w-[1400px] py-10 sm:py-14">
        <h2 className="sr-only">See Maxxe in action</h2>
        <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-6 pt-2 [scrollbar-width:none] sm:scroll-px-8 sm:px-8 [&::-webkit-scrollbar]:hidden">
          {CARDS.map((c) => <Shot key={c.title} c={c} />)}
        </ul>
      </div>
    </section>
  );
}
