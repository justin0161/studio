"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/** The HUD clock, and a quiet refresh every minute so the numbers stay live. */
export function Live() {
  const router = useRouter();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(new Date()), 0);
    const tick = setInterval(() => setNow(new Date()), 1000);
    const refresh = setInterval(() => router.refresh(), 60_000);
    return () => { clearTimeout(first); clearInterval(tick); clearInterval(refresh); };
  }, [router]);
  return (
    <span className="inline-flex items-center gap-2 font-mono text-[12.5px] tabular-nums text-[#8fd9ee]">
      <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#4ade80] opacity-60" /><span className="relative inline-flex size-2 rounded-full bg-[#4ade80]" /></span>
      LIVE {now ? now.toLocaleTimeString("en-GB") : "--:--:--"} UTC{now ? (now.getTimezoneOffset() <= 0 ? "+" : "-") + Math.abs(now.getTimezoneOffset() / 60) : ""}
    </span>
  );
}
