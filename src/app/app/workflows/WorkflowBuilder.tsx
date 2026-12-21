"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ChevronDown, Loader2, Plus, Sparkles, X } from "lucide-react";
import { Button, Card, Input, Label, Select } from "@/components/ui";
import { STEP_ICON, TRIGGER_ICON } from "@/components/app/workflow-icons";
import { STAGES } from "@/lib/apps/contacts";
import { WEBHOOK_SERVICES } from "@/lib/apps/automations";
import { OFFERED_TRIGGERS } from "@/lib/apps/automations";
import { ACTIONS_FOR, STEP_LABEL, TRIGGERS, TRIGGER_APP, appsNeeded, describeWorkflow, workflowProblems, type Action, type ActionType, type Rule, type Trigger } from "@/lib/workflows";
import { saveWorkflow } from "@/app/actions/workflows";
import { cn } from "@/lib/utils";
import { POINTS_ON } from "@/lib/features";

export type BuilderSite = { id: string; name: string; installed: string[]; services: string[] };
type PlanInfo = Record<string, { name: string; included: boolean; from: string }>;

const RATINGS: { label: string; min?: number; max?: number }[] = [
  { label: "Any rating" }, { label: "4 or 5 stars", min: 4 }, { label: "5 stars only", min: 5 }, { label: "2 stars or fewer", max: 2 }, { label: "1 star only", max: 1 },
];
const TRIGGER_ORDER: Trigger[] = OFFERED_TRIGGERS;

function Num({ n }: { n: number }) {
  return <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ink text-[12px] font-semibold text-on-ink">{n}</span>;
}

function Connector() {
  return <div aria-hidden className="ms-[27px] h-6 w-px bg-line-2" />;
}

