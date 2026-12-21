"use client";

import { useState, useTransition } from "react";
import { Loader2, RotateCcw, Sparkles } from "lucide-react";
import { makePortrait, removePortrait } from "@/app/actions/portraits";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import type { MemberId } from "@/lib/employees/roster";

type M = { id: MemberId; name: string; title: string; color: string; look: string; photo: string | null };

function Card({ m, ready }: { m: M; ready: boolean }) {
  const [look, setLook] = useState(m.look);
  const [photo, setPhoto] = useState(m.photo);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: true; url: string | null } | { ok: false; error: string }>) => start(async () => {
    setError("");
    const r = await fn();
    if (r.ok) setPhoto(r.url); else setError(r.error);
  });
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-panel p-4 shadow-card ring-1 ring-line">
      <div className="flex items-center gap-3">
        <span className="relative size-20 shrink-0 overflow-hidden rounded-full bg-soft ring-1 ring-line">
          {photo
            // eslint-disable-next-line @next/next/no-img-element -- the teammate's own photo
            ? <img src={photo} alt={m.name} className="size-full object-cover" />
            : <EmployeeAvatar id={m.id} still className="size-full" />}
          {pending && <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white"><Loader2 className="size-6 animate-spin" /></span>}
        </span>
        <div className="min-w-0">
          <p className="font-semibold">{m.name}</p>
          <p className="text-sm text-ink-3">{m.title}</p>
          <p className="mt-0.5 text-xs text-ink-3">{photo ? "Shows a photo" : "Shows the 3D character"}</p>
        </div>
      </div>
      <label className="block">
        <span className="text-[13px] font-semibold">How they look</span>
        <textarea value={look} onChange={(e) => setLook(e.target.value)} rows={3} maxLength={600}
          className="mt-1 w-full resize-y rounded-xl border border-line bg-panel px-3 py-2 text-[13.5px] outline-none focus:border-ink/40 focus:ring-4 focus:ring-ink/5" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!ready || pending} onClick={() => run(() => makePortrait(m.id, look))}
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold text-white disabled:opacity-50" style={{ background: m.color }}>
          <Sparkles className="size-4" />{photo ? "Make a new one" : "Make portrait"}
        </button>
        {photo && (
          <button type="button" disabled={pending} onClick={() => run(() => removePortrait(m.id))}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold ring-1 ring-inset ring-line hover:bg-soft disabled:opacity-50">
            <RotateCcw className="size-4" />Use the character
          </button>
        )}
      </div>
      {error && <p role="alert" className="text-[13px] text-bad">{error}</p>}
    </li>
  );
}

/** One card per teammate: describe them, make their photo, or go back to the character. */
export function PortraitMaker({ members, ready }: { members: M[]; ready: boolean }) {
  return <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{members.map((m) => <Card key={m.id} m={m} ready={ready} />)}</ul>;
}
