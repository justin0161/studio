"use client";

import { useState, useTransition } from "react";
import { Activity, ArrowDown, CircleAlert, CircleCheck, Loader2, Pencil, Plus, Send, Sparkles, Trash2, Workflow, X, Zap } from "lucide-react";
import { Button, Card, Input, Label, Select } from "@/components/ui";
import { AppIcon } from "@/components/app/AppIcon";
import { appById } from "@/lib/apps/catalog";
import { STAGES, type Stage } from "@/lib/apps/contacts";
import {
  ACTIONS, ACTIONS_FOR, describeCondition, RECIPES, TRIGGERS, WEBHOOK_SERVICES, webhookAllowed, webhookService,
  type Action, type ActionType, type AutomationSettings, type Rule, type Trigger,
} from "@/lib/apps/automations";
import { testWebhook } from "@/app/actions/app-data";
import { cn } from "@/lib/utils";
import { Empty, fmtDate, InstalledApp, Switch, useAppSettings, type TabDef } from "./InstalledApp";

export type RunRow = { id: number; rule_name: string; event: Trigger; subject: string | null; ok: boolean; detail: string | null; created_at: string };
type Tab = "rules" | "recipes" | "activity";

const TRIGGER_APP: Record<Trigger, string | null> = { enquiry: null, booking: "bookings", review: "reviews", signup: "signups", order: "store", rsvp: "events", listing: "directory", waitlist: "saas" };
const newId = () => Math.random().toString(36).slice(2, 12);

function actionText(a: Action) {
  if (a.type === "tag") return `Tag them "${a.value}"`;
  if (a.type === "stage") return `Move them to ${STAGES[a.value as Stage]?.label ?? a.value}`;
  if (a.type === "webhook") return `Send to ${webhookService(a.value)}`;
  return ACTIONS[a.type].label;
}