export function WorkflowBuilder(props: { sites: BuilderSite[]; plan: PlanInfo; initial: Rule; siteId: string; isNew: boolean }) {
  const router = useRouter();
  const [rule, setRule] = useState<Rule>(props.initial);
  const [siteId, setSiteId] = useState(props.siteId);
  const [picking, setPicking] = useState(props.isNew && !props.initial.actions.length);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [saving, start] = useTransition();
  const site = props.sites.find((s) => s.id === siteId);

  const set = (patch: Partial<Rule>) => { setRule((r) => ({ ...r, ...patch })); setError(""); };
  const setStep = (i: number, a: Action) => set({ actions: rule.actions.map((x, j) => (j === i ? a : x)) });

  const chooseTrigger = (t: Trigger) => {
    // Keep the steps that still make sense; start with a sensible first step otherwise.
    const kept = rule.actions.filter((a) => ACTIONS_FOR[t].includes(a.type));
    set({ trigger: t, condition: {}, actions: kept.length ? kept : [{ type: "tag", value: "" }], name: rule.name || TRIGGERS[t].short });
    setPicking(false);
  };
  const addStep = (type: ActionType) => {
    set({ actions: [...rule.actions, { type, value: type === "stage" ? "customer" : "" }] });
    setAdding(false);
  };

  const needed = appsNeeded(rule);
  const apps = needed.map((id) => ({ id, ...props.plan[id], have: !!site?.installed.includes(id) }));
  const blocked = apps.filter((a) => !a.have && !a.included);
  const problems = workflowProblems(rule);
  const sentence = useMemo(() => describeWorkflow(rule), [rule]);
  const canAdd = ACTIONS_FOR[rule.trigger].filter((t) => t === "tag" || t === "webhook" || !rule.actions.some((a) => a.type === t));
  const rating = RATINGS.findIndex((r) => r.min === rule.condition.minRating && r.max === rule.condition.maxRating);

  const save = () => {
    if (!site) { setError("Create a website first: workflows run on a website."); return; }
    if (problems.length) { setError(problems[0]); return; }
    start(async () => {
      const r = await saveWorkflow(siteId, { ...rule, name: rule.name.trim() || TRIGGERS[rule.trigger].short }, props.isNew ? undefined : props.siteId);
      if (!r.ok) { setError(r.error); return; }
      router.push("/app/workflows");
      router.refresh();
    });
  };

  if (!props.sites.length) {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <p className="text-[16px] font-semibold">Make a website first</p>
        <p className="mt-2 text-[14px] text-ink-3">Workflows start when something happens on your website, like an enquiry or a booking. Create your website and come back.</p>
        <Link href="/app/website/new" className="mt-5 inline-flex h-10 items-center rounded-[10px] bg-ink px-4 text-sm font-medium text-on-ink">New website</Link>
      </Card>
    );
  }

  return (
    <div className="animate-fade-up">
      <Link href="/app/workflows" className="inline-flex items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink"><ArrowLeft className="size-4" />All workflows</Link>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Label htmlFor="wf-name" className="sr-only">Workflow name</Label>
          <input id="wf-name" value={rule.name} onChange={(e) => set({ name: e.target.value.slice(0, 80) })} placeholder="Name your workflow"
            className="w-full bg-transparent text-[1.6rem] font-semibold tracking-[-0.03em] outline-none placeholder:text-ink-3/60 sm:text-[1.75rem]" />
          <p className="text-[14px] text-ink-3">{props.isNew ? "Choose what starts it, then add the steps. It runs by itself from then on." : "Change anything, then save."}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* The flow, top to bottom */}
        <div>
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <Num n={1} />
              <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-3">When this happens</p>
            </div>
            {!picking ? (
              <button type="button" onClick={() => setPicking(true)} className="mt-4 flex w-full items-center gap-3 rounded-xl bg-soft p-3.5 text-start ring-1 ring-inset ring-line transition hover:ring-accent/40">
                {(() => { const I = TRIGGER_ICON[rule.trigger]; return <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent"><I className="size-5" /></span>; })()}
                <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{TRIGGERS[rule.trigger].label}</span><span className="block text-[12.5px] text-ink-3">{`From ${TRIGGERS[rule.trigger].app}`}</span></span>
                <span className="inline-flex items-center gap-1 text-[13px] font-medium text-accent">Change<ChevronDown className="size-4" /></span>
              </button>
            ) : (
              <ul className="mt-4 grid gap-2 sm:grid-cols-2" role="list">
                {TRIGGER_ORDER.map((t) => {
                  const I = TRIGGER_ICON[t];
                  const app = TRIGGER_APP[t];
                  const has = !app || site?.installed.includes(app);
                  return (
                    <li key={t}>
                      <button type="button" onClick={() => chooseTrigger(t)} aria-pressed={t === rule.trigger}
                        className={cn("flex h-full w-full items-start gap-3 rounded-xl p-3.5 text-start ring-1 ring-inset transition", t === rule.trigger ? "bg-accent-soft ring-accent/40" : "bg-panel ring-line hover:bg-soft")}>
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent"><I className="size-[18px]" /></span>
                        <span className="min-w-0">
                          <span className="block text-[14px] font-semibold leading-snug">{TRIGGERS[t].label}</span>
                          <span className="mt-0.5 block text-[12px] text-ink-3">{has ? `From ${TRIGGERS[t].app}` : `Adds ${TRIGGERS[t].app} to your website`}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {rule.trigger === "review" && !picking && (
              <div className="mt-4">
                <Label htmlFor="wf-rating">Only for reviews rated</Label>
                <Select id="wf-rating" className="mt-1.5" value={Math.max(0, rating)} onChange={(e) => { const r = RATINGS[Number(e.target.value)]; set({ condition: { ...(r.min ? { minRating: r.min } : {}), ...(r.max ? { maxRating: r.max } : {}) } }); }}>
                  {RATINGS.map((r, i) => <option key={r.label} value={i}>{r.label}</option>)}
                </Select>
              </div>
            )}
            {rule.trigger === "booking" && !picking && site && site.services.length > 0 && (
              <div className="mt-4">
                <Label htmlFor="wf-service">Only for</Label>
                <Select id="wf-service" className="mt-1.5" value={rule.condition.service ?? ""} onChange={(e) => set({ condition: e.target.value ? { service: e.target.value } : {} })}>
                  <option value="">Any service</option>
                  {site.services.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
              </div>
            )}
          </Card>

          {!picking && rule.actions.map((a, i) => {
            const I = STEP_ICON[a.type];
            return (
              <div key={i}>
                <Connector />
                <Card className="p-5">
                  <div className="flex items-center gap-3">
                    <Num n={i + 2} />
                    <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-3">{i === 0 ? "Then" : "And then"}</p>
                    <button type="button" onClick={() => set({ actions: rule.actions.filter((_, j) => j !== i) })} className="ms-auto flex size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-soft hover:text-ink" aria-label="Remove this step"><X className="size-4" /></button>
                  </div>
                  <div className="mt-3 flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-soft text-ink-2"><I className="size-5" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-semibold">{STEP_LABEL[a.type].title}</p>
                      <p className="text-[12.5px] text-ink-3">{STEP_LABEL[a.type].hint}</p>
                      {a.type === "tag" && (
                        <Input aria-label="Tag name" className="mt-3" value={a.value} maxLength={40} placeholder="For example: Lead, Fan, VIP" onChange={(e) => setStep(i, { ...a, value: e.target.value })} />
                      )}
                      {a.type === "stage" && (
                        <Select aria-label="Stage" className="mt-3" value={a.value} onChange={(e) => setStep(i, { ...a, value: e.target.value })}>
                          {Object.entries(STAGES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
                        </Select>
                      )}
                      {a.type === "webhook" && (
                        <>
                          <Input aria-label="Address to send to" className="mt-3" value={a.value} maxLength={500} placeholder="https://hooks.slack.com/services/…" onChange={(e) => setStep(i, { ...a, value: e.target.value.trim() })} />
                          <p className="mt-1.5 text-[12px] leading-relaxed text-ink-3">{`Paste the incoming webhook address from ${WEBHOOK_SERVICES.join(", ")}. The app shows it when you add an incoming webhook or a "Catch hook" trigger.`}</p>
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              </div>
            );
          })}

          {!picking && (
            <>
              <Connector />
              {!adding ? (
                <button type="button" onClick={() => setAdding(true)} disabled={rule.actions.length >= 10}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line-2 py-4 text-[14px] font-medium text-ink-2 transition hover:border-accent/50 hover:text-accent disabled:opacity-50">
                  <Plus className="size-4" />Add a step
                </button>
              ) : (
                <Card className="p-3">
                  <p className="px-2 pb-2 pt-1 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-3">Choose a step</p>
                  <ul className="grid gap-1.5 sm:grid-cols-2">
                    {canAdd.map((t) => {
                      const I = STEP_ICON[t];
                      return (
                        <li key={t}>
                          <button type="button" onClick={() => addStep(t)} className="flex w-full items-start gap-3 rounded-xl p-3 text-start transition hover:bg-soft">
                            <I className="mt-0.5 size-[18px] shrink-0 text-accent" />
                            <span><span className="block text-[14px] font-semibold">{STEP_LABEL[t].title}</span><span className="block text-[12.5px] text-ink-3">{STEP_LABEL[t].hint}</span></span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <button type="button" onClick={() => setAdding(false)} className="mt-1 w-full rounded-lg py-2 text-[13px] text-ink-3 hover:bg-soft">Cancel</button>
                </Card>
              )}
            </>
          )}
        </div>

        {/* Summary and save */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          <Card className="p-5">
            <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-accent"><Sparkles className="size-3.5" />In plain English</p>
            <p className="mt-2 text-[15px] leading-relaxed">{sentence}</p>

            {props.sites.length > 1 && (
              <div className="mt-5">
                <Label htmlFor="wf-site">Runs on</Label>
                <Select id="wf-site" className="mt-1.5" value={siteId} onChange={(e) => { setSiteId(e.target.value); setError(""); }}>
                  {props.sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </div>
            )}

            <div className="mt-5">
              <p className="text-[13px] font-semibold">Apps it uses</p>
              <ul className="mt-2 space-y-1.5 text-[13px]">
                {apps.map((a) => (
                  <li key={a.id} className="flex items-center gap-2">
                    {a.have ? <Check className="size-4 text-good" /> : <Plus className={cn("size-4", a.included ? "text-accent" : "text-warn")} />}
                    <span className="flex-1">{a.name}</span>
                    <span className={cn("text-[12px]", a.have ? "text-ink-3" : a.included ? "text-accent" : "text-warn")}>{a.have ? "Ready" : a.included ? "Added when you save" : `${a.from} plan`}</span>
                  </li>
                ))}
              </ul>
            </div>

            {blocked.length > 0 && (
              <p className="mt-4 rounded-xl bg-warn-soft px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
                {`Needs the ${blocked[0].from} plan: ${blocked.map((a) => a.name).join(", ")}. `}
                <Link href="/app/billing" className="font-semibold text-accent underline underline-offset-2">See plans</Link>
                {POINTS_ON && <>{" or "}<Link href="/app/rewards" className="font-semibold text-accent underline underline-offset-2">unlock it with Work Office Points</Link></>}.
              </p>
            )}
            {error && <p role="alert" className="mt-4 rounded-xl bg-bad-soft px-3.5 py-3 text-[13px] text-bad">{error}</p>}

            <Button className="mt-5 w-full" size="lg" onClick={save} disabled={saving || picking || blocked.length > 0}>
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}{props.isNew ? "Save and switch on" : "Save changes"}
            </Button>
            <p className="mt-3 text-[12px] leading-relaxed text-ink-3">Runs on your published website from the next time it happens. You can switch it off at any time.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

