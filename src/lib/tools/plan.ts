/** The free business plan generator: turns the visitor's answers into a one-page plan with simple sums. */

export type Money = { item: string; amount: string };
export type PlanInput = {
  name: string;
  offer: string;
  place: string;
  structure: string;
  start: string;
  customers: string;
  problem: string;
  why: string;
  competitors: string;
  advantage: string;
  channels: string[];
  launch: string;
  workplace: string;
  suppliers: string;
  team: string;
  startup: Money[];
  monthly: Money[];
  price: string;
  unitCost: string;
  sales: string;
  goal3: string;
  goal6: string;
  goal12: string;
  currency: "£" | "$" | "€";
};

export const PLAN_CHANNELS = ["A website", "Google Business Profile", "Social media", "Word of mouth and referrals", "Local flyers and noticeboards", "Markets and events", "Partnerships with other businesses", "Email newsletter", "Online marketplaces", "Paid adverts"];

export const EMPTY_PLAN: PlanInput = {
  name: "", offer: "", place: "", structure: "", start: "", customers: "", problem: "", why: "", competitors: "", advantage: "", channels: ["A website", "Google Business Profile"],
  launch: "", workplace: "", suppliers: "", team: "", startup: [{ item: "", amount: "" }], monthly: [{ item: "", amount: "" }], price: "", unitCost: "", sales: "", goal3: "", goal6: "", goal12: "", currency: "£",
};

const num = (s: string) => { const n = Number(String(s).replace(/[^0-9.]/g, "")); return Number.isFinite(n) ? n : 0; };

export type PlanNumbers = { startup: number; monthly: number; margin: number; breakEven: number | null; profit: number | null; payback: number | null };

export function planNumbers(p: PlanInput): PlanNumbers {
  const startup = p.startup.reduce((s, m) => s + num(m.amount), 0);
  const monthly = p.monthly.reduce((s, m) => s + num(m.amount), 0);
  const price = num(p.price);
  const margin = price - num(p.unitCost);
  const sales = num(p.sales);
  const breakEven = margin > 0 ? Math.ceil(monthly / margin) : null;
  const profit = price > 0 && sales > 0 ? sales * margin - monthly : null;
  const payback = profit && profit > 0 && startup > 0 ? Math.ceil(startup / profit) : null;
  return { startup, monthly, margin, breakEven, profit, payback };
}

export const money = (n: number, c: string) => `${n < 0 ? "-" : ""}${c}${Math.abs(n).toLocaleString("en-GB", { maximumFractionDigits: 2 })}`;

export type PlanSection = { title: string; lines: string[] };

/** The written plan, as sections. Only uses what the visitor wrote; empty answers are left out. */
export function buildPlan(p: PlanInput): PlanSection[] {
  const n = planNumbers(p);
  const c = p.currency;
  const name = p.name.trim() || "The business";
  const s: PlanSection[] = [];
  const t = (x: string) => x.trim();
  const add = (title: string, lines: (string | false | undefined)[]) => { const l = lines.filter((x): x is string => !!x && !!x.trim()); if (l.length) s.push({ title, lines: l }); };

  add("Summary", [
    t(p.offer) && `${name} ${/^(will|is|sells|offers|makes|provides)\b/i.test(t(p.offer)) ? "" : "offers "}${t(p.offer).replace(/\.$/, "").replace(/^[A-Z](?=[a-z])/, (x) => x.toLowerCase())}${t(p.place) ? ` in ${t(p.place)}` : ""}.`,
    t(p.customers) && `Our customers are ${t(p.customers).replace(/\.$/, "")}.`,
    t(p.advantage) && `We'll stand out because ${t(p.advantage).replace(/\.$/, "")}.`,
    t(p.start) && `Planned start: ${t(p.start)}.`,
    t(p.structure) && `Business structure: ${t(p.structure)}.`,
  ]);
  add("The problem we solve", [t(p.problem), t(p.why) && `Why customers will choose us: ${t(p.why)}`]);
  add("Competition", [
    t(p.competitors) && `Main alternatives customers use today: ${t(p.competitors)}`,
    t(p.advantage) && `Our advantage: ${t(p.advantage)}`,
  ]);
  add("Marketing", [
    p.channels.length ? `How customers will find us: ${p.channels.join(", ")}.` : "",
    t(p.launch) && `Launch plan: ${t(p.launch)}`,
  ]);
  add("Operations", [
    t(p.workplace) && `Where we'll work: ${t(p.workplace)}`,
    t(p.suppliers) && `Suppliers, equipment and tools: ${t(p.suppliers)}`,
    t(p.team) && `People: ${t(p.team)}`,
  ]);
  const costLines = (rows: Money[]) => { const named = rows.filter((m) => m.item.trim() && num(m.amount)); return named.length ? ` (${named.map((m) => `${m.item.trim()}: ${money(num(m.amount), c)}`).join("; ")})` : ""; };
  add("Money", [
    n.startup ? `Start-up costs: ${money(n.startup, c)}${costLines(p.startup)}.` : "",
    n.monthly ? `Monthly running costs: ${money(n.monthly, c)}${costLines(p.monthly)}.` : "",
    num(p.price) ? `Average price per sale: ${money(num(p.price), c)}${num(p.unitCost) ? `, costing ${money(num(p.unitCost), c)} to deliver, leaving ${money(n.margin, c)} per sale` : ""}.` : "",
    n.breakEven !== null && n.monthly ? `To cover monthly costs we need about ${n.breakEven} sales a month (our break-even point).` : "",
    n.profit !== null ? `At ${num(p.sales)} sales a month (our own estimate), the business would make about ${money(n.profit, c)} a month before tax.` : "",
    n.payback ? `At that rate, start-up costs would be paid back in about ${n.payback} month${n.payback === 1 ? "" : "s"}.` : "",
  ]);
  add("Goals", [t(p.goal3) && `In 3 months: ${t(p.goal3)}`, t(p.goal6) && `In 6 months: ${t(p.goal6)}`, t(p.goal12) && `In 12 months: ${t(p.goal12)}`]);
  return s;
}

export function planText(p: PlanInput, markdown = true): string {
  const title = `${p.name.trim() || "Business"} plan`;
  const body = buildPlan(p).map((sec) => `${markdown ? "## " : ""}${sec.title}\n\n${sec.lines.map((l) => (markdown && sec.lines.length > 1 ? `- ${l}` : l)).join("\n")}`).join("\n\n");
  return `${markdown ? "# " : ""}${title}\n\n${body}\n\nThe figures above are estimates from the business owner, not forecasts.\n`;
}