export function AutomationsApp(props: {
  siteId: string; siteName: string; enabled: boolean; editable: boolean; published: boolean; installed: string[];
  initial: AutomationSettings; runs: RunRow[]; services: string[];
}) {
  const { siteId, editable, installed } = props;
  const s = useAppSettings("automations", siteId, props.initial);
  const [tab, setTab] = useState<Tab>(props.initial.rules.length ? "rules" : "recipes");
  const [editing, setEditing] = useState<Rule | null>(null);
  const rules = s.settings.rules;
  const commit = (next: Rule[]) => { const v = { rules: next }; s.setSettings(v); s.save(v); };

  const tabs: TabDef<Tab>[] = [
    { id: "rules", label: "Your automations", icon: Workflow, count: rules.length },
    { id: "recipes", label: "Recipes", icon: Sparkles },
    { id: "activity", label: "Activity", icon: Activity, count: props.runs.filter((r) => !r.ok).length },
  ];

  const missingFor = (r: { trigger: Trigger; actions: Action[] }) => {
    const need = new Set<string>();
    const t = TRIGGER_APP[r.trigger]; if (t) need.add(t);
    r.actions.forEach((a) => { const n = ACTIONS[a.type].needs; if (n) need.add(n); });
    return [...need].filter((a) => !installed.includes(a));
  };

  return (
    <InstalledApp appId="automations" siteId={siteId} siteName={props.siteName} enabled={props.enabled} editable={editable} published={props.published}
      installed={installed} tabs={tabs} tab={tab} onTab={setTab} notice={s.notice}
      removeText="All your automations and their activity are deleted. Nothing else changes."
      actions={editable ? <Button variant="accent" onClick={() => setEditing({ id: newId(), name: "", enabled: true, trigger: "enquiry", condition: {}, actions: [{ type: "tag", value: "" }] })}><Plus className="size-4" />New automation</Button> : undefined}>
      {s.saving && <p className="mb-3 inline-flex items-center gap-1.5 text-[12.5px] text-ink-3"><Loader2 className="size-3.5 animate-spin" />Saving…</p>}

      {tab === "rules" && (rules.length === 0 ? (
        <Empty icon={Zap} title="No automations yet" text="Start from a recipe, or build your own: pick what happens on your website and what should happen next."
          action={<Button variant="secondary" onClick={() => setTab("recipes")}><Sparkles className="size-4" />Browse recipes</Button>} />
      ) : (
        <div className="space-y-3">
          {rules.map((r) => {
            const missing = missingFor(r);
            const cond = describeCondition(r);
            return (
              <Card key={r.id} className={cn("p-5 transition", !r.enabled && "opacity-60")}>
                <div className="flex items-start gap-4">
                  <Switch checked={r.enabled} disabled={!editable} label={`${r.name} switched on`} onChange={() => commit(rules.map((x) => (x.id === r.id ? { ...x, enabled: !x.enabled } : x)))} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold">{r.name}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px]">
                      <Chip app={TRIGGER_APP[r.trigger]} tone="when">When: {TRIGGERS[r.trigger].short}{cond ? `, ${cond}` : ""}</Chip>
                      {r.actions.map((a, i) => <Chip key={i} app={ACTIONS[a.type].needs ?? (a.type === "webhook" ? "webhook" : null)} tone="then">{actionText(a)}</Chip>)}
                    </div>
                    {missing.length > 0 && <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-warn-soft px-2.5 py-1.5 text-[12.5px] text-warn"><CircleAlert className="size-3.5" />Needs {missing.map((m) => appById(m)?.name).join(" and ")} on this website to run.</p>}
                  </div>
                  {editable && (
                    <div className="flex shrink-0 gap-1">
                      <button onClick={() => setEditing(r)} aria-label={`Edit ${r.name}`} className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-ink"><Pencil className="size-4" /></button>
                      <button onClick={() => confirm(`Delete "${r.name}"?`) && commit(rules.filter((x) => x.id !== r.id))} aria-label={`Delete ${r.name}`} className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-bad"><Trash2 className="size-4" /></button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      ))}

      {tab === "recipes" && (
        <div className="grid gap-3 md:grid-cols-2">
          {RECIPES.map((rc) => {
            const missing = rc.apps.filter((a) => !installed.includes(a));
            const added = rules.some((r) => r.name === rc.rule.name);
            const needsUrl = rc.rule.actions.some((a) => a.type === "webhook");
            return (
              <Card key={rc.id} className="flex flex-col p-5">
                <div className="flex -space-x-1.5">{[...rc.apps, ...(needsUrl ? ["automations"] : [])].map((a) => appById(a) && <AppIcon key={a} app={appById(a)!} size={28} className="ring-2 ring-panel" />)}</div>
                <p className="mt-3 text-[14.5px] font-semibold">{rc.title}</p>
                <p className="mt-1 flex-1 text-[13px] leading-relaxed text-ink-3">{rc.text}</p>
                <div className="mt-4 flex items-center justify-between gap-2">
                  {missing.length > 0 ? <span className="text-[12px] text-warn">Needs {missing.map((m) => appById(m)?.name).join(" + ")}</span> : <span />}
                  {editable && (added ? <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-good"><CircleCheck className="size-3.5" />Added</span> : (
                    <Button size="sm" variant={missing.length ? "secondary" : "accent"} onClick={() => {
                      const rule: Rule = { ...rc.rule, id: newId(), enabled: true, condition: { ...rc.rule.condition }, actions: rc.rule.actions.map((a) => ({ ...a })) };
                      if (needsUrl) setEditing(rule); else { commit([...rules, rule]); setTab("rules"); }
                    }}><Plus className="size-3.5" />{needsUrl ? "Set up" : "Add"}</Button>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === "activity" && (props.runs.length === 0 ? (
        <Empty icon={Activity} title="Nothing has run yet" text="Every time an automation runs, you'll see what triggered it and what it did here." />
      ) : (
        <Card className="divide-y divide-line">
          {props.runs.map((r) => (
            <div key={r.id} className="flex items-start gap-3 px-4 py-3">
              {r.ok ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-good" /> : <CircleAlert className="mt-0.5 size-4 shrink-0 text-bad" />}
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px]"><span className="font-semibold">{r.rule_name}</span> <span className="text-ink-3">· {TRIGGERS[r.event]?.short ?? r.event}{r.subject ? ` from ${r.subject}` : ""}</span></p>
                <p className={cn("text-[12.5px]", r.ok ? "text-ink-3" : "text-bad")}>{r.ok ? r.detail : `Didn't finish: ${r.detail}`}</p>
              </div>
              <span className="shrink-0 text-[12px] text-ink-3">{fmtDate(r.created_at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            </div>
          ))}
        </Card>
      ))}

      {editing && <Editor rule={editing} services={props.services} onClose={() => setEditing(null)} onSave={(r) => {
        commit(rules.some((x) => x.id === r.id) ? rules.map((x) => (x.id === r.id ? r : x)) : [...rules, r]);
        setEditing(null); setTab("rules");
      }} />}
    </InstalledApp>
  );
}

function Chip({ app, tone, children }: { app: string | null; tone: "when" | "then"; children: React.ReactNode }) {
  const a = app && app !== "webhook" ? appById(app) : null;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full py-1 ps-1 pe-2.5 font-medium", tone === "when" ? "bg-accent-soft text-accent-ink" : "bg-soft text-ink-2")}>
      {a ? <AppIcon app={a} size={20} /> : <span className={cn("flex size-5 items-center justify-center rounded-full", tone === "when" ? "bg-accent text-white" : "bg-ink text-on-ink")}>{app === "webhook" ? <Send className="size-2.5" /> : <Zap className="size-2.5" />}</span>}
      {children}
    </span>
  );
}

function Editor({ rule, services, onClose, onSave }: { rule: Rule; services: string[]; onClose: () => void; onSave: (r: Rule) => void }) {
  const [r, setR] = useState<Rule>(rule);
  const [error, setError] = useState("");
  const [testing, start] = useTransition();
  const [tested, setTested] = useState<Record<number, string>>({});
  const allowed = ACTIONS_FOR[r.trigger];
  const setAction = (i: number, a: Partial<Action>) => setR((x) => ({ ...x, actions: x.actions.map((y, j) => (j === i ? { ...y, ...a } : y)) }));

  const save = () => {
    const actions = r.actions.filter((a) => allowed.includes(a.type));
    if (!actions.length) return setError("Add at least one thing to do.");
    for (const a of actions) {
      if (a.type === "tag" && !a.value.trim()) return setError("Give the tag a name.");
      if (a.type === "webhook" && !webhookAllowed(a.value.trim())) return setError(`Paste a webhook address from ${WEBHOOK_SERVICES.join(", ")}. It starts with https://`);
    }
    onSave({ ...r, name: r.name.trim() || TRIGGERS[r.trigger].short, actions: actions.map((a) => ({ ...a, value: a.value.trim() })) });
  };

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Edit automation" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div className="absolute inset-y-0 end-0 flex w-full max-w-[520px] flex-col bg-canvas shadow-2xl animate-[slide-in-right_.28s_cubic-bezier(.2,.8,.2,1)_both]">
        <div className="flex items-center justify-between border-b border-line bg-panel px-6 py-4">
          <p className="text-[17px] font-semibold">Automation</p>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-ink"><X className="size-5" /></button>
        </div>
        <div className="flex-1 space-y-2 overflow-y-auto p-6">
          <div className="mb-5"><Label htmlFor="a-name">Name</Label><Input id="a-name" value={r.name} maxLength={80} placeholder={TRIGGERS[r.trigger].short} onChange={(e) => setR({ ...r, name: e.target.value })} /></div>

          <Card className="p-4 ring-2 ring-accent/20">
            <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent">When</p>
            <Select className="mt-2" value={r.trigger} aria-label="When" onChange={(e) => {
              const t = e.target.value as Trigger;
              setR({ ...r, trigger: t, condition: {}, actions: r.actions.filter((a) => ACTIONS_FOR[t].includes(a.type)).length ? r.actions.filter((a) => ACTIONS_FOR[t].includes(a.type)) : [{ type: ACTIONS_FOR[t][0], value: "" }] });
            }}>
              {(Object.keys(TRIGGERS) as Trigger[]).map((t) => <option key={t} value={t}>{TRIGGERS[t].label}</option>)}
            </Select>
            {r.trigger === "review" && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div><Label>Lowest rating</Label><Select value={r.condition.minRating ?? ""} onChange={(e) => setR({ ...r, condition: { ...r.condition, minRating: e.target.value ? Number(e.target.value) : undefined } })}><option value="">Any</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} ★</option>)}</Select></div>
                <div><Label>Highest rating</Label><Select value={r.condition.maxRating ?? ""} onChange={(e) => setR({ ...r, condition: { ...r.condition, maxRating: e.target.value ? Number(e.target.value) : undefined } })}><option value="">Any</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} ★</option>)}</Select></div>
              </div>
            )}
            {r.trigger === "booking" && services.length > 1 && (
              <div className="mt-3"><Label>Only for</Label><Select value={r.condition.service ?? ""} onChange={(e) => setR({ ...r, condition: { service: e.target.value || undefined } })}><option value="">Any service</option>{services.map((x) => <option key={x} value={x}>{x}</option>)}</Select></div>
            )}
          </Card>

          {r.actions.map((a, i) => (
            <div key={i}>
              <div className="flex justify-center py-1 text-ink-3" aria-hidden><ArrowDown className="size-4" /></div>
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-3">{i === 0 ? "Then" : "And"}</p>
                  {r.actions.length > 1 && <button onClick={() => setR({ ...r, actions: r.actions.filter((_, j) => j !== i) })} aria-label="Remove step" className="rounded p-1 text-ink-3 hover:text-bad"><X className="size-4" /></button>}
                </div>
                <Select className="mt-2" value={a.type} aria-label="Then" onChange={(e) => setAction(i, { type: e.target.value as ActionType, value: e.target.value === "stage" ? "customer" : "" })}>
                  {allowed.map((t) => <option key={t} value={t}>{ACTIONS[t].label}</option>)}
                </Select>
                {a.type === "tag" && <Input className="mt-2" value={a.value} maxLength={40} placeholder="Tag, e.g. Lead" aria-label="Tag" onChange={(e) => setAction(i, { value: e.target.value })} />}
                {a.type === "stage" && <Select className="mt-2" value={a.value} aria-label="Stage" onChange={(e) => setAction(i, { value: e.target.value })}>{(Object.keys(STAGES) as Stage[]).map((k) => <option key={k} value={k}>{STAGES[k].label}</option>)}</Select>}
                {a.type === "webhook" && (
                  <div className="mt-2 space-y-2">
                    <Input value={a.value} maxLength={500} placeholder="https://hooks.slack.com/services/…" aria-label="Webhook address" onChange={(e) => { setAction(i, { value: e.target.value }); setTested((t) => ({ ...t, [i]: "" })); }} />
                    <p className="text-[12px] leading-relaxed text-ink-3">Paste an incoming webhook address from {WEBHOOK_SERVICES.join(", ")}. Keep it private: anyone with it can post to that channel.</p>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="secondary" disabled={testing || !webhookAllowed(a.value.trim())} onClick={() => start(async () => {
                        const res = await testWebhook(a.value.trim());
                        setTested((t) => ({ ...t, [i]: res.ok ? `ok:Sent a test message to ${res.service}.` : `bad:${res.error}` }));
                      })}>{testing ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}Send a test</Button>
                      {tested[i] && <span className={cn("text-[12.5px]", tested[i].startsWith("ok:") ? "text-good" : "text-bad")}>{tested[i].slice(tested[i].indexOf(":") + 1)}</span>}
                    </div>
                  </div>
                )}
                {(a.type === "approve_review" || a.type === "confirm_booking") && <p className="mt-2 text-[12.5px] text-ink-3">{a.type === "approve_review" ? "The review goes live on your website straight away." : "The booking is marked as confirmed straight away."}</p>}
              </Card>
            </div>
          ))}
          {r.actions.length < 5 && <button onClick={() => setR({ ...r, actions: [...r.actions, { type: allowed.find((t) => !r.actions.some((a) => a.type === t)) ?? "tag", value: "" }] })} className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-semibold text-accent hover:bg-accent-soft"><Plus className="size-4" />Add another step</button>}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line bg-panel px-6 py-4">
          {error ? <p role="alert" className="text-[12.5px] text-bad">{error}</p> : <span />}
          <div className="flex shrink-0 gap-2"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="accent" onClick={save}>Save automation</Button></div>
        </div>
      </div>
    </div>
  );
}
