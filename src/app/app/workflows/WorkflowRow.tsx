"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { Switch } from "@/app/app/apps/[appId]/[siteId]/InstalledApp";
import { TRIGGER_ICON } from "@/components/app/workflow-icons";
import { deleteWorkflow, setWorkflowOn } from "@/app/actions/workflows";
import type { Trigger } from "@/lib/workflows";

export function WorkflowRow(p: { siteId: string; id: string; name: string; on: boolean; appOff: boolean; trigger: Trigger; sentence: string; site?: string; editable: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(p.on);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const Icon = TRIGGER_ICON[p.trigger];
  const toggle = () => start(async () => {
    const next = !on;
    setOn(next); setError("");
    const r = await setWorkflowOn(p.siteId, p.id, next);
    if (!r.ok) { setOn(!next); setError(r.error); } else router.refresh();
  });
  const remove = () => {
    if (!confirm(`Delete "${p.name}"? This can't be undone.`)) return;
    start(async () => {
      const r = await deleteWorkflow(p.siteId, p.id);
      if (!r.ok) setError(r.error); else router.refresh();
    });
  };
  return (
    <div className="flex items-start gap-4 px-5 py-4">
      <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><Icon className="size-5" /></span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-[14.5px] font-semibold">{p.name}{p.site && <span className="text-[12.5px] font-normal text-ink-3">{p.site}</span>}</p>
        <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink-2">{p.sentence}</p>
        {p.appOff && <p className="mt-1 text-[12.5px] text-warn">The Automations app is switched off on this website, so this won&apos;t run.</p>}
        {error && <p role="alert" className="mt-1 text-[12.5px] text-bad">{error}</p>}
      </div>
      {p.editable && (
        <div className="flex shrink-0 items-center gap-1">
          <Switch checked={on} onChange={toggle} disabled={pending || p.appOff} label={on ? `Turn off ${p.name}` : `Turn on ${p.name}`} />
          <Link href={`/app/workflows/${p.siteId}/${p.id}`} className="ms-2 flex size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-soft hover:text-ink" aria-label={`Edit ${p.name}`}><Pencil className="size-4" /></Link>
          <button onClick={remove} disabled={pending} className="flex size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-bad-soft hover:text-bad" aria-label={`Delete ${p.name}`}><Trash2 className="size-4" /></button>
        </div>
      )}
    </div>
  );
}
