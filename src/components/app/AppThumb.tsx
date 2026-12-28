import type { AppDef } from "@/lib/apps/catalog";
import { AppIcon } from "@/components/app/AppIcon";
import { cn } from "@/lib/utils";

/*
 * An app's thumbnail: a small, wordless illustration of what it adds to a website, drawn in the
 * app's own colours on a soft tinted backdrop. Shapes only (no words), so it reads in any language.
 */

type C = { a: string; b: string };

const card = "rounded-xl bg-white shadow-[0_10px_30px_-12px_rgba(15,23,42,.35)] ring-1 ring-black/[.05]";
const line = (w: string, c = "#e2e8f0", h = "h-1.5") => <span className={cn("block rounded-full", h)} style={{ width: w, background: c }} />;

function Seo({ a, b }: C) {
  return (
    <div className={cn(card, "w-[78%] p-3")}>
      <div className="mb-2.5 flex items-center gap-2 rounded-full bg-slate-100 px-2.5 py-1.5">
        <span className="size-2.5 rounded-full ring-2 ring-slate-400" />{line("55%", "#cbd5e1")}
      </div>
      {[0, 1].map((k) => (
        <div key={k} className={cn("rounded-lg p-2", k === 0 && "ring-2")} style={k === 0 ? { boxShadow: `0 0 0 2px ${a}55`, background: `${a}0f` } : undefined}>
          {line("40%", "#94a3b8", "h-1")}
          <span className="mt-1.5 block h-2 rounded-full" style={{ width: k ? "60%" : "75%", background: k ? "#c4b8ff" : "#6c47ff" }} />
          <span className="mt-1.5 block space-y-1">{line("90%")}{line("70%")}</span>
        </div>
      ))}
      <span className="absolute right-3 top-3 grid size-8 place-items-center rounded-full text-white shadow-lg" style={{ background: `linear-gradient(180deg,${a},${b})` }}>
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 16l5-5 4 4 7-7" /><path d="M15 8h5v5" /></svg>
      </span>
    </div>
  );
}

function Bookings({ a, b }: C) {
  return (
    <div className={cn(card, "flex w-[84%] gap-3 p-3")}>
      <div className="grid flex-1 grid-cols-7 gap-1">
        {Array.from({ length: 21 }, (_, i) => (
          <span key={i} className="aspect-square rounded-[5px]" style={{ background: i === 10 ? `linear-gradient(180deg,${a},${b})` : i % 7 > 4 ? "#f1f5f9" : "#e8eef7" }} />
        ))}
      </div>
      <div className="flex w-[34%] flex-col gap-1.5">
        {[0, 1, 2, 3].map((k) => (
          <span key={k} className="h-4 rounded-md" style={k === 1 ? { background: `linear-gradient(180deg,${a},${b})` } : { boxShadow: `inset 0 0 0 1.5px ${a}55` }} />
        ))}
      </div>
    </div>
  );
}

const Star = ({ c }: { c: string }) => <svg viewBox="0 0 24 24" className="size-3.5" fill={c}><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" /></svg>;
function Reviews({ a }: C) {
  return (
    <div className="relative h-[72%] w-[80%]">
      <div className={cn(card, "absolute right-0 top-0 w-[68%] rotate-3 p-3 opacity-80")}>
        <span className="flex gap-0.5">{[0, 1, 2, 3, 4].map((k) => <Star key={k} c={a} />)}</span>
        <span className="mt-2 block space-y-1">{line("90%")}{line("60%")}</span>
      </div>
      <div className={cn(card, "absolute bottom-0 left-0 w-[72%] -rotate-2 p-3")}>
        <span className="flex items-center gap-2"><span className="size-6 rounded-full bg-gradient-to-br from-slate-200 to-slate-300" />{line("40%", "#cbd5e1")}</span>
        <span className="mt-2 flex gap-0.5">{[0, 1, 2, 3, 4].map((k) => <Star key={k} c={a} />)}</span>
        <span className="mt-2 block space-y-1">{line("95%")}{line("80%")}{line("50%")}</span>
      </div>
    </div>
  );
}

function Signups({ a, b }: C) {
  return (
    <div className={cn(card, "w-[80%] p-4 text-center")}>
      <span className="mx-auto grid size-10 place-items-center rounded-2xl" style={{ background: `${a}22`, color: b }}>
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3.5 7l8.5 6 8.5-6" /></svg>
      </span>
      <span className="mx-auto mt-2.5 block w-[70%] space-y-1">{line("100%", "#cbd5e1", "h-2")}{line("75%")}</span>
      <span className="mt-3 flex gap-1.5">
        <span className="h-6 flex-1 rounded-full bg-slate-100 ring-1 ring-slate-200" />
        <span className="h-6 w-[32%] rounded-full" style={{ background: `linear-gradient(180deg,${a},${b})` }} />
      </span>
    </div>
  );
}

