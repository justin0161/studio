"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, X } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { memberOf } from "@/lib/employees/chat";
import { STUDIO_GROUPS, STUDIO_TOOLS, toolHref, type StudioGroup } from "@/lib/studio/tools";
import { cn } from "@/lib/utils";
import { STUDIO_ICON } from "./StudioIcons";

/** Every tool in the Studio, searchable and grouped, each with the teammate who runs it. */
export function StudioHub({ mediaReady }: { mediaReady: boolean }) {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<StudioGroup | "all">("all");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = useMemo(() => STUDIO_TOOLS.filter((t) => (group === "all" || t.group === group)
    && words.every((w) => `${t.name} ${t.short} ${t.keywords} ${memberOf(t.member).name}`.toLowerCase().includes(w))), [group, words]);
  const groups = STUDIO_GROUPS.filter((g) => shown.some((t) => t.group === g.id));

  return (
    <div className="animate-fade-up">
      <section className="relative overflow-hidden rounded-[28px] bg-[#0b0a1a] px-5 py-8 text-white shadow-card sm:px-10 sm:py-12">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_10%_0%,rgba(236,72,153,.45),transparent_60%),radial-gradient(50%_70%_at_95%_10%,rgba(34,211,238,.35),transparent_60%),radial-gradient(60%_60%_at_60%_120%,rgba(124,58,237,.55),transparent_60%)]" />
        <div className="relative max-w-2xl">
          <p className="text-[12.5px] font-semibold uppercase tracking-[.14em] text-white/70">AI Studio</p>
          <h1 className="mt-2 text-[2rem] font-semibold leading-[1.08] tracking-[-0.035em] text-balance sm:text-[2.6rem]">Make anything your business needs</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-white/75">Designs, writing, plans and more, each made by the teammate whose job it is.</p>
          <label className="relative mt-6 block">
            <span className="sr-only">Search the Studio</span>
            <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-zinc-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you want to make? e.g. quote, logo, job advert"
              className="h-14 w-full rounded-2xl bg-white pe-12 ps-12 text-[15px] text-zinc-950 shadow-lg outline-none ring-4 ring-white/10 placeholder:text-zinc-400 focus:ring-white/30" />
            {q && <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute end-3 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100"><X className="size-4" /></button>}
          </label>
        </div>
      </section>

      <div role="group" aria-label="Show" className="mt-6 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {[{ id: "all" as const, title: "Everything" }, ...STUDIO_GROUPS].map((g) => (
          <button key={g.id} type="button" onClick={() => setGroup(g.id)} aria-pressed={group === g.id}
            className={cn("h-9 shrink-0 rounded-full px-4 text-[13px] font-semibold transition", group === g.id ? "bg-ink text-on-ink" : "bg-panel text-ink-2 ring-1 ring-line hover:bg-soft")}>
            {g.title}
          </button>
        ))}
      </div>

      {groups.length === 0 && (
        <div className="mt-8 rounded-2xl bg-panel px-5 py-10 text-center shadow-card">
          <p className="text-[15px] font-semibold">Nothing matches &quot;{q}&quot;</p>
          <p className="mt-1 text-[13px] text-ink-3">Try another word, or ask Ghozio in the chat and the right teammate will help.</p>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.id} className="mt-8">
          <h2 className="text-[1.1rem] font-semibold tracking-[-0.02em]">{g.title}</h2>
          <p className="text-[13px] text-ink-3">{g.text}</p>
          <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {shown.filter((t) => t.group === g.id).map((t) => {
              const Icon = STUDIO_ICON[t.id] ?? Search;
              const m = memberOf(t.member);
              return (
                <li key={t.id}>
                  <Link href={toolHref(t)} className="group relative flex h-full flex-col rounded-[20px] bg-panel p-4 shadow-card ring-1 ring-line transition duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:p-5">
                    <span className="flex items-start justify-between gap-2">
                      <span className="flex size-11 items-center justify-center rounded-2xl transition duration-300 group-hover:scale-105" style={{ background: `${t.color}1f`, color: t.color }}><Icon className="size-5" /></span>
                      {(t.kind === "soon" || (t.kind === "media" && !mediaReady)) && <span className="rounded-full bg-soft px-2 py-0.5 text-[11px] font-semibold text-ink-3 ring-1 ring-inset ring-line">Coming soon</span>}
                    </span>
                    <span className="mt-3 text-[14.5px] font-semibold leading-snug">{t.name}</span>
                    <span className="mt-0.5 line-clamp-2 flex-1 text-[12.5px] text-ink-3">{t.short}</span>
                    <span className="mt-3 flex items-center gap-1.5 text-[12px] font-medium text-ink-3">
                      <EmployeeAvatar id={t.member} still className="size-6" />{m.name}
                    </span>
                    <ArrowUpRight className="absolute bottom-4 end-4 size-4 text-ink-3 opacity-0 transition group-hover:opacity-100" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
