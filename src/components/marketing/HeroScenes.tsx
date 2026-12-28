import type { CSSProperties, ReactNode } from "react";
import {
  Bell, Calendar, Camera, Check, Clock, FileText, Hash, Heart, Home, KeyRound, Mail, MailOpen, MapPin, Megaphone,
  MessageSquare, MousePointer2, Palette, Phone, PhoneIncoming, Search, Send, Smartphone, Star, Target, TrendingUp, UserRound, Users,
} from "lucide-react";
import { memberById, type MemberId } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

/**
 * The homepage header's moving background: one scene per AI teammate, in their colours, made of
 * small cards about their job that drift around the edges. The scene changes with the headline.
 * Only the scene that's showing runs its animations. Everything here is decoration (aria-hidden).
 */

type C = { rim: string; from: string; soft: string; body: string };

/** Where the six cards sit: three down each side, clear of the headline and the box. */
// Phones show just the colours: there's no room for cards beside the headline.
const SLOTS: CSSProperties[] = [
  { left: "5%", top: "13%" }, { left: "2.5%", top: "43%" }, { left: "8%", top: "73%" },
  { right: "5%", top: "11%" }, { right: "2.5%", top: "41%" }, { right: "7%", top: "71%" },
];

const card = "rounded-2xl bg-white/92 p-3 text-[12px] leading-snug text-[#0b0b0f] shadow-[0_22px_44px_-22px_rgba(15,23,42,.35)] ring-1 ring-black/[.05] backdrop-blur-sm";
const pill = "inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-semibold text-[#0b0b0f] shadow-[0_14px_30px_-16px_rgba(15,23,42,.4)] ring-1 ring-black/[.05]";

function Tick({ c }: { c: C }) {
  return <span className="grid size-4 place-items-center rounded-full text-white" style={{ background: c.rim }}><Check className="size-2.5" strokeWidth={3.5} /></span>;
}
function Lines({ n = 2, c, w = ["100%", "70%", "85%"] }: { n?: number; c: C; w?: string[] }) {
  return <span className="block space-y-1.5">{Array.from({ length: n }, (_, k) => <i key={k} className="block h-1.5 rounded-full" style={{ width: w[k % w.length], background: k ? `${c.from}55` : `${c.from}99` }} />)}</span>;
}
function Orb({ c, children }: { c: C; children: ReactNode }) {
  return <span className="relative grid size-14 place-items-center rounded-full text-white shadow-[0_18px_36px_-14px_rgba(15,23,42,.45)]" style={{ background: `radial-gradient(circle at 35% 30%, ${c.from}, ${c.rim})` }}>{children}</span>;
}

