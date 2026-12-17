"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { switchPlanFree } from "@/app/actions/plan";
import { cn } from "@/lib/utils";

/** Testing only: switches the workspace to Business (or back to Free) for free. */
export function FreePlanButton({ plan, label, className, icon = true }: { plan: "business" | "free"; label: string; className?: string; icon?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <div className="flex flex-col gap-1.5">
      <button type="button" disabled={pending} className={cn("inline-flex items-center justify-center gap-1.5 disabled:opacity-60", className)}
        onClick={() => start(async () => {
          setError("");
          const r = await switchPlanFree(plan);
          if (!r.ok) setError(r.error);
          else router.refresh();
        })}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : icon && plan === "business" ? <Sparkles className="size-4" /> : null}{label}
      </button>
      {error && <p role="alert" className="text-[12.5px] text-bad">{error}</p>}
    </div>
  );
}
