"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { createBlankSite } from "@/app/actions/sites";

const IDEAS = ["A bakery in Brighton", "A plumber in Leeds", "A yoga studio in Bristol"];

/** One sentence about the business, handed to Maxxe's builder (it asks for the name next). */
export function AskMaxxeBox({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const ok = text.trim().length >= 8 && !disabled;
  const go = () => { if (ok) router.push(`/app/create?prompt=${encodeURIComponent(text.trim())}`); };
  return (
    <form onSubmit={(e) => { e.preventDefault(); go(); }} className="mt-5">
      <label htmlFor="ask-maxxe" className="sr-only">Describe your business</label>
      <div className="rounded-2xl bg-white p-1.5 shadow-lg ring-1 ring-black/5">
        <textarea id="ask-maxxe" value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={4000} disabled={disabled}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(); } }}
          placeholder="e.g. A family-run Italian restaurant in Manchester with a menu and table bookings"
          className="block w-full resize-none bg-transparent px-3 py-2.5 text-[15px] leading-relaxed text-zinc-900 outline-none placeholder:text-zinc-400" />
        <div className="flex items-center justify-between gap-2 px-1.5 pb-1">
          <span className="hidden text-[12px] text-zinc-500 sm:inline">{text.trim().length >= 8 ? "Press Enter to start" : "A sentence is plenty"}</span>
          <button type="submit" disabled={!ok} className="ms-auto inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-zinc-950 px-4 text-[14px] font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-40">
            Make my website<ArrowRight className="size-4" />
          </button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {IDEAS.map((x) => (
          <button key={x} type="button" disabled={disabled} onClick={() => setText(`${x}. `)} className="rounded-full bg-white/15 px-3 py-1 text-[12.5px] font-medium ring-1 ring-inset ring-white/25 transition hover:bg-white/25">{x}</button>
        ))}
      </div>
    </form>
  );
}

/** Name it and go straight to the editor with a clean, simple website. */
export function ScratchBox({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const make = () => start(async () => {
    setError("");
    const r = await createBlankSite(name);
    if (r.ok) router.push(`/app/edit/${r.siteId}?new=1`);
    else setError(r.error || "Something went wrong. Please try again.");
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); make(); }} className="mt-auto pt-5">
      <label htmlFor="scratch-name" className="text-[13px] font-semibold">Website name</label>
      <input id="scratch-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} disabled={disabled} placeholder="e.g. Hazel & Co Florists" autoComplete="off"
        className="mt-1.5 h-11 w-full rounded-xl border border-line bg-panel px-3.5 text-[14.5px] outline-none transition placeholder:text-ink-3 focus:border-ink/40 focus:ring-4 focus:ring-ink/5" />
      <button type="submit" disabled={disabled || pending} className="mt-3 inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-ink px-4 text-[14px] font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-50">
        {pending ? <Loader2 className="size-4 animate-spin" /> : null}{pending ? "Creating…" : "Start building"}{!pending && <ArrowRight className="size-4" />}
      </button>
      {error && <p role="alert" className="mt-2 text-[13px] text-bad">{error}</p>}
    </form>
  );
}