const SCENES: Record<MemberId, (c: C) => ReactNode[]> = {
  maxxe: (c) => [
    <div key="a" className={cn(card, "w-[210px] p-0 overflow-hidden")}>
      <div className="flex gap-1 border-b border-black/[.05] px-3 py-2"><i className="size-1.5 rounded-full bg-black/15" /><i className="size-1.5 rounded-full bg-black/15" /><i className="size-1.5 rounded-full bg-black/15" /></div>
      <div className="space-y-2 p-3">
        <i className="hs-grow block h-10 rounded-lg" style={{ background: `linear-gradient(120deg, ${c.from}, ${c.rim})` }} />
        <div className="grid grid-cols-3 gap-1.5">{[0, 1, 2].map((k) => <i key={k} className="hs-grow block h-6 rounded-md" style={{ background: `${c.from}40`, animationDelay: `${300 + k * 160}ms` }} />)}</div>
        <i className="hs-grow block h-1.5 w-3/4 rounded-full bg-black/10" style={{ animationDelay: "800ms" }} />
      </div>
    </div>,
    <span key="b" className={pill}><Palette className="size-3.5" style={{ color: c.rim }} />Colours picked</span>,
    <div key="c" className={cn(card, "flex w-[92px] flex-col items-center gap-1.5 p-2.5")}><Smartphone className="size-4" style={{ color: c.rim }} /><i className="block h-8 w-full rounded-md" style={{ background: `${c.from}55` }} /><Lines c={c} /></div>,
    <span key="d" className={pill}><Tick c={c} />Website published</span>,
    <div key="e" className={cn(card, "relative w-[196px]")}><p>Make the button orange</p><MousePointer2 className="hs-tap absolute -bottom-3 -end-2 size-5 fill-white" style={{ color: c.rim }} /></div>,
    <span key="f" className={cn(pill, "font-medium text-[#55555f]")}>yourname.caspa.website</span>,
  ],
  pip: (c) => [
    <div key="a" className={cn(card, "w-[196px]")}>
      <p className="flex items-center gap-1.5 font-semibold"><Calendar className="size-3.5" style={{ color: c.rim }} />Saturday</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5">{["9:00", "9:45", "10:30", "11:15", "12:00", "14:15"].map((t, k) => (
        <span key={t} className={cn("rounded-md py-1 text-center text-[11px] font-semibold", k === 3 ? "hs-pick text-white" : "")} style={k === 3 ? { background: c.rim } : { background: `${c.from}26`, color: c.rim }}>{t}</span>
      ))}</div>
    </div>,
    <span key="b" className={pill}><Clock className="size-3.5" style={{ color: c.rim }} />Reminder sent</span>,
    <Orb key="c" c={c}><Bell className="hs-wiggle size-6" /><span className="hs-ring absolute inset-0 rounded-full" style={{ borderColor: c.from }} /></Orb>,
    <div key="d" className={cn(card, "w-[200px]")}><p className="font-semibold">New booking</p><p className="text-[#6b6b76]">Cut and blow-dry, 11:15</p></div>,
    <span key="e" className={pill}><Tick c={c} />Slot confirmed</span>,
    <div key="f" className={cn(card, "grid w-[120px] grid-cols-7 gap-1 p-2.5")}>{Array.from({ length: 21 }, (_, k) => <i key={k} className="block aspect-square rounded-[3px]" style={{ background: k % 5 === 2 ? c.rim : `${c.from}30` }} />)}</div>,
  ],
  millie: (c) => [
    <div key="a" className={cn(card, "w-[188px]")}><p className="flex gap-0.5">{[0, 1, 2, 3, 4].map((k) => <Star key={k} className="hs-twinkle size-4 fill-[#f5b301] text-[#f5b301]" style={{ animationDelay: `${k * 140}ms` }} />)}</p><p className="mt-1.5 font-semibold">New 5-star review</p></div>,
    <span key="b" className={pill}><MessageSquare className="size-3.5" style={{ color: c.rim }} />Kind reply drafted</span>,
    <span key="c" className="relative block size-16">{[0, 1, 2].map((k) => <Star key={k} className="hs-rise absolute size-5 fill-[#f5b301] text-[#f5b301]" style={{ left: `${k * 26}%`, bottom: 0, animationDelay: `${k * 700}ms` }} />)}</span>,
    <div key="d" className={cn(card, "w-[200px]")}><p className="font-semibold">Thanks for the lovely words!</p><Lines c={c} n={2} /></div>,
    <span key="e" className={pill}><Send className="size-3.5" style={{ color: c.rim }} />Review link sent</span>,
    <Orb key="f" c={c}><Heart className="hs-beat size-6 fill-white" /></Orb>,
  ],
  ace: (c) => [
    <div key="a" className={cn(card, "flex w-[210px] items-center gap-2 rounded-full py-2.5")}><Search className="size-4" style={{ color: c.rim }} /><span className="text-[#55555f]">plumber near me</span></div>,
    <div key="b" className={cn(card, "w-[190px]")}><p className="text-[11px] text-[#1a7f37]">yourname.caspa.website</p><p className="font-semibold" style={{ color: c.rim }}>Your business</p><Lines c={c} n={1} /></div>,
    <Orb key="c" c={c}><MapPin className="size-6" /><span className="hs-ring absolute inset-0 rounded-full" style={{ borderColor: c.from }} /></Orb>,
    <div key="d" className={cn(card, "flex h-[86px] w-[130px] items-end gap-1.5")}>{[30, 45, 40, 62, 80].map((h, k) => <i key={k} className="hs-bar block flex-1 origin-bottom rounded-t-md" style={{ height: `${h}%`, background: k === 4 ? c.rim : `${c.from}70`, animationDelay: `${k * 120}ms` }} />)}</div>,
    <span key="e" className={pill}><TrendingUp className="size-3.5" style={{ color: c.rim }} />Climbing on Google</span>,
    <span key="f" className={pill}><Tick c={c} />Page titles fixed</span>,
  ],
  scout: (c) => [
    <span key="a" className="relative block size-[132px] overflow-hidden rounded-full bg-white/80 shadow-[0_22px_44px_-22px_rgba(15,23,42,.35)] ring-1 ring-black/[.05]">
      {[1, 2, 3].map((k) => <i key={k} className="absolute rounded-full border" style={{ inset: `${k * 14}%`, borderColor: `${c.from}66` }} />)}
      <i className="hs-spin absolute inset-0 rounded-full" style={{ background: `conic-gradient(from 0deg, ${c.from}00 0deg, ${c.from}00 290deg, ${c.from}aa 360deg)` }} />
      {[[30, 34], [64, 28], [56, 66], [24, 62]].map(([x, y], k) => <i key={k} className="hs-blip absolute size-2 rounded-full" style={{ left: `${x}%`, top: `${y}%`, background: c.rim, animationDelay: `${k * 600}ms` }} />)}
    </span>,
    <div key="b" className={cn(card, "w-[200px]")}><p className="font-semibold">This week&apos;s plan</p>{["Post a winter offer", "Ask for reviews", "Update opening hours"].map((t, k) => <p key={t} className="mt-1 flex items-center gap-1.5 text-[#55555f]"><span className={cn("hs-check-in")} style={{ animationDelay: `${400 + k * 350}ms` }}><Tick c={c} /></span>{t}</p>)}</div>,
    <Orb key="c" c={c}><Target className="size-6" /></Orb>,
    <span key="d" className={pill}><Megaphone className="size-3.5" style={{ color: c.rim }} />New idea ready</span>,
    <span key="e" className={pill}><Users className="size-3.5" style={{ color: c.rim }} />Customers near you</span>,
    <div key="f" className={cn(card, "w-[170px]")}><p className="font-semibold">Compare with a rival</p><Lines c={c} n={2} /></div>,
  ],
  penny: (c) => [
    <div key="a" className={cn(card, "w-[210px]")}><p className="text-[11px] text-[#8b8b96]">Subject</p><p className="font-semibold">A spring treat for our regulars</p><Lines c={c} n={2} /></div>,
    <span key="b" className={pill}><Tick c={c} />Sent to your list</span>,
    <span key="c" className="relative block h-16 w-24"><Mail className="hs-fly absolute size-8" style={{ color: c.rim }} /></span>,
    <Orb key="d" c={c}><MailOpen className="size-6" /></Orb>,
    <span key="e" className={pill}><Clock className="size-3.5" style={{ color: c.rim }} />Sending Friday 9am</span>,
    <div key="f" className={cn(card, "w-[160px]")}><p className="font-semibold">New subscriber</p><p className="text-[#6b6b76]">joined from your website</p></div>,
  ],
  dot: (c) => [
    <Orb key="a" c={c}><PhoneIncoming className="hs-wiggle size-6" /><span className="hs-ring absolute inset-0 rounded-full" style={{ borderColor: c.rim }} /><span className="hs-ring absolute inset-0 rounded-full [animation-delay:.8s]" style={{ borderColor: c.rim }} /></Orb>,
    <div key="b" className={cn(card, "w-[210px] rounded-bl-md")}>Thanks for calling! We&apos;re on a job, we&apos;ll ring you back soon.</div>,
    <span key="c" className={pill}><Phone className="size-3.5" style={{ color: c.rim }} />Missed call, text sent</span>,
    <div key="d" className={cn(card, "flex w-[70px] justify-center gap-1 rounded-full py-3")}>{[0, 1, 2].map((k) => <i key={k} className="hs-dot size-1.5 rounded-full" style={{ background: c.rim, animationDelay: `${k * 160}ms` }} />)}</div>,
    <span key="e" className={pill}><MessageSquare className="size-3.5" style={{ color: c.rim }} />Answers any time</span>,
    <div key="f" className={cn(card, "w-[180px] rounded-br-md text-white")} style={{ background: c.rim }}>Can you come Tuesday?</div>,
  ],
  ziggy: (c) => [
    <div key="a" className={cn(card, "w-[170px] p-2")}>
      <i className="block aspect-[4/3] rounded-xl" style={{ background: `linear-gradient(135deg, ${c.from}, ${c.rim})` }} />
      <p className="mt-2 flex items-center gap-1 px-1 font-semibold"><Heart className="hs-beat size-3.5 fill-[#e11d48] text-[#e11d48]" />Fresh out the oven</p>
    </div>,
    <span key="b" className={pill}><Clock className="size-3.5" style={{ color: c.rim }} />Post planned, Fri 9am</span>,
    <span key="c" className="relative block h-20 w-16">{[0, 1, 2].map((k) => <Heart key={k} className="hs-rise absolute size-5 fill-[#e11d48] text-[#e11d48]" style={{ left: `${k * 30}%`, bottom: 0, animationDelay: `${k * 650}ms` }} />)}</span>,
    <Orb key="d" c={c}><Camera className="size-6" /></Orb>,
    <span key="e" className={pill}><Hash className="size-3.5" style={{ color: c.rim }} />freshbread</span>,
    <div key="f" className={cn(card, "w-[180px]")}><p className="font-semibold">A week of posts</p><div className="mt-1.5 flex gap-1">{[0, 1, 2, 3, 4].map((k) => <i key={k} className="hs-grow block h-7 flex-1 rounded-md" style={{ background: `${c.from}${k % 2 ? "55" : "99"}`, animationDelay: `${k * 140}ms` }} />)}</div></div>,
  ],
  quinn: (c) => [
    <div key="a" className={cn(card, "relative w-[200px]")}>
      <p className="flex items-center justify-between font-semibold">Quote<span className="text-[11px] font-normal text-[#8b8b96]">Valid 30 days</span></p>
      <Lines c={c} n={3} />
      <p className="mt-2 flex justify-between border-t border-black/[.06] pt-1.5 font-semibold"><span>Total</span><span>£1,850</span></p>
      <span className="hs-stamp absolute -end-3 -top-3 rotate-12 rounded-md px-2 py-0.5 text-[11px] font-bold text-white" style={{ background: c.rim }}>Accepted</span>
    </div>,
    <span key="b" className={pill}><Tick c={c} />Deposit requested, £370</span>,
    <Orb key="c" c={c}><FileText className="size-6" /></Orb>,
    <span key="d" className={pill}><Send className="size-3.5" style={{ color: c.rim }} />Sent by text</span>,
    <div key="e" className={cn(card, "w-[170px]")}><p className="font-semibold">New job booked</p><p className="text-[#6b6b76]">Flat roof, next Monday</p></div>,
    <span key="f" className={cn(pill, "font-bold")} style={{ color: c.rim }}>£</span>,
  ],
  poppy: (c) => [
    <div key="a" className={cn(card, "relative w-[200px] text-center")}>
      <p className="font-semibold">10% off your first order</p>
      <span className="mt-2 block rounded-lg bg-black/[.04] px-2.5 py-1.5 text-start text-[11px] text-[#8b8b96]">Your email</span>
      <span className="mt-1.5 block rounded-full py-1.5 text-[11px] font-semibold text-white" style={{ background: c.rim }}>Get my code</span>
    </div>,
    <span key="b" className={pill}><Bell className="size-3.5" style={{ color: c.rim }} />New lead</span>,
    <span key="c" className="relative block h-20 w-16">{[0, 1, 2].map((k) => <Heart key={k} className="hs-rise absolute size-5" style={{ left: `${k * 30}%`, bottom: 0, animationDelay: `${k * 650}ms`, color: c.rim, fill: c.rim }} />)}</span>,
    <Orb key="d" c={c}><MousePointer2 className="size-6" /></Orb>,
    <div key="e" className={cn(card, "w-[176px]")}><p className="font-semibold">Call me back</p><p className="text-[#6b6b76]">Shown halfway down the page</p></div>,
    <span key="f" className={pill}><Tick c={c} />Sent to Enquiries</span>,
  ],
  bruno: (c) => [
    <div key="a" className="relative h-[92px] w-[190px]">{[0, 1, 2].map((k) => (
      <div key={k} className={cn(card, "absolute flex w-[170px] items-center gap-2 py-2")} style={{ top: k * 14, left: k * 10, zIndex: 3 - k, opacity: 1 - k * 0.25 }}>
        <span className="grid size-6 place-items-center rounded-full text-white" style={{ background: c.rim }}><UserRound className="size-3.5" /></span><Lines c={c} n={2} w={["80%", "55%"]} />
      </div>
    ))}</div>,
    <span key="b" className={pill}><Tick c={c} />Follow-up sent</span>,
    <Orb key="c" c={c}><Users className="size-6" /></Orb>,
    <div key="d" className={cn(card, "flex w-[200px] gap-1.5 p-2")}>{["New", "Talking", "Won"].map((t, k) => (
      <div key={t} className="flex-1 rounded-lg bg-black/[.03] p-1.5"><p className="text-[10px] font-semibold text-[#8b8b96]">{t}</p>{k === 1 ? <i className="hs-slide mt-1 block h-4 rounded" style={{ background: c.rim }} /> : <i className="mt-1 block h-4 rounded" style={{ background: `${c.from}40` }} />}</div>
    ))}</div>,
    <span key="e" className={pill}><Bell className="size-3.5" style={{ color: c.rim }} />New enquiry</span>,
    <span key="f" className={pill}><Phone className="size-3.5" style={{ color: c.rim }} />Call back at 2pm</span>,
  ],
  caspa: (c) => [
    <div key="a" className={cn(card, "relative w-[190px] p-2")}>
      <span className="relative block aspect-[4/3] overflow-hidden rounded-xl" style={{ background: `linear-gradient(180deg, #dbeafe 0 58%, ${c.from} 58%)` }}><Home className="absolute bottom-[30%] left-1/2 size-12 -translate-x-1/2 fill-white" style={{ color: c.rim }} /></span>
      <p className="mt-2 px-1 font-semibold">3 bed semi, for sale</p>
      <span className="hs-stamp absolute end-3 top-3 rounded-md px-2 py-0.5 text-[11px] font-bold text-white" style={{ background: c.rim }}>New</span>
    </div>,
    <span key="b" className={pill}><Calendar className="size-3.5" style={{ color: c.rim }} />Viewing booked, Sat 10am</span>,
    <Orb key="c" c={c}><MapPin className="size-6" /><span className="hs-ring absolute inset-0 rounded-full" style={{ borderColor: c.from }} /></Orb>,
    <span key="d" className={pill}><Tick c={c} />Listing live</span>,
    <Orb key="e" c={c}><KeyRound className="hs-wiggle size-6" /></Orb>,
    <div key="f" className={cn(card, "w-[170px]")}><p className="font-semibold">Interested buyer</p><p className="text-[#6b6b76]">asked about parking</p></div>,
  ],
};