function Contacts({ a, b }: C) {
  const tones = ["#fde68a", "#d9d0ff", "#fbcfe8"];
  return (
    <div className={cn(card, "w-[82%] divide-y divide-slate-100 px-3 py-1.5")}>
      {tones.map((t, k) => (
        <div key={k} className="flex items-center gap-2.5 py-2">
          <span className="size-7 shrink-0 rounded-full" style={{ background: t }} />
          <span className="flex-1 space-y-1">{line(k === 1 ? "55%" : "70%", "#cbd5e1", "h-2")}{line("45%")}</span>
          <span className="h-4 w-10 rounded-full" style={k === 0 ? { background: `linear-gradient(180deg,${a},${b})` } : { background: `${a}26` }} />
        </div>
      ))}
    </div>
  );
}

// A fixed, made-up pattern that reads as a QR code.
const QR = "1110101110100010100010111110101010101110100010110110100010101111111010101010101111111000000011010000000011101001111001101010110010011100100101001011010110110110001101011100010110100010101110101101011100100110000000110100101010111111101101100110111010010111000111010101110101001011101011101101010111010100101000101111110011111";
function Qr({ a, b }: C) {
  const n = 17;
  // The three corner squares of a QR code, with a clear gap round them; the rest from the pattern.
  const corner = (r: number, c: number) => {
    const lr = r >= n - 5 ? r - (n - 5) : r, lc = c >= n - 5 ? c - (n - 5) : c;
    const near = (r <= 5 || r >= n - 6) && (c <= 5 || c >= n - 6) && !(r >= n - 6 && c >= n - 6);
    if (!near) return null;
    if (lr > 4 || lc > 4 || r === 5 || c === 5 || r === n - 6 || c === n - 6) return false;
    return lr === 0 || lr === 4 || lc === 0 || lc === 4 || (lr === 2 && lc === 2);
  };
  return (
    <div className={cn(card, "relative p-3")}>
      <div className="grid gap-[1.5px]" style={{ gridTemplateColumns: `repeat(${n}, 7px)` }}>
        {Array.from({ length: n * n }, (_, i) => {
          const k = corner(Math.floor(i / n), i % n);
          const on = k === null ? QR[i % QR.length] === "1" : k;
          return <span key={i} className="size-[7px] rounded-[1.5px]" style={{ background: on ? b : "transparent" }} />;
        })}
      </div>
      <span className="absolute -bottom-2 -right-2 grid size-9 place-items-center rounded-xl text-white shadow-lg" style={{ background: `linear-gradient(180deg,${a},${b})` }}>
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3M4 12h16" /></svg>
      </span>
    </div>
  );
}

