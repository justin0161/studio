"use client";

import { useMemo, type ReactNode } from "react";
import { Download, Plus, Printer, Trash2 } from "lucide-react";
import { buildPlan, EMPTY_PLAN, money, PLAN_CHANNELS, planNumbers, planText, type Money, type PlanInput } from "@/lib/tools/plan";
import { area, card, CopyButton, download, Field, field, ghostBtn, NextSteps, primaryBtn, useLocalState, useQueryParam } from "./ui";
import { industryById } from "@/lib/tools/industries";
import { industryPhrase } from "@/lib/tools/launch";

const STORAGE = "caspa-tool-plan";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-4 border-t border-black/[.08] pt-6 first:border-t-0 first:pt-0">
      <legend className="mb-4 flex items-center gap-2.5 text-[1.05rem] font-semibold"><span className="flex size-7 items-center justify-center rounded-full bg-[#151420] text-[13px] text-white">{n}</span>{title}</legend>
      {children}
    </fieldset>
  );
}

function Rows({ rows, onChange, currency, label }: { rows: Money[]; onChange: (r: Money[]) => void; currency: string; label: string }) {
  return (
    <div className="grid gap-2">
      <span className="text-[13.5px] font-semibold text-[#2b2938]">{label}</span>
      {rows.map((r, i) => (
        <div key={i} className="flex gap-2">
          <input aria-label="Item" className={field} value={r.item} placeholder="e.g. Equipment" onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, item: e.target.value } : x)))} maxLength={60} />
          <div className="relative w-36 shrink-0"><span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[#77748a]">{currency}</span><input aria-label="Amount" className={`${field} ps-7`} value={r.amount} inputMode="decimal" placeholder="0" onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, amount: e.target.value.replace(/[^0-9.]/g, "") } : x)))} /></div>
          <button type="button" aria-label="Remove this row" className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-[#77748a] hover:bg-black/[.06]" onClick={() => onChange(rows.length > 1 ? rows.filter((_, j) => j !== i) : [{ item: "", amount: "" }])}><Trash2 className="size-4" /></button>
        </div>
      ))}
      {rows.length < 15 && <button type="button" className="inline-flex w-fit items-center gap-1.5 text-[13.5px] font-semibold text-[#3a2fb4] hover:underline" onClick={() => onChange([...rows, { item: "", amount: "" }])}><Plus className="size-3.5" />Add a cost</button>}
    </div>
  );
}

