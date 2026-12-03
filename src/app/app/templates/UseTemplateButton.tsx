"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui";
import { createFromTemplate } from "@/app/actions/sites";

export function UseTemplateButton({ templateId, size = "sm", label = "Use template" }: { templateId: string; size?: "sm" | "md" | "lg"; label?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button size={size} variant={size === "sm" ? "secondary" : "accent"} disabled={pending} onClick={() => start(async () => {
      const r = await createFromTemplate(templateId);
      if (!r.ok) alert(r.error); else router.push(`/editor/${r.siteId}?new=1`);
    })}>
      {pending ? <><Loader2 className="size-4 animate-spin" />Creating…</> : <>{label}{size !== "sm" && <ArrowRight className="size-4" />}</>}
    </Button>
  );
}
