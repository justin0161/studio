"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Pause, Play } from "lucide-react";

/**
 * The product demo: a real screen recording of Work Office App building, editing and publishing
 * a website. Plays silently on a loop, can be paused, and stays still for people who prefer
 * reduced motion until they press play.
 */
const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => { const m = window.matchMedia(QUERY); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };

export function DemoVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const reduce = useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
  const [started, setStarted] = useState(false);
  const still = reduce && !started; // reduced motion: wait for a press

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (reduce) return;
    // Start when it scrolls into view, and stop when it leaves so it never plays unseen.
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.35 });
    io.observe(v);
    return () => io.disconnect();
  }, [reduce]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <div className="group relative">
      <video
        ref={ref}
        className="block aspect-[16/10] w-full bg-[#f4f4f6]"
        muted loop playsInline preload="metadata"
        poster="/video/caspa-studio-demo-poster.jpg"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        aria-label="Demo: an Italian restaurant's website is described, named and built by AI, shown on desktop and phone, restyled by asking, and published live"
      >
        <source src="/video/caspa-studio-demo.webm" type="video/webm" />
        <source src="/video/caspa-studio-demo.mp4" type="video/mp4" />
      </video>
      {still && !playing && (
        <button onClick={() => { setStarted(true); toggle(); }} aria-label="Play the demo"
          className="absolute inset-0 flex items-center justify-center bg-black/10 transition hover:bg-black/20">
          <span className="flex size-20 items-center justify-center rounded-full bg-white/95 text-ink shadow-[0_20px_50px_-10px_rgba(0,0,0,.5)] transition group-hover:scale-105">
            <Play className="ms-1 size-8 fill-current" />
          </span>
        </button>
      )}
      {!still && (
        <button onClick={toggle} aria-label={playing ? "Pause the demo" : "Play the demo"}
          className={`absolute bottom-3 end-3 flex size-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80 focus-visible:opacity-100 group-hover:opacity-100 ${playing ? "opacity-0" : "opacity-100"}`}>
          {playing ? <Pause className="size-4 fill-current" /> : <Play className="ms-0.5 size-4 fill-current" />}
        </button>
      )}
    </div>
  );
}