export function PlanGenerator() {
  const [p, setP] = useLocalState<PlanInput>(STORAGE, EMPTY_PLAN, (v) => (v && typeof v === "object" ? { ...EMPTY_PLAN, ...(v as Partial<PlanInput>) } : null));
  const set = (x: Partial<PlanInput>) => setP((v) => ({ ...v, ...x }));
  useQueryParam("for", (id) => { if (industryById(id)) setP((v) => (v.offer.trim() ? v : { ...v, offer: `A ${industryPhrase(id)} business` })); });

  const plan = useMemo(() => buildPlan(p), [p]);
  const nums = useMemo(() => planNumbers(p), [p]);
  const filled = [p.name, p.offer, p.customers, p.problem, p.advantage, p.channels.length ? "y" : "", p.price, p.goal12].filter((x) => String(x).trim()).length;
  const file = (p.name.trim() || "business").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "business";
  const txt = (k: keyof PlanInput, label: string, ph: string, long = false, hint?: string) => (
    <Field label={label} hint={hint}>{long
      ? <textarea className={`${area} h-24`} value={String(p[k])} onChange={(e) => set({ [k]: e.target.value } as Partial<PlanInput>)} placeholder={ph} maxLength={600} />
      : <input className={field} value={String(p[k])} onChange={(e) => set({ [k]: e.target.value } as Partial<PlanInput>)} placeholder={ph} maxLength={120} />}</Field>
  );

  function print() {
    const w = window.open("", "_blank");
    if (!w) return;
    const html = plan.map((s) => `<h2>${esc(s.title)}</h2>${s.lines.length > 1 ? `<ul>${s.lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : `<p>${esc(s.lines[0])}</p>`}`).join("");
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(p.name || "Business")} plan</title><style>body{font:15px/1.6 Georgia,serif;max-width:720px;margin:48px auto;padding:0 24px;color:#151420}h1{font:700 30px/1.2 system-ui,sans-serif}h2{font:600 18px system-ui,sans-serif;margin-top:28px;border-bottom:1px solid #ddd;padding-bottom:4px}small{color:#666}</style></head><body><h1>${esc(p.name || "Business")} plan</h1>${html}<p><small>The figures are estimates from the business owner, not forecasts.</small></p><script>window.onload=function(){window.print()}</script></body></html>`);
    w.document.close();
  }

  return (
    <div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className={`${card} grid gap-6`}>
          <div className="flex items-center gap-3 text-[13px] text-[#77748a]">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[.08]"><div className="h-full rounded-full bg-[#16a34a] transition-all" style={{ width: `${(filled / 8) * 100}%` }} /></div>
            {`${filled} of 8 key answers`}
          </div>
          <Step n={1} title="The basics">
            <div className="grid gap-4 sm:grid-cols-2">
              {txt("name", "Business name", "e.g. Bright Clean")}
              {txt("place", "Where", "Town, area or \"online\"")}
            </div>
            {txt("offer", "What will you sell?", "e.g. Regular and deep home cleaning", true)}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Business structure"><select className={field} value={p.structure} onChange={(e) => set({ structure: e.target.value })}><option value="">Not sure yet</option><option>Sole trader</option><option>Partnership</option><option>Limited company</option><option>Social enterprise or charity</option></select></Field>
              {txt("start", "When will you start?", "e.g. March")}
            </div>
          </Step>
          <Step n={2} title="Customers">
            {txt("customers", "Who are your customers?", "e.g. Busy families and landlords within 5 miles", true)}
            {txt("problem", "What problem do you solve for them?", "e.g. No time to clean, and unreliable cleaners", true)}
            {txt("why", "Why will they choose you?", "e.g. Same cleaner every week, online booking, fixed prices", true)}
          </Step>
          <Step n={3} title="Competition">
            {txt("competitors", "Who else do customers use today?", "e.g. Two local cleaning firms, independent cleaners, doing it themselves", true)}
            {txt("advantage", "What's your advantage?", "e.g. Evening and weekend slots that others don't offer", true)}
          </Step>
          <Step n={4} title="Marketing">
            <div className="grid gap-2 sm:grid-cols-2">
              {PLAN_CHANNELS.map((ch) => (
                <label key={ch} className="flex items-center gap-2 text-[14px]"><input type="checkbox" className="size-4" checked={p.channels.includes(ch)} onChange={(e) => set({ channels: e.target.checked ? [...p.channels, ch] : p.channels.filter((x) => x !== ch) })} />{ch}</label>
              ))}
            </div>
            {txt("launch", "Launch plan or opening offer", "e.g. Half-price first clean for the first 20 customers", true)}
          </Step>
          <Step n={5} title="Running the business">
            {txt("workplace", "Where will you work?", "e.g. From home, travelling to customers")}
            {txt("suppliers", "Suppliers, equipment and tools", "e.g. Eco cleaning products, a small van, booking software")}
            {txt("team", "Who's involved?", "e.g. Just me at first, then one part-time cleaner")}
          </Step>
          <Step n={6} title="Money">
            <Field label="Currency"><select className={`${field} w-32`} value={p.currency} onChange={(e) => set({ currency: e.target.value as PlanInput["currency"] })}><option>£</option><option>$</option><option>€</option></select></Field>
            <Rows label="One-off start-up costs" rows={p.startup} currency={p.currency} onChange={(startup) => set({ startup })} />
            <Rows label="Monthly running costs" rows={p.monthly} currency={p.currency} onChange={(monthly) => set({ monthly })} />
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Average price per sale"><input className={field} inputMode="decimal" value={p.price} onChange={(e) => set({ price: e.target.value.replace(/[^0-9.]/g, "") })} placeholder="0" /></Field>
              <Field label="Cost to deliver each sale" hint="Materials, fees"><input className={field} inputMode="decimal" value={p.unitCost} onChange={(e) => set({ unitCost: e.target.value.replace(/[^0-9.]/g, "") })} placeholder="0" /></Field>
              <Field label="Sales per month" hint="Your own estimate"><input className={field} inputMode="numeric" value={p.sales} onChange={(e) => set({ sales: e.target.value.replace(/[^0-9]/g, "") })} placeholder="0" /></Field>
            </div>
          </Step>
          <Step n={7} title="Goals">
            {txt("goal3", "In 3 months", "e.g. 15 regular customers")}
            {txt("goal6", "In 6 months", "e.g. Hire a part-time cleaner")}
            {txt("goal12", "In 12 months", "e.g. 60 regular customers and a second area")}
          </Step>
          <p className="text-[12.5px] text-[#77748a]">Your answers are saved in this browser only, so you can come back later. Nothing is sent to us.</p>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
            {[
              ["Start-up costs", nums.startup ? money(nums.startup, p.currency) : "–"],
              ["Monthly costs", nums.monthly ? money(nums.monthly, p.currency) : "–"],
              ["Break-even", nums.breakEven !== null && nums.monthly ? `${nums.breakEven} sales/mo` : "–"],
              ["Monthly profit", nums.profit !== null ? money(nums.profit, p.currency) : "–"],
            ].map(([k, val]) => <div key={k} className="rounded-2xl bg-[#f6f5f2] p-3.5"><p className="text-[12px] font-medium text-[#77748a]">{k}</p><p className={`mt-0.5 text-[1.15rem] font-semibold tracking-[-0.02em] ${k === "Monthly profit" && nums.profit !== null && nums.profit < 0 ? "text-[#b91c1c]" : ""}`}>{val}</p></div>)}
          </div>
          <article className="mt-3 max-h-[70vh] overflow-y-auto rounded-[24px] border border-black/[.08] bg-white p-6 sm:p-8" aria-label="Your plan">
            <h2 className="font-serif text-[1.6rem] font-semibold leading-tight">{`${p.name.trim() || "Your business"} plan`}</h2>
            {plan.length ? plan.map((s) => (
              <section key={s.title} className="mt-5">
                <h3 className="border-b border-black/[.08] pb-1 text-[14px] font-semibold uppercase tracking-[0.08em] text-[#4a4658]">{s.title}</h3>
                {s.lines.length > 1 ? <ul className="mt-2 list-disc space-y-1 ps-5 font-serif text-[15px] leading-relaxed">{s.lines.map((l) => <li key={l}>{l}</li>)}</ul> : <p className="mt-2 font-serif text-[15px] leading-relaxed">{s.lines[0]}</p>}
              </section>
            )) : <p className="mt-4 text-[15px] text-[#77748a]">Answer the questions and your plan appears here as you type.</p>}
          </article>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={primaryBtn} disabled={!plan.length} onClick={print}><Printer className="size-4" />Print or save as PDF</button>
            <CopyButton text={planText(p, false)} what="Copy text" />
            <button type="button" className={ghostBtn} disabled={!plan.length} onClick={() => download(`${file}-business-plan.md`, planText(p))}><Download className="size-4" />Download</button>
          </div>
        </div>
      </div>

      <NextSteps
        title={p.name.trim() ? `Make ${p.name.trim()} real: get it online.` : "Make your plan real: get your business online."}
        text={"The first goal in most plans is getting found. Work Office App builds your website from your plan in about a minute, with enquiries and bookings ready to go. Already have a website? Connect it to track visitors and messages."}
        prompt={`A website for ${p.name.trim() || "my new business"}${p.offer.trim() ? `: ${p.offer.trim()}` : ""}${p.place.trim() ? ` in ${p.place.trim()}` : ""}${p.customers.trim() ? `, for ${p.customers.trim()}` : ""}.`}
      />
    </div>
  );
}
