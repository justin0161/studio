"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Globe, Lock, Mic, MoreHorizontal, Plus, Star } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import type { Demo, DemoCard, DemoLine } from "@/lib/marketing/demos";
import { showFor } from "@/lib/marketing/team-show";

const STEP = 1100; // ms between one message and the next
const HOLD = 5000; // ms the finished chat stays before it plays again

/**
 * Leave `pops` on unless phones sit side by side: the icons spill past the phone.
 *
 * An example chat with one AI teammate, drawn like the app: their face and what they're doing at
 * the top, the conversation, then what they made. It plays when it scrolls into view, then loops,
 * like a short screen recording. Still for visitors who prefer less motion.
 */
export function ChatDemo({ demo, pops = true }: { demo: Demo; pops?: boolean }) {
  const s = showFor(demo.id);
  const Icon = s.icon;
  const items: ({ line: DemoLine } | { card: DemoCard })[] = [
    ...demo.chat.map((line) => ({ line })),
    { card: demo.card },
    ...(demo.after ?? []).map((line) => ({ line })),
  ];
  const total = items.length;
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  const [round, setRound] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(() => setShown(total), 0);
      return () => clearTimeout(t);
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let n = 0;
    const tick = () => {
      n = n >= total ? 0 : n + 1;
      if (n === 0) setRound((r) => r + 1);
      setShown(n);
      timer = setTimeout(tick, n >= total ? HOLD : n === 0 ? 500 : STEP);
    };
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(timer);
      if (e.isIntersecting) timer = setTimeout(tick, 400);
    }, { threshold: 0.35 });
    io.observe(el);
    return () => { io.disconnect(); clearTimeout(timer); };
  }, [total]);

  const done = shown >= total;
  const typing = !done && shown > 0 && !("line" in items[shown] && items[shown].line.me);

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[400px]">
      {/* little icons that pop out once the work is done, like confetti */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 -end-6 z-20 w-16 sm:-end-14">
        {pops && done && [0, 1, 2, 3, 4].map((k) => (
          <span key={`${round}-${k}`} className="cd-pop absolute grid place-items-center rounded-full bg-white text-[#6c47ff] shadow-[0_8px_20px_-8px_rgba(15,23,42,.35)]"
            style={{ top: `${18 + k * 15}%`, insetInlineStart: `${(k % 2) * 26}px`, width: 26 + (k % 3) * 8, height: 26 + (k % 3) * 8, animationDelay: `${k * 90}ms` }}>
            <Icon className="size-[55%]" strokeWidth={2.4} />
          </span>
        ))}
      </div>

      <div className="relative rounded-[34px] bg-white p-3 shadow-[0_30px_70px_-35px_rgba(15,23,42,.4)] ring-1 ring-black/[.06]">
        <div className="flex flex-col overflow-hidden rounded-[26px] bg-[#fbfbfc]">
          {/* who's talking */}
          <div className="flex flex-col items-center pt-5">
            <span className="grid size-16 place-items-center overflow-hidden rounded-full bg-white shadow-[0_8px_22px_-10px_rgba(15,23,42,.4)] ring-1 ring-black/[.05]">
              <EmployeeAvatar id={demo.id} mood={done ? "happy" : undefined} className="size-[58px] translate-y-1" />
            </span>
            <span className="-mt-2 rounded-2xl bg-white px-4 py-1.5 text-center shadow-[0_6px_18px_-10px_rgba(15,23,42,.35)] ring-1 ring-black/[.05]">
              <span className="block text-[14.5px] font-semibold text-[#0b0b0f]">{s.name}</span>
              <span className="flex items-center justify-center gap-1 text-[12px] text-[#6b6b76]">
                {done ? <Check className="size-3 text-[#16a34a]" strokeWidth={3} /> : <Icon className="size-3 text-[#6c47ff]" />}
                {done ? "Done" : `${demo.status}…`}
              </span>
            </span>
          </div>

          {/* the conversation: every message keeps its place, so the phone never jumps */}
          <div className="flex flex-col gap-2 px-4 pb-3 pt-4">
            {items.map((it, k) => {
              const on = k < shown;
              const me = "line" in it && it.line.me;
              return (
                <div key={k} className={`relative flex ${me ? "justify-end" : "justify-start"}`}>
                  <div key={on ? `on-${round}` : "off"} className={`${on ? "cd-in" : "invisible"} ${"card" in it ? "w-full" : "max-w-[86%]"}`} aria-hidden={!on}>
                    {"line" in it
                      ? <p className={`rounded-[18px] px-3.5 py-2 text-[13.5px] leading-snug ${me ? "rounded-br-md bg-[#e7e0ff] text-[#3b1fa8]" : "rounded-bl-md bg-[#eef0f3] text-[#1f2937]"}`}>{it.line.t}</p>
                      : <Card card={it.card} />}
                  </div>
                  {typing && k === shown && (
                    <span className="cd-in absolute start-0 top-0 flex gap-1 rounded-[18px] rounded-bl-md bg-[#eef0f3] px-3.5 py-3" aria-hidden>
                      {[0, 1, 2].map((d) => <i key={d} className="cd-dot size-1.5 rounded-full bg-[#9ca3af]" style={{ animationDelay: `${d * 150}ms` }} />)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* the message box, as in the app */}
          <div aria-hidden className="mx-3 mb-3 flex items-center gap-2 rounded-full bg-white px-3.5 py-2.5 text-[13.5px] text-[#9ca3af] ring-1 ring-black/[.06]">
            <Plus className="size-4" /><span className="flex-1">Message {s.name}</span><Mic className="size-4" />
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-[12.5px] text-[#8b8b96]">Example for {demo.business}</p>
    </div>
  );
}

/** What the teammate made, drawn the way it looks in the app. */
function Card({ card }: { card: DemoCard }) {
  const box = "rounded-2xl bg-white p-3 text-[12.5px] text-[#1f2937] shadow-[0_10px_30px_-18px_rgba(15,23,42,.45)] ring-1 ring-black/[.06]";
  switch (card.kind) {
    case "site":
      return (
        <div className={`${box} overflow-hidden !p-0`}>
          <div className="flex items-center gap-1.5 border-b border-black/[.06] bg-[#f7f7f8] px-3 py-1.5 text-[10.5px] text-[#6b6b76]"><Lock className="size-2.5" />{card.address}</div>
          <div className="px-4 py-5 text-white" style={{ background: card.tone }}>
            <div className="flex items-center justify-between text-[10px] text-white/80"><span className="text-[12px] font-bold text-white">{card.name}</span><span>Services · About · Contact</span></div>
            <p className="mt-4 text-[19px] font-bold leading-tight tracking-[-0.02em]">{card.headline}</p>
            <p className="mt-1.5 text-[10.5px] text-white/75">Gas Safe registered · Manchester and Salford</p>
            <span className="cd-glow mt-3 inline-block rounded-full bg-[#f97316] px-3 py-1.5 text-[11px] font-semibold">{card.button}</span>
          </div>
        </div>
      );
    case "slots":
      return (
        <div className={box}>
          <p className="font-semibold">{card.title}</p>
          <p className="text-[11.5px] text-[#6b6b76]">{card.day}</p>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {card.times.map((t, i) => (
              <span key={t} className={`rounded-lg py-1.5 text-center text-[11.5px] font-medium ${i === card.picked ? "cd-pick bg-[#6c47ff] text-white" : card.taken.includes(i) ? "bg-[#f3f4f6] text-[#c0c4cc] line-through" : "bg-[#f5f2ff] text-[#5a35e8]"}`}>{t}</span>
            ))}
          </div>
        </div>
      );
    case "review":
      return (
        <div className={box}>
          <div className="flex items-center justify-between"><span className="font-semibold">{card.name}</span>
            <span className="flex gap-0.5">{Array.from({ length: 5 }, (_, i) => <Star key={i} className="cd-star size-3.5 fill-[#f59e0b] text-[#f59e0b]" style={{ animationDelay: `${i * 80}ms` }} />)}</span></div>
          <p className="mt-1 text-[#4b5563]">{card.text}</p>
          <div className="mt-2 rounded-xl bg-[#f0fdf4] p-2.5 text-[#14532d]"><span className="block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#16a34a]">Your reply</span>{card.reply}</div>
        </div>
      );
    case "search":
      return (
        <div className={box}>
          <div className="flex items-center gap-2 rounded-full bg-[#f3f4f6] px-3 py-1.5 text-[11.5px] text-[#4b5563]"><Globe className="size-3" />{card.query}</div>
          <div className="cd-rise mt-2.5 rounded-xl p-1">
            <p className="text-[10.5px] text-[#4b5563]">{card.url}</p>
            <p className="text-[13.5px] font-medium leading-snug text-[#1a0dab]">{card.title}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6b6b76]"><Star className="size-3 fill-[#f59e0b] text-[#f59e0b]" />{card.rating} · Open today until 5:30pm</p>
            <p className="mt-0.5 text-[11.5px] text-[#4b5563]">{card.snippet}</p>
          </div>
        </div>
      );
    case "tips":
      return (
        <div className={box}>
          <p className="font-semibold">{card.title}</p>
          <ol className="mt-1.5 space-y-1.5">
            {card.rows.map((r, i) => (
              <li key={r} className="cd-in flex gap-2" style={{ animationDelay: `${i * 160}ms` }}>
                <span className="grid size-[18px] shrink-0 place-items-center rounded-full bg-[#6c47ff] text-[10px] font-bold text-white">{i + 1}</span>{r}
              </li>
            ))}
          </ol>
        </div>
      );
    case "email":
      return (
        <div className={box}>
          <div className="flex items-center gap-2"><span className="grid size-7 place-items-center rounded-full bg-[#fce7f3] text-[11px] font-bold text-[#9d174d]">{card.from[0]}</span>
            <span className="min-w-0"><span className="block font-semibold">{card.from}</span><span className="block text-[11px] text-[#6b6b76]">{card.list}</span></span></div>
          <p className="mt-2 text-[13.5px] font-semibold">{card.subject}</p>
          <p className="mt-0.5 text-[#4b5563]">{card.preview}</p>
          <span className="mt-2 inline-block rounded-full bg-[#0b0b0f] px-3 py-1 text-[11px] font-semibold text-white">Order flowers</span>
        </div>
      );
    case "sms":
      return (
        <div className={`${box} bg-[#f7f7f8]`}>
          <p className="text-center text-[10.5px] text-[#6b6b76]">{card.who} · Text message</p>
          <p className="ms-auto mt-2 max-w-[90%] rounded-[16px] rounded-br-md bg-[#34c759] px-3 py-2 text-[12.5px] leading-snug text-white">{card.text}</p>
          <p className="mt-1 text-end text-[10px] text-[#6b6b76]">Delivered</p>
        </div>
      );
    case "post":
      return (
        <div className={`${box} !p-0 overflow-hidden`}>
          <div className="flex items-center gap-2 px-3 py-2"><span className="size-6 rounded-full" style={{ background: card.tone }} /><span className="font-semibold">{card.handle}</span><MoreHorizontal className="ms-auto size-4 text-[#9ca3af]" /></div>
          <div className="grid aspect-[16/9] place-items-center px-6 text-center text-white" style={{ background: card.tone }}>
            <span className="cd-rise text-[19px] font-bold leading-tight tracking-[-0.02em]">{card.picture}</span>
          </div>
          <p className="px-3 py-2"><span className="font-semibold">{card.handle}</span> {card.caption}</p>
        </div>
      );
    case "quote":
      return (
        <div className={box}>
          <div className="flex items-center justify-between"><span className="font-semibold">{card.ref}</span><span className="text-[11px] text-[#6b6b76]">Valid 30 days</span></div>
          <ul className="mt-1.5 divide-y divide-black/[.05]">
            {card.rows.map(([a, b]) => <li key={a} className="flex justify-between py-1"><span className="text-[#4b5563]">{a}</span><span>{b}</span></li>)}
          </ul>
          <p className="mt-1 flex justify-between border-t border-black/10 pt-1.5 text-[13.5px] font-semibold"><span>Total</span><span>{card.total}</span></p>
          <span className="cd-glow mt-2 block rounded-full bg-[#6c47ff] py-1.5 text-center text-[12px] font-semibold text-white">Accept quote · {card.deposit}</span>
        </div>
      );
    case "popup":
      return (
        <div className={`${box} relative overflow-hidden bg-[#f4f4f6] !p-3`}>
          <div className="cd-rise mx-auto max-w-[230px] rounded-2xl bg-white p-3.5 text-center shadow-[0_12px_30px_-14px_rgba(0,0,0,.35)] ring-1 ring-black/[.05]">
            <p className="text-[14px] font-semibold leading-tight">{card.headline}</p>
            <p className="mt-1 text-[11.5px] text-[#6b6b76]">{card.text}</p>
            <span className="mt-2 block rounded-lg bg-[#f3f4f6] px-2.5 py-1.5 text-start text-[11px] text-[#9ca3af]">{card.field}</span>
            <span className="cd-glow mt-1.5 block rounded-full py-1.5 text-[12px] font-semibold text-white" style={{ background: card.tone }}>{card.button}</span>
          </div>
          <p className="mt-2 text-center text-[10.5px] font-medium text-[#6b6b76]">{card.when}</p>
        </div>
      );
    case "contacts":
      return (
        <ul className={`${box} divide-y divide-black/[.05] !py-1`}>
          {card.rows.map((r, i) => (
            <li key={r.name} className="cd-in flex items-center gap-2.5 py-2" style={{ animationDelay: `${i * 160}ms` }}>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#f3f4f6] text-[11px] font-semibold text-[#374151]">{r.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>
              <span className="min-w-0 flex-1"><span className="block font-semibold">{r.name}</span><span className="block truncate text-[11px] text-[#6b6b76]">{r.note}</span></span>
              <span className="rounded-full bg-[#f5f2ff] px-2 py-0.5 text-[10.5px] font-semibold text-[#5a35e8]">{r.tag}</span>
            </li>
          ))}
        </ul>
      );
    case "listing":
      return (
        <div className={`${box} !p-0 overflow-hidden`}>
          <div className="relative aspect-[16/8]" style={{ background: `linear-gradient(180deg, #bfdbfe 0 55%, ${card.tone} 55%)` }}>
            <House />
            <span className="absolute start-2 top-2 rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold">For sale</span>
          </div>
          <div className="p-3">
            <p className="text-[15px] font-bold">{card.price}</p>
            <p className="font-medium">{card.title}</p>
            <p className="mt-0.5 text-[11px] text-[#6b6b76]">{card.facts.join(" · ")}</p>
          </div>
        </div>
      );
  }
}

/** A simple drawn house for the listing picture. */
function House() {
  return (
    <svg viewBox="0 0 200 100" className="absolute inset-0 size-full" aria-hidden>
      <rect x="70" y="38" width="60" height="42" fill="#f8fafc" />
      <path d="M62 42 L100 14 L138 42 Z" fill="#7f1d1d" />
      <rect x="93" y="58" width="14" height="22" fill="#1e3a8a" />
      <rect x="76" y="48" width="12" height="10" fill="#93c5fd" /><rect x="112" y="48" width="12" height="10" fill="#93c5fd" />
      <circle cx="40" cy="62" r="14" fill="#4d7c0f" /><circle cx="164" cy="64" r="11" fill="#4d7c0f" />
    </svg>
  );
}
