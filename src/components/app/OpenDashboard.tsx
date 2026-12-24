"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Loader2 } from "lucide-react";
import { switchSite } from "@/app/actions/current-site";
import { cn } from "@/lib/utils";

/** Makes this website the current one and opens its dashboard. */
export function OpenDashboard({ siteId, name, className }: { siteId: string; name: string; className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} aria-label={`Open the dashboard for ${name}`}
      onClick={() => start(async () => { const r = await switchSite(siteId); if (r.ok) { router.push("/app/website"); router.refresh(); } })}
      className={cn("inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] bg-ink text-[13px] font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-70", className)}>
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : <LayoutDashboard className="size-3.5" />}Open dashboard
    </button>
  );
}
