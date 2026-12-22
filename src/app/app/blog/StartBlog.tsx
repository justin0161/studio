"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui";
import { installApp } from "@/app/actions/apps";

/** One click: the Blog goes on the website (page, menu link, sitemap and feed), then the first post opens. */
export function StartBlog({ siteId }: { siteId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <Button size="md" variant="accent" disabled={pending} onClick={() => start(async () => {
        setError(null);
        const r = await installApp("blog", siteId);
        if (!r.ok) return setError(r.error);
        router.push(`/app/apps/blog/${siteId}?new=1`);
      })}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : null}{pending ? "Starting your blog…" : "Start my blog"}{!pending && <ArrowRight className="size-4" />}
      </Button>
      {error && <p role="alert" className="mt-2 text-[13px] text-bad">{error}</p>}
    </div>
  );
}
