// Monthly or yearly prices, switched with plain radio buttons and CSS, so it works without JavaScript.
// Wrap the switch and the prices in an element with the class "group/bill".
import { cn } from "@/lib/utils";
import { freeMonths, planPrice, yearlyPrice, type PricedPlan } from "@/lib/pricing";

export function BillingPeriodSwitch({ id, dark, bestSaving }: { id: string; dark?: boolean; bestSaving: number }) {
  const opt = cn("cursor-pointer rounded-full px-4 py-2 text-[14px] font-semibold transition",
    dark ? "text-white/70 has-[:checked]:bg-white has-[:checked]:text-[#151420]" : "text-ink-3 has-[:checked]:bg-white has-[:checked]:text-ink has-[:checked]:shadow-card");
  return (
    <fieldset className={cn("inline-flex items-center gap-1 rounded-full p-1", dark ? "bg-white/10" : "bg-black/[.05]")}>
      <legend className="sr-only">Billing period</legend>
      <label className={opt}><input type="radio" name={`${id}-period`} value="monthly" defaultChecked className="sr-only" />Monthly</label>
      <label className={opt}>
        <input type="radio" name={`${id}-period`} value="yearly" className="bill-yearly sr-only" />Yearly
        {bestSaving > 0 && <span className="ms-1.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">{bestSaving === 1 ? "1 month free" : `${bestSaving} months free`}</span>}
      </label>
    </fieldset>
  );
}

/** The price, and what it is per. Shows the yearly price when "Yearly" is chosen in the switch above. */
export function PlanPrice({ plan, className, unitClass, noteClass }: { plan: PricedPlan; className?: string; unitClass?: string; noteClass?: string }) {
  const yearly = yearlyPrice(plan);
  const months = freeMonths(plan);
  const monthly = (
    <>{planPrice(plan)}{!plan.custom_pricing && <span className={cn("ms-1 text-sm font-normal tracking-normal", unitClass)}>/month</span>}</>
  );
  if (!yearly) return <p className={className}>{monthly}</p>;
  return (
    <>
      <p className={cn(className, "group-has-[.bill-yearly:checked]/bill:hidden")}>{monthly}</p>
      <p className={cn(className, "hidden group-has-[.bill-yearly:checked]/bill:block")}>
        {yearly}<span className={cn("ms-1 text-sm font-normal tracking-normal", unitClass)}>/year</span>
      </p>
      <p className={cn("mt-2 text-[13px] group-has-[.bill-yearly:checked]/bill:hidden", noteClass)}>
        {months === 1 ? `or ${yearly} a year, 1 month free` : months > 1 ? `or ${yearly} a year, ${months} months free` : `or ${yearly} a year`}
      </p>
      <p className={cn("mt-2 hidden text-[13px] group-has-[.bill-yearly:checked]/bill:block", noteClass)}>
        {months === 1 ? "Billed yearly, 1 month free" : months > 1 ? `Billed yearly, ${months} months free` : "Billed yearly"}
      </p>
    </>
  );
}
