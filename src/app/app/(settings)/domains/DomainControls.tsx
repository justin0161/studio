"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Input } from "@/components/ui";
import { addDomain, removeDomain } from "@/app/actions/sites";

export function DomainForm({ siteId, allowed, planName }: { siteId: string; allowed: boolean; planName: string }) {
  const [host, setHost] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  if (!allowed) return <p className="mt-1.5 text-sm text-ink-3">Custom domains aren&apos;t included in the {planName} plan. <Link href="/app/billing" className="text-accent hover:underline">Upgrade to connect your own domain</Link>.</p>;
  return (
    <form className="mt-2 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await addDomain(siteId, host); if (!r.ok) setError(r.error); else { setHost(""); setError(""); router.refresh(); } }); }}>
      <Input value={host} onChange={(e) => setHost(e.target.value)} placeholder="www.yourbusiness.co.uk" className="sm:max-w-xs" />
      <Button type="submit" variant="secondary" disabled={pending || !host}>{pending ? "Adding…" : "Connect domain"}</Button>
      {error && <p className="self-center text-sm text-bad">{error}</p>}
    </form>
  );
}

export function RemoveDomainButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return <button disabled={pending} className="text-xs text-ink-3 hover:text-bad" onClick={() => { if (confirm("Remove this domain?")) start(async () => { await removeDomain(id); router.refresh(); }); }}>{pending ? "Removing…" : "Remove"}</button>;
}
