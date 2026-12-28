"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Download, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui";
import { installApp } from "@/app/actions/apps";

/** Installs an app on one website, then opens it there. */
export function InstallButton({ appId, siteId, size = "sm", label = "Install", lockedPlan }: { appId: string; siteId: string; size?: "sm" | "md"; label?: string; lockedPlan?: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (lockedPlan) return (
    <Link href="/app/billing" className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-accent hover:bg-accent-soft">
      <Lock className="size-3.5" />Upgrade to {lockedPlan}
    </Link>
  );
  return (
    <div className="flex flex-col items-end gap-1">
      <Button size={size} variant="primary" disabled={pending} onClick={() => start(async () => {
        setError(null);
        const r = await installApp(appId, siteId);
        if (!r.ok) return setError(r.error);
        router.push(`/app/apps/${appId}/${siteId}`);
      })}>
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}{pending ? "Installing…" : label}
      </Button>
      {error && <p role="alert" className="text-[12px] text-bad">{error}</p>}
    </div>
  );
}
