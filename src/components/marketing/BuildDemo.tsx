import { ArrowUp, Check, Menu, Sparkles } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";

/*
 * Maxxe at work, as a short loop that plays across the homepage cards: someone tells Maxxe
 * about their business, Maxxe builds the website, then changes it on request. It's drawn in
 * the app's own style; the website and its black-and-gold version are real screenshots of a
 * site Maxxe made and the change the editor made to it. All motion is CSS on one shared
 * clock (see .demo-* in globals.css), so the cards stay in step; with reduced motion each
 * screen shows its finished state.
 */

/** A phone whose screen scales with its width (sizes inside are in cqw). */
export function DemoPhone({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative block w-full rounded-[2.1rem] bg-[#0b0d14] p-[6px] shadow-[0_40px_60px_-20px_rgba(10,12,40,.7),0_0_0_1px_rgba(255,255,255,.18)_inset]">
      <span className="absolute left-1/2 top-[11px] z-30 h-[14px] w-[34%] -translate-x-1/2 rounded-full bg-black" />
      <span className="relative block aspect-[390/844] w-full overflow-hidden rounded-[1.75rem] bg-white text-[#0b0d12] [container-type:inline-size]">{children}</span>
    </span>
  );
}

function AppBar({ title = "Maxxe" }: { title?: string }) {
  return (
    <span className="flex h-[15cqw] items-end justify-between border-b border-[#e9eaef] px-[5cqw] pb-[3cqw] text-[4.2cqw] font-semibold">
      <Menu className="size-[5cqw]" strokeWidth={2} />{title}<span className="size-[6.5cqw] rounded-full bg-[#2563eb]" />
    </span>
  );
}

/** Screen 1: the chat. */
export function ChatScreen() {
  return (
    <span className="flex h-full flex-col">
      <AppBar />
      <span className="flex h-[92cqw] flex-col gap-[3cqw] px-[4.5cqw] pt-[5cqw] text-[3.9cqw] leading-snug">
        <span className="mx-auto block w-[22cqw]"><EmployeeAvatar id="maxxe" className="w-full" /></span>
        <span className="max-w-[80%] self-start rounded-[4.5cqw] rounded-bl-[1.5cqw] bg-[#f1f2f6] px-[4cqw] py-[2.6cqw]">Hi, I&apos;m Maxxe! What does your business do?</span>
        <span className="demo-in-a max-w-[80%] self-end rounded-[4.5cqw] rounded-br-[1.5cqw] bg-[#2563eb] px-[4cqw] py-[2.6cqw] text-white">A strategy consultancy in Leeds</span>
        <span className="grid self-start [grid-template-areas:'s']">
          <span className="demo-dots flex items-center gap-[1.3cqw] rounded-[4.5cqw] rounded-bl-[1.5cqw] bg-[#f1f2f6] px-[4cqw] py-[3.4cqw] [grid-area:s]">
            {[0, 1, 2].map((i) => <span key={i} className="demo-dot size-[1.8cqw] rounded-full bg-[#9aa0ae]" style={{ animationDelay: `${i * 0.15}s` }} />)}
          </span>
          <span className="demo-in-b max-w-[85%] rounded-[4.5cqw] rounded-bl-[1.5cqw] bg-[#f1f2f6] px-[4cqw] py-[2.6cqw] [grid-area:s]">
            Love it! I&apos;m building your website now.
            <span className="mt-[2cqw] flex items-center gap-[1.5cqw] text-[3.3cqw] font-semibold text-[#2563eb]"><Sparkles className="size-[3.6cqw]" />Writing your pages…</span>
          </span>
        </span>
      </span>
      <Composer typed="A strategy consultancy in Leeds" placeholder="Message Maxxe" k="a" />
    </span>
  );
}

function Composer({ typed, placeholder, k }: { typed: string; placeholder: string; k: "a" | "b" }) {
  return (
    <span className="m-[3.5cqw] flex h-[13cqw] items-center gap-[2cqw] rounded-[6.5cqw] border border-[#dadce4] bg-white ps-[4.5cqw] pe-[1.6cqw] text-[3.8cqw] shadow-[0_2cqw_6cqw_-3cqw_rgba(15,23,42,.25)]">
      <span className="relative min-w-0 flex-1 truncate">
        <span className={`demo-ph-${k} text-[#9aa0ae]`}>{placeholder}</span>
        <span className={`demo-type-${k} absolute inset-y-0 left-0 whitespace-nowrap`}>{typed}<span className="demo-caret ms-px inline-block h-[4cqw] w-[.5cqw] translate-y-[.6cqw] bg-[#2563eb]" /></span>
      </span>
      <span className={`demo-send-${k} grid size-[10cqw] shrink-0 place-items-center rounded-full bg-[#2563eb] text-white`}><ArrowUp className="size-[4.5cqw]" strokeWidth={2.4} /></span>
    </span>
  );
}

/** Screen 2: the website appearing, drawn top to bottom, then scrolled. */
export function BuildScreen() {
  return (
    <span className="relative block h-full bg-white">
      {/* While Maxxe thinks: a shimmering outline of the page */}
      <span className="demo-skel absolute inset-0 flex flex-col gap-[4cqw] p-[5cqw] pt-[20cqw]">
        {["w-[40%] h-[5cqw]", "w-[90%] h-[9cqw]", "w-[75%] h-[9cqw]", "w-full h-[4cqw]", "w-[85%] h-[4cqw]", "w-[45%] h-[11cqw] rounded-[2cqw]", "w-full h-[45cqw] rounded-[4cqw]"].map((c, i) => (
          <span key={i} className={`demo-shimmer block rounded-[1.5cqw] bg-[#eef0f4] ${c}`} />
        ))}
      </span>
      <span className="demo-reveal absolute inset-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- a real website Maxxe made */}
        <img src="/home/build-site.webp" alt="" width={390} height={1150} loading="lazy" decoding="async" className="demo-scroll block w-full" />
      </span>
      <span className="demo-scan pointer-events-none absolute inset-x-0 h-[16cqw] -translate-y-full bg-[linear-gradient(to_bottom,transparent,rgba(37,99,235,.18))]">
        <span className="absolute inset-x-0 bottom-0 h-[.8cqw] bg-[#3b82f6] shadow-[0_0_4cqw_1cqw_rgba(59,130,246,.8)]" />
      </span>
    </span>
  );
}

/** A tick that pops up beside the phone as Maxxe finishes each part. */
export function BuildChip({ label, k }: { label: string; k: 1 | 2 | 3 | 4 }) {
  return (
    <span className={`demo-chip-${k} flex w-max items-center gap-1.5 rounded-full bg-white/95 py-1 pe-3 ps-1 text-[12px] lg:gap-2 lg:py-1.5 lg:pe-3.5 lg:ps-1.5 lg:text-[13px] font-semibold text-[#0f172a] shadow-[0_14px_30px_-12px_rgba(2,6,23,.6)] ring-1 ring-white/60 backdrop-blur`}>
      <span className="grid size-5 place-items-center rounded-full bg-[#10b981] text-white"><Check className="size-3" strokeWidth={3} /></span>{label}
    </span>
  );
}

/** Screen 3: asking for a change, and the website switching to it. */
export function ChangeScreen() {
  return (
    <span className="relative flex h-full flex-col bg-white">
      <span className="relative h-[112cqw] shrink-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- the real website */}
        <img src="/home/build-site.webp" alt="" width={390} height={1150} loading="lazy" decoding="async" className="absolute inset-x-0 top-0 block w-full" />
        <span className="demo-gold absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- the same website after asking for black and gold */}
          <img src="/home/build-gold.webp" alt="" width={390} height={1150} loading="lazy" decoding="async" className="absolute inset-x-0 top-0 block w-full" />
        </span>
        <span className="demo-shine pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-18deg] bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent)]" />
        <span className="demo-in-c absolute inset-x-[4cqw] bottom-[3cqw] flex items-center gap-[2.5cqw] rounded-[4cqw] bg-[#0b0d12] px-[3.5cqw] py-[2.8cqw] text-[3.5cqw] font-medium text-white shadow-[0_3cqw_8cqw_-2cqw_rgba(0,0,0,.5)]">
          <Sparkles className="size-[4.4cqw] shrink-0 text-[#93c5fd]" /><span className="flex-1">Here&apos;s the new look</span><span className="rounded-[2.4cqw] bg-white px-[3cqw] py-[1.4cqw] font-semibold text-[#0b0d12]">Keep</span>
        </span>
      </span>
      <span className="border-t border-[#e9eaef] bg-white">
        <Composer typed="Change the colours to black and gold" placeholder="Describe a change…" k="b" />
      </span>
    </span>
  );
}