const Pin = ({ c, className }: { c: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={cn("absolute size-7 drop-shadow-md", className)}><path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z" fill={c} /><circle cx="12" cy="10" r="2.6" fill="#fff" /></svg>
);
function Directory({ a, b }: C) {
  return (
    <div className={cn(card, "relative h-[76%] w-[84%] overflow-hidden bg-[#eef3f8]")}>
      <svg viewBox="0 0 200 120" className="absolute inset-0 size-full" preserveAspectRatio="none">
        <path d="M-10 80 C 40 60, 80 100, 130 70 S 190 40, 220 55" stroke="#fff" strokeWidth="10" fill="none" />
        <path d="M60 -10 L 80 130" stroke="#fff" strokeWidth="7" />
        <path d="M150 -10 L 135 130" stroke="#fff" strokeWidth="5" />
        <rect x="95" y="10" width="34" height="24" rx="4" fill="#d9f2e3" /><rect x="12" y="20" width="30" height="34" rx="4" fill="#d9f2e3" />
      </svg>
      <Pin c={b} className="left-[22%] top-[38%]" /><Pin c={a} className="left-[55%] top-[16%]" /><Pin c={b} className="left-[72%] top-[52%]" />
      <div className="absolute bottom-2 left-2 right-2 flex items-center gap-2 rounded-lg bg-white p-1.5 shadow-md">
        <span className="size-6 rounded-md" style={{ background: `${a}33` }} /><span className="flex-1 space-y-1">{line("60%", "#cbd5e1")}{line("40%")}</span>
      </div>
    </div>
  );
}

function Properties({ a, b }: C) {
  return (
    <div className="flex w-[86%] gap-2.5">
      {[0, 1].map((k) => (
        <div key={k} className={cn(card, "flex-1 overflow-hidden", k && "translate-y-3 opacity-90")}>
          <div className="relative h-16" style={{ background: k ? "linear-gradient(160deg,#bae6fd,#e0f2fe)" : `linear-gradient(160deg,${a}55,${a}22)` }}>
            <svg viewBox="0 0 60 40" className="absolute bottom-0 left-1/2 h-12 -translate-x-1/2"><path d="M8 40V20L30 6l22 14v20z" fill="#fff" /><path d="M4 22L30 4l26 18" stroke={b} strokeWidth="3" fill="none" strokeLinejoin="round" /><rect x="25" y="26" width="10" height="14" rx="1.5" fill={b} opacity=".85" /><rect x="13" y="22" width="8" height="7" rx="1" fill="#d9d0ff" /><rect x="39" y="22" width="8" height="7" rx="1" fill="#d9d0ff" /></svg>
          </div>
          <div className="space-y-1.5 p-2">
            <span className="block h-2 w-[50%] rounded-full" style={{ background: b }} />
            {line("80%")}
            <span className="flex gap-1">{[0, 1, 2].map((d) => <span key={d} className="h-1.5 w-3 rounded-full bg-slate-200" />)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function Events({ a, b }: C) {
  return (
    <div className="relative flex w-[82%] -rotate-3 overflow-hidden rounded-xl bg-white shadow-[0_14px_34px_-12px_rgba(15,23,42,.4)] ring-1 ring-black/[.05]">
      <div className="flex w-[30%] flex-col items-center justify-center gap-1 py-4 text-white" style={{ background: `linear-gradient(180deg,${a},${b})` }}>
        <span className="h-1.5 w-7 rounded-full bg-white/70" /><span className="h-5 w-8 rounded-md bg-white" /><span className="h-1.5 w-5 rounded-full bg-white/70" />
      </div>
      <div className="relative flex-1 space-y-2 p-3">
        <span className="absolute -left-2 top-1/2 size-4 -translate-y-1/2 rounded-full bg-[var(--thumb-bg)]" />
        {line("70%", "#94a3b8", "h-2")}{line("90%")}{line("55%")}
        <span className="flex gap-1.5 pt-1">
          <span className="h-5 w-14 rounded-full" style={{ background: `linear-gradient(180deg,${a},${b})` }} />
          <span className="h-5 w-8 rounded-full ring-1 ring-inset ring-slate-200" />
        </span>
      </div>
    </div>
  );
}

function Blog({ a, b }: C) {
  return (
    <div className={cn(card, "w-[84%] overflow-hidden")}>
      <div className="relative h-[68px]" style={{ background: `linear-gradient(135deg,${a}66,${b}33)` }}>
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-8 w-full"><path d="M0 40 L25 18 L42 30 L64 10 L100 36 V40Z" fill="#fff" opacity=".7" /></svg>
        <span className="absolute right-3 top-3 size-4 rounded-full bg-white/80" />
      </div>
      <div className="space-y-1.5 p-3">
        <span className="block h-1.5 w-10 rounded-full" style={{ background: b }} />
        {line("85%", "#94a3b8", "h-2")}{line("95%")}{line("70%")}
      </div>
    </div>
  );
}

function Jobs({ a, b }: C) {
  return (
    <div className={cn(card, "w-[84%] space-y-1.5 p-2.5")}>
      {[0, 1, 2].map((k) => (
        <div key={k} className="flex items-center gap-2.5 rounded-lg p-1.5" style={k === 0 ? { background: `${a}1a` } : undefined}>
          <span className="grid size-7 shrink-0 place-items-center rounded-lg" style={{ background: k === 0 ? `linear-gradient(180deg,${a},${b})` : "#f1f5f9" }}>
            <span className="h-2.5 w-3.5 rounded-[3px] border-2" style={{ borderColor: k === 0 ? "#fff" : "#94a3b8" }} />
          </span>
          <span className="flex-1 space-y-1">{line(k === 2 ? "50%" : "65%", "#cbd5e1", "h-2")}{line("40%")}</span>
          <span className="h-4 w-9 rounded-full" style={k === 0 ? { background: `linear-gradient(180deg,${a},${b})` } : { boxShadow: "inset 0 0 0 1.5px #e2e8f0" }} />
        </div>
      ))}
    </div>
  );
}

function WhatsApp({ a, b }: C) {
  return (
    <div className={cn(card, "relative h-[78%] w-[78%] overflow-visible p-3")}>
      <span className="block h-10 rounded-lg bg-slate-100" />
      <span className="mt-2 block space-y-1.5">{line("80%")}{line("60%")}{line("70%")}</span>
      <span className="absolute -right-2 bottom-12 max-w-[60%] rounded-2xl rounded-br-sm bg-white px-2.5 py-2 shadow-lg ring-1 ring-black/[.05]">{line("44px", "#cbd5e1")}<span className="mt-1 block">{line("30px")}</span></span>
      <span className="absolute -bottom-3 -right-3 grid size-12 place-items-center rounded-full text-white shadow-[0_10px_22px_-6px_rgba(22,163,74,.7)]" style={{ background: `linear-gradient(180deg,${a},${b})` }}>
        <svg viewBox="0 0 24 24" className="size-6" fill="currentColor"><path d="M12 3a9 9 0 00-7.8 13.5L3 21l4.6-1.2A9 9 0 1012 3zm0 16.3a7.3 7.3 0 01-3.7-1l-.3-.2-2.7.7.7-2.6-.2-.3A7.3 7.3 0 1112 19.3zm4-5.5c-.2-.1-1.3-.7-1.5-.7-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6 6 0 01-3-2.6c-.2-.4.2-.4.7-1.2.1-.2 0-.3 0-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.4a.8.8 0 00-.6.3 2.5 2.5 0 00-.8 1.9 4.4 4.4 0 00.9 2.3 10 10 0 003.9 3.4c1.4.6 2 .7 2.7.6a2.3 2.3 0 001.5-1c.2-.5.2-.9.1-1z" /></svg>
      </span>
    </div>
  );
}

function Announcement({ a, b }: C) {
  return (
    <div className={cn(card, "w-[84%] overflow-hidden")}>
      <div className="flex h-5 items-center gap-1 border-b border-slate-100 bg-slate-50 px-2">
        <span className="size-1.5 rounded-full bg-[#ff5f57]" /><span className="size-1.5 rounded-full bg-[#febc2e]" /><span className="size-1.5 rounded-full bg-[#28c840]" />
      </div>
      <div className="flex items-center justify-center gap-2 px-3 py-2" style={{ background: `linear-gradient(90deg,${a},${b})` }}>
        <span className="h-1.5 w-[40%] rounded-full bg-white/90" /><span className="h-3.5 w-10 rounded-full bg-white" />
      </div>
      <div className="space-y-1.5 p-3">
        <span className="flex justify-between">{line("22%", "#cbd5e1", "h-2")}<span className="flex gap-1.5">{line("18px")}{line("18px")}{line("18px")}</span></span>
        <span className="block h-9 rounded-md bg-slate-100" />
        {line("70%")}
      </div>
    </div>
  );
}

function Popups({ a, b }: C) {
  return (
    <div className="relative w-[84%]">
      <div className={cn(card, "space-y-1.5 p-3 opacity-70")}>{line("30%", "#cbd5e1", "h-2")}<span className="block h-10 rounded-md bg-slate-100" />{line("80%")}{line("60%")}</div>
      <div className={cn(card, "absolute left-1/2 top-1/2 w-[58%] -translate-x-1/2 -translate-y-1/2 space-y-1.5 p-2.5 text-center shadow-lg")}>
        <span className="mx-auto block h-2 w-[70%] rounded-full" style={{ background: b }} />
        <span className="block h-4 rounded-md bg-slate-100" />
        <span className="block h-4 rounded-full" style={{ background: a }} />
      </div>
    </div>
  );
}

const ART: Partial<Record<string, (c: C) => React.ReactNode>> = {
  seo: Seo, bookings: Bookings, reviews: Reviews, signups: Signups, contacts: Contacts, qr: Qr,
  directory: Directory, properties: Properties, events: Events, blog: Blog, jobs: Jobs, whatsapp: WhatsApp, announcement: Announcement, popups: Popups,
};

export function AppThumb({ app, className }: { app: Pick<AppDef, "id" | "colors" | "icon">; className?: string }) {
  const [a, b] = app.colors;
  const Art = ART[app.id];
  return (
    <div aria-hidden className={cn("relative flex items-center justify-center overflow-hidden", className)}
      style={{ ["--thumb-bg" as string]: `color-mix(in srgb, ${a} 14%, white)`, background: `radial-gradient(120% 90% at 15% 0%, color-mix(in srgb, ${a} 26%, white), transparent 60%), radial-gradient(90% 80% at 100% 100%, color-mix(in srgb, ${b} 16%, white), transparent 60%), color-mix(in srgb, ${a} 10%, white)` }}>
      {/* a faint dot grid, like a design canvas */}
      <span className="pointer-events-none absolute inset-0 opacity-[.35] [background-image:radial-gradient(rgba(15,23,42,.18)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      {/* Drawn at one size and scaled to the card, so it looks the same on a phone and a big screen. */}
      <div className="absolute left-1/2 top-1/2 h-[191px] w-[340px] -translate-x-1/2 -translate-y-1/2 scale-[.52] sm:scale-[.82] md:scale-100 xl:scale-[.9] 2xl:scale-100">
        <div className="flex size-full items-center justify-center transition duration-500 group-hover:-translate-y-1 group-hover:scale-[1.03]">
          {Art ? <Art a={a} b={b} /> : <AppIcon app={app} size={64} />}
        </div>
      </div>
    </div>
  );
}
