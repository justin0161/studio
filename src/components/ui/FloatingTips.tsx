"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Hover labels for icon buttons, drawn in one layer above the whole app so a scrolling menu can
 * never cut them off. Any element opts in with attributes, no extra markup:
 *
 *   <Link data-tip="Enquiries" data-tip-hint="3 new" data-tip-side="right" …>
 *
 * Shows after a short pause on hover, straight away on keyboard focus, and never on touch.
 * Screen readers keep using the element's own aria-label; this layer is hidden from them.
 */
type Side = "right" | "bottom" | "top";
type Tip = { text: string; hint: string; side: Side; x: number; y: number; end: boolean };

const GAP = 10;
const DELAY = 250;

export function FloatingTips() {
  const [tip, setTip] = useState<Tip | null>(null);
  const current = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let timer = 0;
    const place = (el: HTMLElement) => {
      const text = el.dataset.tip;
      if (!text) return;
      const r = el.getBoundingClientRect();
      const side = (el.dataset.tipSide as Side) || "right";
      const rtl = document.documentElement.dir === "rtl";
      const vw = window.innerWidth;
      let x: number, y: number, end = false;
      if (side === "right") {
        x = rtl ? r.left - GAP : r.right + GAP;
        y = r.top + r.height / 2;
        end = rtl;
      } else {
        y = side === "bottom" ? r.bottom + GAP - 2 : r.top - GAP + 2;
        x = r.left + r.width / 2;
        // Near the edge of the screen: line it up with the button's end instead of its middle.
        if (x > vw - 130) { x = r.right; end = true; }
      }
      current.current = el;
      setTip({ text, hint: el.dataset.tipHint ?? "", side, x, y, end });
    };
    const hide = () => { window.clearTimeout(timer); current.current = null; setTip(null); };
    const target = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>("[data-tip]") : null);

    const over = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const el = target(e);
      if (!el || el === current.current) return;
      window.clearTimeout(timer);
      // Moving from one icon to the next: no second wait.
      timer = window.setTimeout(() => place(el), current.current ? 0 : DELAY);
    };
    const out = (e: PointerEvent) => {
      const el = target(e);
      if (!el) return;
      if (e.relatedTarget instanceof Node && el.contains(e.relatedTarget)) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => { current.current = null; setTip(null); }, 80);
    };
    const focus = (e: FocusEvent) => {
      const el = target(e);
      if (el && (e.target as Element).matches(":focus-visible")) place(el);
    };
    const blur = (e: FocusEvent) => { if (target(e)) hide(); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") hide(); };

    document.addEventListener("pointerover", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", blur);
    document.addEventListener("pointerdown", hide, true);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", blur);
      document.removeEventListener("pointerdown", hide, true);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, []);

  if (!tip) return null;
  const shift =
    tip.side === "right" ? (tip.end ? "translate(-100%, -50%)" : "translate(0, -50%)")
    : tip.side === "bottom" ? (tip.end ? "translate(-100%, 0)" : "translate(-50%, 0)")
    : (tip.end ? "translate(-100%, -100%)" : "translate(-50%, -100%)");
  const arrow =
    tip.side === "right" ? (tip.end ? "-end-1 top-1/2 -translate-y-1/2" : "-start-1 top-1/2 -translate-y-1/2")
    : cn(tip.side === "bottom" ? "-top-1" : "-bottom-1", tip.end ? "end-3" : "left-1/2 -translate-x-1/2");
  return (
    <div aria-hidden className="pointer-events-none fixed z-[200]" style={{ left: tip.x, top: tip.y, transform: shift }}>
      <div key={`${tip.text}|${tip.x}|${tip.y}`} className={cn("float-tip relative w-max rounded-lg bg-[#16151d] px-2.5 py-1.5 text-[12.5px] font-medium leading-snug text-white shadow-[0_10px_30px_-8px_rgba(0,0,0,.45)] ring-1 ring-white/10", `float-tip-${tip.side}`)}>
        <span className={cn("absolute size-2 rotate-45 bg-[#16151d]", arrow)} />
        <span className="relative block whitespace-nowrap">{tip.text}</span>
        {tip.hint && <span className="relative mt-0.5 block whitespace-nowrap text-[12px] font-normal text-white/65">{tip.hint}</span>}
      </div>
    </div>
  );
}
