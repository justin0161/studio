"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Globe, Loader2 } from "lucide-react";
import { connectWebsite } from "@/app/actions/connect";

export function ConnectForm({ initialUrl }: { initialUrl: string }) {
  const router = useRouter();
  const [url, setUrl] = useState(initialUrl);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) { setError("Please enter your website's address, like yourbusiness.com"); return; }
    setError("");
    start(async () => {
      const r = await connectWebsite(url);
      if (!r.ok) { setError(r.error); return; }
      router.push(`/app/connect/${r.siteId}`);
    });
  };

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="connect-url" className="text-[13.5px] font-medium">Your website&apos;s address</label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Globe className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <input id="connect-url" value={url} onChange={(e) => { setUrl(e.target.value); setError(""); }} disabled={pending}
            inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false} placeholder="yourbusiness.com" autoFocus
            aria-invalid={Boolean(error)} aria-describedby={error ? "connect-error" : undefined}
            className="h-12 w-full rounded-xl bg-soft ps-10 pe-3 text-[15px] outline-none ring-1 ring-inset ring-line transition placeholder:text-ink-3 focus:bg-panel focus:ring-2 focus:ring-accent" />
        </div>
        <button disabled={pending} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-ink px-5 text-[14.5px] font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-60">
          {pending ? <><Loader2 className="size-4 animate-spin" />Reading your website…</> : <>Connect website<ArrowRight className="size-4" /></>}
        </button>
      </div>
      {error && <p id="connect-error" role="alert" className="mt-2 text-[13px] text-bad">{error}</p>}
    </form>
  );
}
