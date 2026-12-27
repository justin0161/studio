import { ArrowLeft, ArrowUp, Check, ExternalLink, Globe, Menu, Pencil, Rocket, Share2, Sparkles } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { SITES_LABEL } from "@/lib/domains";

/*
 * Maxxe at work, as a short loop that plays across the homepage cards: someone asks Maxxe for a
 * website, Maxxe asks its name and builds it in the chat, the site draws in, gets a new look on
 * request, and goes online. It's drawn in the app's own style, and everything Maxxe is shown
 * making is real: "Manchester Hair" is the site Maxxe built from that exact request (a Home page
 * and a Contact page with a form), and the black-and-gold version is the change the editor made
 * when asked. All motion is CSS on one shared clock (.demo-* in globals.css), so the cards stay
 * in step; with reduced motion each screen shows its finished state.
 */

export const DEMO_ASK = "Make me a website for a hairdresser in Manchester with a contact form";
const NAME = "Manchester Hair";
const ADDRESS = `manchester-hair.${SITES_LABEL}`;

/** A phone whose screen scales with its width (sizes inside are in cqw). */
export function DemoPhone({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative block w-full rounded-[2.1rem] bg-[#0b0d14] p-[6px] shadow-[0_40px_60px_-20px_rgba(10,12,40,.7),0_0_0_1px_rgba(255,255,255,.18)_inset]">
      <span className="absolute left-1/2 top-[11px] z-30 h-[14px] w-[34%] -translate-x-1/2 rounded-full bg-black" />
      <span className="relative block aspect-[390/844] w-full overflow-hidden rounded-[1.75rem] bg-white text-[#0b0d12] [container-type:inline-size]">{children}</span>
    </span>
  );
}

function AppBar() {
  return (
    <span className="flex h-[15cqw] shrink-0 items-end justify-between border-b border-[#e9eaef] bg-white px-[5cqw] pb-[3cqw] text-[4.2cqw] font-semibold">
      <Menu className="size-[5cqw]" strokeWidth={2} />Maxxe<span className="size-[6.5cqw] rounded-full bg-[#6c47ff]" />
    </span>
  );
}

/** A chat message that opens up (pushing the ones above it up) at its moment on the clock. */
function Msg({ k, children, me }: { k: string; children: React.ReactNode; me?: boolean }) {
  return (
    <span className={`demo-k demo-k-${k} grid ${me ? "justify-items-end" : "justify-items-start"}`}>
      <span className="min-h-0 overflow-hidden">
        <span className={`block pt-[2.6cqw] ${me ? "ps-[14cqw]" : "pe-[10cqw]"}`}>{children}</span>
      </span>
    </span>
  );
}

const bubble = "inline-block rounded-[4.5cqw] px-[4cqw] py-[2.6cqw]";
const maxxe = `${bubble} rounded-bl-[1.5cqw] bg-[#f1f2f6]`;
const mine = `${bubble} rounded-br-[1.5cqw] bg-[#6c47ff] text-white`;

/** Screen 1: the chat. Maxxe asks the website's name, then builds it right there. */
export function ChatScreen() {
  const steps = ["Home page", "Contact page with a form", "Photos, colours and fonts"];
  return (
    <span className="flex h-full flex-col">
      <AppBar />
      {/* Maxxe stays pinned at the top, as in the app */}
      <span className="flex shrink-0 items-center justify-center gap-[2.5cqw] py-[2.5cqw] shadow-[0_3cqw_5cqw_-4cqw_rgba(15,23,42,.25)]">
        <span className="block w-[11cqw]"><EmployeeAvatar id="maxxe" still className="w-full" /></span>
        <span className="text-start leading-tight">
          <span className="block text-[3.8cqw] font-semibold">Maxxe</span>
          <span className="flex items-center gap-[1.2cqw] text-[3cqw] text-[#6b7080]"><span className="size-[1.6cqw] rounded-full bg-[#10b981]" />Online · here to help</span>
        </span>
      </span>
      <span className="flex h-[78cqw] shrink-0 flex-col justify-end overflow-hidden px-[4cqw] pb-[1cqw] text-[3.7cqw] leading-snug">
        <Msg k="hi"><span className={maxxe}>Hi, I&apos;m Maxxe! What website would you like?</span></Msg>
        <Msg k="ask" me><span className={mine}>{DEMO_ASK}</span></Msg>
        <Msg k="dots1"><Dots /></Msg>
        <Msg k="name"><span className={maxxe}>Love it! What&apos;s your salon called?</span></Msg>
        <Msg k="reply" me><span className={mine}>{NAME}</span></Msg>
        <Msg k="dots2"><Dots /></Msg>
        <Msg k="build">
          <span className={`${maxxe} block`}>
            <span className="flex items-center gap-[1.5cqw] font-semibold text-[#6c47ff]"><Sparkles className="size-[3.8cqw]" />Building {NAME}…</span>
            {steps.map((s, i) => (
              <span key={s} className={`demo-tick demo-tick-${i + 1} mt-[1.6cqw] flex items-center gap-[1.8cqw] text-[3.4cqw]`}>
                <span className="grid size-[4cqw] place-items-center rounded-full bg-[#10b981] text-white"><Check className="size-[2.6cqw]" strokeWidth={3.5} /></span>{s}
              </span>
            ))}
          </span>
        </Msg>
        <Msg k="done">
          <span className="block w-[78cqw] overflow-hidden rounded-[4cqw] bg-white shadow-[0_2cqw_6cqw_-2cqw_rgba(15,23,42,.3)] ring-1 ring-[#e9eaef]">
            <span className="flex items-center gap-[1.5cqw] border-b border-[#e9eaef] px-[2.5cqw] py-[1.6cqw] text-[2.6cqw] text-[#6b7080]"><span className="size-[1.4cqw] rounded-full bg-[#dadce4]" />{ADDRESS}</span>
            {/* eslint-disable-next-line @next/next/no-img-element -- the website Maxxe built */}
            <img src="/home/build-site.webp" alt="" width={390} height={1150} loading="lazy" decoding="async" className="block h-[34cqw] w-full object-cover object-top" />
          </span>
          <span className="mt-[2cqw] flex gap-[1.8cqw] text-[3.2cqw] font-semibold">
            <span className="inline-flex items-center gap-[1.2cqw] rounded-full bg-[#6c47ff] px-[3cqw] py-[1.6cqw] text-white"><Rocket className="size-[3.4cqw]" />Publish</span>
            <span className="inline-flex items-center gap-[1.2cqw] rounded-full bg-[#f1f2f6] px-[3cqw] py-[1.6cqw]"><Pencil className="size-[3.2cqw]" />Edit it myself</span>
          </span>
        </Msg>
      </span>
      <span className="relative m-[3.5cqw] mt-[1cqw] flex h-[13cqw] shrink-0 items-center gap-[2cqw] rounded-[6.5cqw] border border-[#dadce4] bg-white ps-[4.5cqw] pe-[1.6cqw] text-[3.8cqw] shadow-[0_2cqw_6cqw_-3cqw_rgba(15,23,42,.25)]">
        <span className="min-w-0 flex-1 truncate text-[#9aa0ae]"><span className="demo-ph-a">Message Maxxe</span></span>
        <Typed k="a1" text={DEMO_ASK} />
        <Typed k="a2" text={NAME} />
        <span className="demo-send-a relative z-10 grid size-[10cqw] shrink-0 place-items-center rounded-full bg-[#6c47ff] text-white"><ArrowUp className="size-[4.5cqw]" strokeWidth={2.4} /></span>
      </span>
    </span>
  );
}

function Dots() {
  return (
    <span className="inline-flex items-center gap-[1.3cqw] rounded-[4.5cqw] rounded-bl-[1.5cqw] bg-[#f1f2f6] px-[4cqw] py-[3.4cqw]">
      {[0, 1, 2].map((i) => <span key={i} className="demo-dot size-[1.8cqw] rounded-full bg-[#9aa0ae]" style={{ animationDelay: `${i * 0.15}s` }} />)}
    </span>
  );
}

/** Words being typed, letter by letter, in a text box that grows upward as it fills, like the app's own. */
function Typed({ k, text }: { k: "a1" | "a2" | "b"; text: string }) {
  const chars = [...text];
  return (
    <span className={`demo-typing demo-typing-${k} absolute bottom-[-1px] left-[-1px] right-[11.5cqw] rounded-[6.5cqw] border border-[#6c47ff]/50 bg-white px-[4.5cqw] py-[3.6cqw] text-[3.8cqw] leading-snug text-[#0b0d12] shadow-[0_2cqw_6cqw_-3cqw_rgba(108,71,255,.35)]`}>
      {chars.map((ch, i) => <span key={i} className={`demo-ch-${k}`} style={{ ["--i" as string]: i, ["--n" as string]: chars.length }}>{ch}</span>)}
    </span>
  );
}

/** Screen 2: the website appearing, drawn top to bottom, then scrolled. */
export function BuildScreen() {
  return (
    <span className="relative block h-full bg-white">
      <span className="demo-skel absolute inset-0 flex flex-col gap-[4cqw] p-[5cqw] pt-[20cqw]">
        {["w-[40%] h-[5cqw]", "w-[90%] h-[9cqw]", "w-[75%] h-[9cqw]", "w-full h-[4cqw]", "w-[85%] h-[4cqw]", "w-[45%] h-[11cqw] rounded-[2cqw]", "w-full h-[45cqw] rounded-[4cqw]"].map((c, i) => (
          <span key={i} className={`demo-shimmer block rounded-[1.5cqw] bg-[#eef0f4] ${c}`} />
        ))}
      </span>
      <span className="demo-reveal absolute inset-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- the website Maxxe built */}
        <img src="/home/build-site.webp" alt="" width={390} height={1150} loading="lazy" decoding="async" className="demo-scroll block w-full" />
      </span>
      <span className="demo-scan pointer-events-none absolute inset-x-0 h-[16cqw] -translate-y-full bg-[linear-gradient(to_bottom,transparent,rgba(108,71,255,.18))]">
        <span className="absolute inset-x-0 bottom-0 h-[.8cqw] bg-[#8f75ff] shadow-[0_0_4cqw_1cqw_rgba(143,117,255,.8)]" />
      </span>
    </span>
  );
}

/** A tick that pops up beside the phone as Maxxe finishes each part. */
export function BuildChip({ label, k }: { label: string; k: 1 | 2 | 3 | 4 }) {
  return (
    <span className={`demo-chip-${k} flex w-max items-center gap-1.5 rounded-full bg-white/95 py-1 pe-3 ps-1 text-[12px] font-semibold text-[#0f172a] shadow-[0_14px_30px_-12px_rgba(2,6,23,.6)] ring-1 ring-white/60 backdrop-blur lg:gap-2 lg:py-1.5 lg:pe-3.5 lg:ps-1.5 lg:text-[13px]`}>
      <span className="grid size-5 place-items-center rounded-full bg-[#10b981] text-white"><Check className="size-3" strokeWidth={3} /></span>{label}
    </span>
  );
}

/** Screen 3: asking for a change, and the website switching to it. */
export function ChangeScreen() {
  return (
    <span className="relative flex h-full flex-col bg-white">
      <span className="relative h-[112cqw] shrink-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- the website Maxxe built */}
        <img src="/home/build-site.webp" alt="" width={390} height={1150} loading="lazy" decoding="async" className="absolute inset-x-0 top-0 block w-full" />
        <span className="demo-gold absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- the same website after asking for black and gold */}
          <img src="/home/build-gold.webp" alt="" width={390} height={1150} loading="lazy" decoding="async" className="absolute inset-x-0 top-0 block w-full" />
        </span>
        <span className="demo-shine pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-18deg] bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent)]" />
        <span className="demo-in-c absolute inset-x-[4cqw] bottom-[3cqw] flex items-center gap-[2.5cqw] rounded-[4cqw] bg-[#0b0d12] px-[3.5cqw] py-[2.8cqw] text-[3.5cqw] font-medium text-white shadow-[0_3cqw_8cqw_-2cqw_rgba(0,0,0,.5)]">
          <Sparkles className="size-[4.4cqw] shrink-0 text-[#c4b8ff]" /><span className="flex-1">Here&apos;s the new look</span><span className="rounded-[2.4cqw] bg-white px-[3cqw] py-[1.4cqw] font-semibold text-[#0b0d12]">Keep</span>
        </span>
      </span>
      <span className="border-t border-[#e9eaef] bg-white">
        <span className="relative m-[3.5cqw] flex h-[13cqw] items-center gap-[2cqw] rounded-[6.5cqw] border border-[#dadce4] bg-white ps-[4.5cqw] pe-[1.6cqw] text-[3.8cqw] shadow-[0_2cqw_6cqw_-3cqw_rgba(15,23,42,.25)]">
          <span className="min-w-0 flex-1 truncate text-[#9aa0ae]"><span className="demo-ph-b">Describe a change…</span></span>
          <Typed k="b" text="Change the colours to black and gold" />
          <span className="demo-send-b relative z-10 grid size-[10cqw] shrink-0 place-items-center rounded-full bg-[#6c47ff] text-white"><ArrowUp className="size-[4.5cqw]" strokeWidth={2.4} /></span>
        </span>
      </span>
    </span>
  );
}

/** Screen 4: one tap on Publish, and the website is online. */
export function PublishScreen() {
  return (
    <span className="relative flex h-full flex-col bg-[#f3f4f7]">
      <span className="flex h-[17cqw] shrink-0 items-end gap-[2.5cqw] border-b border-[#e9eaef] bg-white px-[4cqw] pb-[2.6cqw]">
        <ArrowLeft className="mb-[1.4cqw] size-[4.6cqw]" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[3.8cqw] font-semibold leading-tight">{NAME}</span>
          <span className="relative mt-[.8cqw] block h-[4.4cqw] text-[2.8cqw] font-medium">
            <span className="demo-off absolute left-0 inline-flex items-center gap-[1cqw] rounded-full bg-[#f3f4f7] px-[1.8cqw] text-[#6b7080]"><span className="size-[1.4cqw] rounded-full bg-[#9aa0ae]" />Offline</span>
            <span className="demo-on absolute left-0 inline-flex items-center gap-[1cqw] rounded-full bg-[#ecfdf5] px-[1.8cqw] text-[#059669]"><span className="size-[1.4cqw] rounded-full bg-[#10b981]" />Online</span>
          </span>
        </span>
        <span className="demo-publish inline-flex items-center gap-[1.4cqw] rounded-[2.6cqw] bg-[#0b0d12] px-[3cqw] py-[2cqw] text-[3.3cqw] font-semibold text-white"><Rocket className="size-[3.6cqw]" />Publish</span>
      </span>
      <span className="relative min-h-0 flex-1 overflow-hidden p-[3cqw]">
        <span className="block overflow-hidden rounded-[4cqw] shadow-[0_2cqw_6cqw_-3cqw_rgba(15,23,42,.35)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- the website, in its black-and-gold look */}
          <img src="/home/build-gold.webp" alt="" width={390} height={1150} loading="lazy" decoding="async" className="block w-full" />
        </span>
        {/* The "you're online" sheet */}
        <span className="demo-sheet absolute inset-x-[3cqw] top-[14cqw] rounded-[5cqw] bg-white p-[4.5cqw] text-center shadow-[0_6cqw_14cqw_-4cqw_rgba(2,6,23,.55)]">
          <span className="mx-auto grid size-[13cqw] place-items-center rounded-full bg-[#ecfdf5] text-[#059669]"><Globe className="size-[6.5cqw]" /></span>
          <span className="mt-[2.5cqw] block text-[4.6cqw] font-bold leading-tight tracking-[-0.02em]">{NAME} is online!</span>
          <span className="mt-[2cqw] flex items-center justify-center gap-[1.4cqw] rounded-full bg-[#f3f4f7] px-[3cqw] py-[1.8cqw] text-[3cqw] font-medium text-[#3f4350]"><span className="size-[1.6cqw] rounded-full bg-[#10b981]" />{ADDRESS}</span>
          <span className="mt-[3cqw] grid grid-cols-2 gap-[2cqw] text-[3.3cqw] font-semibold">
            <span className="inline-flex items-center justify-center gap-[1.2cqw] rounded-[2.6cqw] bg-[#0b0d12] py-[2.2cqw] text-white"><ExternalLink className="size-[3.4cqw]" />Visit</span>
            <span className="inline-flex items-center justify-center gap-[1.2cqw] rounded-[2.6cqw] bg-[#f3f4f7] py-[2.2cqw]"><Share2 className="size-[3.4cqw]" />Share</span>
          </span>
        </span>
        {/* A little burst of confetti */}
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} className="demo-confetti absolute top-[22cqw] size-[1.8cqw] rounded-[.4cqw]"
            style={{ left: `${8 + ((i * 37) % 84)}%`, background: ["#6c47ff", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4", "#c9a24d"][i % 7], ["--dx" as string]: `${((i * 53) % 40) - 20}cqw`, ["--dy" as string]: `${-18 - ((i * 29) % 22)}cqw`, ["--r" as string]: `${(i * 67) % 360}deg` }} />
        ))}
      </span>
    </span>
  );
}
