"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, CircleHelp, Loader2, Search, XCircle } from "lucide-react";
import { CHECK_TLDS, domainVariants, parseDomainInput, TLD_NOTES, type DomainStatus } from "@/lib/tools/domains";
import { card, createHref, field, NextSteps, primaryBtn, useQueryParam } from "./ui";

type Row = { domain: string; status: DomainStatus | "checking" };

const SITES_DOMAIN = process.env.NEXT_PUBLIC_SITES_DOMAIN || "caspa.website";

function StatusBadge({ s }: { s: Row["status"] }) {
  if (s === "checking") return <span className="inline-flex items-center gap-1.5 text-[13.5px] text-[#77748a]"><Loader2 className="size-4 animate-spin" />Checking</span>;
  if (s === "available") return <span className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#15803d]"><CheckCircle2 className="size-4" />Looks available</span>;
  if (s === "taken") return <span className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#b91c1c]"><XCircle className="size-4" />Taken</span>;
  return <span className="inline-flex items-center gap-1.5 text-[13.5px] text-[#77748a]"><CircleHelp className="size-4" />Couldn&apos;t check</span>;
}

export function DomainChecker() {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [variants, setVariants] = useState<Row[]>([]);
  const [caspa, setCaspa] = useState<{ name: string; free: boolean | null } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [label, setLabel] = useState("");

  async function check(domains: string[], caspaName?: string) {
    const res = await fetch("/api/tools/domain", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ domains, caspa: caspaName }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(typeof json.error === "string" ? json.error : "Something went wrong. Please try again.");
    return json as { results: { domain: string; status: DomainStatus }[]; caspa: boolean | null };
  }

  async function run(value: string) {
    const { label: l, tld } = parseDomainInput(value);
    setError("");
    if (!l) { setError("Type a name using letters, numbers or hyphens, e.g. brightclean or brightclean.co.uk."); return; }
    setLabel(l);
    const tlds = tld ? [tld, ...CHECK_TLDS.filter((t) => t !== tld)] : [...CHECK_TLDS];
    const main = tlds.map((t) => l + t);
    setRows(main.map((domain) => ({ domain, status: "checking" })));
    setVariants([]);
    setCaspa(null);
    setBusy(true);
    try {
      const r = await check(main, l.length >= 3 ? l : undefined);
      const map = new Map(r.results.map((x) => [x.domain, x.status]));
      setRows(main.map((domain) => ({ domain, status: map.get(domain) ?? "unknown" })));
      setCaspa({ name: l, free: r.caspa });
      const first = tld ?? ".com";
      if (map.get(l + first) === "taken") {
        const v = domainVariants(l).map((x) => x + first);
        setVariants(v.map((domain) => ({ domain, status: "checking" })));
        try {
          const rv = await check(v);
          const mv = new Map(rv.results.map((x) => [x.domain, x.status]));
          setVariants(v.map((domain) => ({ domain, status: mv.get(domain) ?? "unknown" })));
        } catch { setVariants([]); }
      }
    } catch (e) {
      setRows([]);
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  }

  useQueryParam("q", (v) => { setQ(v); void run(v); });
  const submit = (e: FormEvent) => { e.preventDefault(); void run(q); };
  const available = rows.filter((r) => r.status === "available");

  return (
    <div>
      <form onSubmit={submit} className={card}>
        <label htmlFor="domain-q" className="text-[13.5px] font-semibold text-[#2b2938]">Domain name or business name</label>
        <div className="mt-1.5 flex flex-col gap-3 sm:flex-row">
          <input id="domain-q" className={`${field} h-12 text-[16px]`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. brightclean or brightclean.co.uk" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={70} />
          <button type="submit" className={`${primaryBtn} h-12 shrink-0 px-6`} disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}Check availability</button>
        </div>
        <p className="mt-2 text-[12.5px] text-[#77748a]">{`We check ${CHECK_TLDS.length} popular endings at once, straight from each registry's public records.`}</p>
      </form>

      {error && <p role="alert" className="mt-4 rounded-2xl bg-[#fef2f2] px-4 py-3 text-[14px] text-[#991b1b]">{error}</p>}

      {caspa && (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#3a2fb4]/20 bg-[#f4f2ff] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-[#3a2fb4]">Free with Work Office App</p>
            <p className="mt-1 font-mono text-[1.05rem] font-semibold">{`${caspa.name}.${SITES_DOMAIN}`}</p>
            <p className="mt-0.5 text-[13.5px] text-[#4a4658]">{caspa.free === true ? "Free to claim right now, at no cost. Your website can be live on it today." : caspa.free === false ? "Already in use or reserved. Try a variation when you build your site." : "Every Work Office App website gets a free address like this."}</p>
          </div>
          {caspa.free !== false && <a href={createHref(`A website for ${caspa.name}.`)} className={`${primaryBtn} shrink-0`}>Claim it free</a>}
        </div>
      )}

      {rows.length > 0 && (
        <section aria-label="Results" aria-live="polite" className="mt-5 overflow-hidden rounded-2xl border border-black/[.08] bg-white">
          <ul className="divide-y divide-black/[.06]">
            {rows.map((r) => {
              const tld = CHECK_TLDS.find((t) => r.domain.endsWith(t)) ?? "";
              return (
                <li key={r.domain} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="min-w-0"><p className="truncate font-mono text-[15px] font-semibold">{r.domain}</p><p className="text-[12.5px] text-[#77748a]">{TLD_NOTES[tld]}</p></div>
                  <StatusBadge s={r.status} />
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {variants.length > 0 && (
        <section aria-label="Similar names" className="mt-5">
          <h2 className="text-[1.1rem] font-semibold">{`${label} is taken. These similar names might not be:`}</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {variants.map((r) => <li key={r.domain} className="flex items-center justify-between gap-3 rounded-xl border border-black/[.08] bg-white px-4 py-2.5"><span className="truncate font-mono text-[14.5px] font-semibold">{r.domain}</span><StatusBadge s={r.status} /></li>)}
          </ul>
        </section>
      )}

      {rows.length > 0 && !busy && (
        <p className="mt-4 text-[13px] leading-relaxed text-[#77748a]">
          {available.length ? "\"Looks available\" means the registry has no record of it right now. Register it soon at any domain registrar; some names cost more as premium domains. " : ""}
          &quot;Couldn&apos;t check&quot; means the registry didn&apos;t answer or doesn&apos;t offer public lookups. A registrar can tell you for sure.
        </p>
      )}

      <NextSteps
        title={available.length ? `Found a name? Build the website for ${available[0].domain} now.` : "Start your website today, even before you buy a domain."}
        text="Work Office App builds your website from a sentence and puts it live on a free .caspa.website address straight away. Already have a website? Connect it to get visitor stats, messages and bookings in one place."
        prompt={`A website for ${label || "my business"}.`}
      />
    </div>
  );
}
