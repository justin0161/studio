"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Select } from "@/components/ui";
import { setUserAdmin, setWorkspacePlan, updateAiSettings, updatePlan } from "@/app/actions/admin";
import type { Plan } from "@/lib/data";

export function PlanEditor({ plan }: { plan: Plan }) {
  const [v, setV] = useState({ name: plan.name, price: (plan.price_pennies / 100).toString(), max_websites: plan.max_websites, ai: plan.ai_generations_per_month, cap: Number(plan.ai_cost_cap_usd), team: plan.team_members, domains: plan.custom_domains, branding: plan.remove_branding });
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const num = "h-8 w-full rounded-lg border border-line-2 px-2 text-[13px]";
  return (
    <form className="grid grid-cols-2 gap-3 px-5 py-4 text-[12px] sm:grid-cols-4 lg:grid-cols-8" onSubmit={(e) => { e.preventDefault(); start(async () => {
      const r = await updatePlan(plan.id, { name: v.name, price_pennies: Math.round(parseFloat(v.price || "0") * 100), max_websites: Number(v.max_websites), ai_generations_per_month: Number(v.ai), ai_cost_cap_usd: Number(v.cap), team_members: Number(v.team), custom_domains: v.domains, remove_branding: v.branding });
      setMsg(r.ok ? "Saved" : r.error); router.refresh();
    }); }}>
      <label className="col-span-2 sm:col-span-1"><span className="text-ink-3">Name</span><Input className="h-8 text-[13px]" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
      <label><span className="text-ink-3">$ / month</span><input className={num} inputMode="decimal" value={v.price} onChange={(e) => setV({ ...v, price: e.target.value })} /></label>
      <label><span className="text-ink-3">Websites</span><input className={num} type="number" min={0} value={v.max_websites} onChange={(e) => setV({ ...v, max_websites: Number(e.target.value) })} /></label>
      <label><span className="text-ink-3">AI / month</span><input className={num} type="number" min={0} value={v.ai} onChange={(e) => setV({ ...v, ai: Number(e.target.value) })} /></label>
      <label><span className="text-ink-3">AI cap $</span><input className={num} type="number" min={0} step="0.01" value={v.cap} onChange={(e) => setV({ ...v, cap: Number(e.target.value) })} /></label>
      <label><span className="text-ink-3">Team</span><input className={num} type="number" min={1} value={v.team} onChange={(e) => setV({ ...v, team: Number(e.target.value) })} /></label>
      <div className="flex flex-col justify-end gap-1">
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={v.domains} onChange={(e) => setV({ ...v, domains: e.target.checked })} />Domains</label>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={v.branding} onChange={(e) => setV({ ...v, branding: e.target.checked })} />No branding</label>
      </div>
      <div className="flex items-end gap-2"><Button size="sm" disabled={pending}>Save</Button>{msg && <span className="text-[11px] text-ink-3">{msg}</span>}</div>
    </form>
  );
}

export function WorkspacePlanSelect({ workspaceId, planId, plans }: { workspaceId: string; planId: string; plans: { id: string; name: string }[] }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <select disabled={pending} defaultValue={planId} className="h-8 rounded-lg border border-line-2 px-2 text-[13px]" onChange={(e) => start(async () => { const r = await setWorkspacePlan(workspaceId, e.target.value); if (!r.ok) alert(r.error); router.refresh(); })}>
      {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </select>
  );
}

export function AiSettingsForm({ model, effort }: { model: string; effort: string }) {
  const [m, setM] = useState(model);
  const [e, setE] = useState(effort);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <form className="mt-4 space-y-3" onSubmit={(ev) => { ev.preventDefault(); start(async () => { const r = await updateAiSettings(m, e); setMsg(r.ok ? "Saved" : r.error); }); }}>
      <label className="block text-[12px] text-ink-3">Model
        <Select value={m} onChange={(ev) => setM(ev.target.value)}>
          <option value="claude-opus-5-5">Claude Opus 5.5 (best quality, $4/$20 per M tokens)</option>
          <option value="claude-sonnet-5-5">Claude Sonnet 5.5 (balanced, $2/$10)</option>
          <option value="claude-haiku-5-5">Claude Haiku 5.5 (lowest cost, $0.10/$0.50)</option>
        </Select>
      </label>
      <label className="block text-[12px] text-ink-3">Effort
        <Select value={e} onChange={(ev) => setE(ev.target.value)}><option value="low">Low (fastest, cheapest)</option><option value="medium">Medium</option><option value="high">High (slowest, best)</option></Select>
      </label>
      <div className="flex items-center gap-2"><Button size="sm" disabled={pending}>Save AI settings</Button>{msg && <span className="text-xs text-ink-3">{msg}</span>}</div>
    </form>
  );
}

export function AdminToggle({ userId, isAdmin, self, locked }: { userId: string; isAdmin: boolean; self: boolean; locked?: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-[13px]">
      <input type="checkbox" checked={isAdmin} disabled={pending || self || locked} title={locked ? "Only admins can change who is an admin" : undefined} onChange={(e) => { if (confirm(e.target.checked ? "Give this user full platform admin access?" : "Remove admin access?")) start(async () => { const r = await setUserAdmin(userId, e.target.checked); if (!r.ok) alert(r.error); router.refresh(); }); }} />
      {isAdmin ? "Admin" : ""}
    </label>
  );
}
