"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { buttonClass } from "@/components/ui";
import { acceptHandover } from "@/app/actions/handover";

export function AcceptHandover({ token, siteName, fromName, workspaceName }: { token: string; siteName: string; fromName: string; workspaceName: string }) {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  const accept = () => start(async () => {
    setError("");
    const r = await acceptHandover(token);
    if (!r.ok) { setError(r.error); return; }
    router.replace(`/app/hosting/${r.siteId}?received=1`);
    router.refresh();
  });

  return (
    <>
      <h2 className="text-[17px] font-semibold">{`Take over ${siteName}`}</h2>
      <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">
        {`It will be added to ${workspaceName}. This usually takes a few seconds while the photos are copied across.`}
      </p>
      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-soft/60 p-3.5 text-[14px] leading-relaxed">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 size-4 accent-[var(--color-accent)]" />
        <span>{`I understand the website will be mine and ${fromName} will no longer be able to see or change it.`}</span>
      </label>
      {error && <p role="alert" className="mt-3 text-[13.5px] text-bad">{error}</p>}
      <button onClick={accept} disabled={!agreed || busy} className={buttonClass("primary", "lg", "mt-4")}>
        {busy ? <><Loader2 className="size-4 animate-spin" />Moving your website…</> : <>Accept and take over<ArrowRight className="size-4" /></>}
      </button>
    </>
  );
}
