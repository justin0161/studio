"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui";
import { createFromTemplate } from "@/app/actions/sites";

export function UseTemplateButton({ industry }: { industry: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button size="sm" disabled={pending} onClick={() => start(async () => {
      const r = await createFromTemplate(industry);
      if (!r.ok) alert(r.error); else router.push(`/editor/${r.siteId}?new=1`);
    })}>{pending ? "Creating…" : "Use template"}</Button>
  );
}
