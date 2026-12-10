"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

/**
 * When Pip or Millie are on duty and new enquiries or reviews have arrived, they prepare
 * drafts as soon as the owner opens the team. Nothing is sent or posted without the owner.
 */
export function DutyRunner({ pending }: { pending: number }) {
  const router = useRouter();
  const started = useRef(false);
  const [state, setState] = useState<"working" | "done" | "idle">(pending > 0 ? "working" : "idle");
  const [made, setMade] = useState(0);

  useEffect(() => {
    if (pending <= 0 || started.current) return;
    started.current = true;
    fetch("/api/employees/auto", { method: "POST" })
      .then((r) => (r.ok ? r.json() : { done: [] }))
      .then((j: { done?: unknown[] }) => {
        const n = j.done?.length ?? 0;
        setMade(n);
        setState(n ? "done" : "idle");
        if (n) router.refresh();
      })
      .catch(() => setState("idle"));
  }, [pending, router]);

  if (state === "idle") return null;
  return (
    <p role="status" className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-medium text-white/90 ring-1 ring-white/15">
      {state === "working"
        ? <><Loader2 className="size-3.5 animate-spin" />Your team is drafting replies…</>
        : <><span className="size-1.5 rounded-full bg-emerald-400" />{made === 1 ? "1 new draft is ready below" : `${made} new drafts are ready below`}</>}
    </p>
  );
}
