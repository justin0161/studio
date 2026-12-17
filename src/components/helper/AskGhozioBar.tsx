"use client";

import { useState } from "react";
import { ArrowUp } from "lucide-react";
import { askCaspa } from "@/components/helper/CaspaHelper";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { cn } from "@/lib/utils";

/**
 * "Ask Ghozio anything": a box that's always on the page, so nobody has to hunt for help.
 * What they type opens Ghozio's chat with the question already asked.
 */
export function AskGhozioBar({ suggestions = [], className }: { suggestions?: string[]; className?: string }) {
  const [q, setQ] = useState("");
  const ask = (text: string) => { const t = text.trim(); if (!t) return; askCaspa(t); setQ(""); };
  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }}
        className="flex items-center gap-2 rounded-2xl bg-soft p-1.5 ring-1 ring-inset ring-line/70 transition focus-within:bg-panel focus-within:ring-2 focus-within:ring-accent">
        <EmployeeAvatar id="caspa" still className="ms-1 size-8 shrink-0" />
        <label htmlFor="ask-ghozio" className="sr-only">Ask Ghozio anything</label>
        <input id="ask-ghozio" value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} autoComplete="off"
          placeholder="Ask Ghozio anything…"
          className="min-w-0 flex-1 bg-transparent px-1 py-2 text-[15px] outline-none placeholder:text-ink-3" />
        <button aria-label="Ask" disabled={!q.trim()} className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink text-on-ink transition hover:bg-ink-hover disabled:bg-ink/20">
          <ArrowUp className="size-4" />
        </button>
      </form>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => ask(s)}
              className="rounded-full bg-panel px-3 py-1 text-[12.5px] text-ink-2 ring-1 ring-inset ring-line/70 transition hover:text-accent hover:ring-accent/40">{s}</button>
          ))}
        </div>
      )}
    </div>
  );
}