export function HeroScenes({ ids, at }: { ids: MemberId[]; at: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {ids.map((id, k) => {
        const c = memberById(id)!.colors;
        const on = k === at;
        return (
          <div key={id} className={cn("hs-scene absolute inset-0 transition-opacity duration-[900ms] ease-out", on ? "hs-on opacity-100" : "opacity-0")}>
            {/* Their colours, drifting softly */}
            <i className="hs-drift absolute -start-[12%] -top-[22%] size-[62vmax] max-w-[900px] max-h-[900px] rounded-full opacity-90 blur-[80px]" style={{ background: `radial-gradient(circle, ${c.from}99, transparent 66%)` }} />
            <i className="hs-drift-2 absolute -end-[14%] top-[18%] size-[54vmax] max-w-[820px] max-h-[820px] rounded-full opacity-80 blur-[80px]" style={{ background: `radial-gradient(circle, ${c.rim}55, transparent 66%)` }} />
            {SCENES[id](c).map((node, i) => (
              <div key={i} data-slot={i} className="hs-piece absolute hidden lg:block" style={{ ...SLOTS[i], "--d": `${120 + i * 90}ms` } as CSSProperties}>
                <div className="hs-bob" style={{ animationDelay: `${-i * 1.3}s`, animationDuration: `${6 + (i % 3)}s` }}>{node}</div>
              </div>
            ))}
          </div>
        );
      })}
      {/* Keeps the middle calm so the headline and the box always read clearly */}
      <i className="absolute inset-0" style={{ background: "radial-gradient(ellipse 30% 52% at 50% 46%, #f7f7f8ee 0%, #f7f7f899 50%, transparent 100%)" }} />
    </div>
  );
}
