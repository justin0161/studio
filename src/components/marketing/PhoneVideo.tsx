"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/**
 * A real screen recording in a phone frame: a Work Office App website, a customer ordering from its shop, and the
 * order arriving in the owner's dashboard. Plays silently on a loop while on screen; people who prefer
 * reduced motion see a still frame.
 */
const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => { const m = window.matchMedia(QUERY); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };

export function PhoneVideo({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduce = useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);

  useEffect(() => {
    const v = ref.current;
    if (!v || reduce) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.2 });
    io.observe(v);
    return () => io.disconnect();
  }, [reduce]);

  return (
    <div className={`relative rounded-[44px] bg-[#16141a] p-[9px] shadow-[0_50px_100px_-30px_rgba(33,27,81,.55),0_0_0_1px_rgba(255,255,255,.06)_inset] ${className}`}>
      <div className="pointer-events-none absolute left-1/2 top-[15px] z-10 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-[#16141a]" />
      <video
        ref={ref}
        className="block aspect-[9/16] w-full rounded-[36px] bg-[#f6f1ea] object-cover"
        muted loop playsInline preload="metadata" poster="/video/hero-phone-poster.webp"
        aria-label="Recording: a bakery's Work Office App website, a customer ordering a cake from its shop, and the order arriving in the owner's dashboard"
      >
        <source src="/video/hero-phone.webm" type="video/webm" />
        <source src="/video/hero-phone.mp4" type="video/mp4" />
      </video>
    </div>
  );
}
