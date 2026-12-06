"use client";

// Dashboards for the site-builder apps: Online Store, Directory, Property Listings, SaaS Kit,
// Events and Careers. Each pairs the shared ItemsManager with what's specific to that app.
import { useMemo, useState, useTransition, type ReactNode } from "react";
import {
  Briefcase, CalendarDays, Check, ChevronDown, CreditCard, Download, ExternalLink, FileText, House, Inbox, ListChecks, Mail, MapPinned, Megaphone,
  Package, Plus, Rocket, Settings2, ShoppingBag, Trash2, Truck, Users,
} from "lucide-react";
import { Alert, Badge, Button, Card, Input, Label, Select, Textarea } from "@/components/ui";
import { cn } from "@/lib/utils";
import { toCsv } from "@/lib/apps/contacts";
import {
  CURRENCIES, formatMoney, PAYMENT_DEFAULTS, type DirectorySettings, type EventSettings, type Item, type JobSettings, type Plan,
  type PropertySettings, type SaasSettings, type StoreSettings,
} from "@/lib/apps/collections";
import { cancelRsvp, removeFromWaitlist, setOrderStatus } from "@/app/actions/collections";
import { downloadCsv, Empty, fmtDate, InstalledApp, SaveBar, Switch, useAppSettings, type Notice, type TabDef } from "./InstalledApp";
import { ItemsManager, type ItemsCtx } from "./ItemsManager";

type Common = {
  siteId: string; siteName: string; enabled: boolean; editable: boolean; published: boolean; liveUrl: string; installed: string[];
  workspaceId: string; items: Item[]; clashes: string[];
};
export type OrderRow = {
  id: string; number: number; status: "new" | "paid" | "fulfilled" | "cancelled"; items: { id: string; title: string; choice: string | null; qty: number; price: number }[];
  currency: string; subtotal: number; shipping: number; total: number; shipping_method: string | null; payment_method: string | null;
  name: string; email: string; phone: string | null; address: string | null; note: string | null; created_at: string;
};
export type RsvpRow = { id: string; item_id: string; name: string; email: string; guests: number; status: "going" | "cancelled"; created_at: string };
export type WaitRow = { id: string; email: string; name: string | null; code: string; referrals: number; created_at: string };
export type LeadRow = { id: string; name: string | null; email: string | null; phone: string | null; message: string | null; data: Record<string, unknown>; read_at: string | null; created_at: string };

const fileName = (site: string, what: string) => `${site.replace(/[^\w-]+/g, "-").toLowerCase()}-${what}.csv`;
const ZONES = ["Europe/London", "Europe/Dublin", "Europe/Paris", "Europe/Berlin", "Europe/Madrid", "Europe/Amsterdam", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Toronto", "Australia/Sydney", "Australia/Melbourne", "Pacific/Auckland", "Asia/Dubai", "Asia/Singapore", "Asia/Kolkata", "Africa/Johannesburg"];

function useItems(initial: Item[]) {
  const [items, set] = useState(initial);
  return [items, (fn: (x: Item[]) => Item[]) => set(fn)] as const;
}
function itemsCtx(p: Common, extra: Partial<ItemsCtx> = {}): ItemsCtx {
  return { siteId: p.siteId, workspaceId: p.workspaceId, editable: p.editable, liveBase: p.liveUrl, published: p.published, ...extra };
}
function Clashes({ paths }: { paths: string[] }) {
  if (!paths.length) return null;
  return <Alert tone="warn" className="mb-5">You already have a page at {paths.map((x) => `/${x}`).join(", ")}, so that page shows instead of this app&apos;s. Rename or delete it in the editor to use the app&apos;s page.</Alert>;
}
function Section({ title, text, children, className }: { title: string; text?: string; children: ReactNode; className?: string }) {
  return (
    <Card className={cn("p-5 sm:p-6", className)}>
      <p className="text-[15px] font-semibold">{title}</p>
      {text && <p className="mt-0.5 text-[13px] text-ink-3">{text}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </Card>
  );
}
function Row({ label, children, help }: { label: string; children: ReactNode; help?: string }) {
  return <div><Label>{label}</Label>{children}{help && <p className="mt-1 text-[12px] text-ink-3">{help}</p>}</div>;
}
function Toggle({ label, text, checked, onChange, disabled }: { label: string; text?: string; checked: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <label className="flex items-start justify-between gap-4">
      <span><span className="block text-[13.5px] font-medium">{label}</span>{text && <span className="block text-[12.5px] text-ink-3">{text}</span>}</span>
      <Switch checked={checked} onChange={onChange} label={label} disabled={disabled} />
    </label>
  );
}
const lines = (v: string, max: number) => v.split("\n").slice(0, max);

/* ================================================================ Online Store */

type StoreTab = "products" | "orders" | "settings";
const ORDER_STATUS: Record<OrderRow["status"], { label: string; tone: "accent" | "good" | "neutral" | "bad" }> = {
  new: { label: "New", tone: "accent" }, paid: { label: "Paid", tone: "good" }, fulfilled: { label: "Sent / collected", tone: "neutral" }, cancelled: { label: "Cancelled", tone: "bad" },
};

export function StoreApp(props: Common & { initial: StoreSettings; orders: OrderRow[] }) {
  const s = useAppSettings("store", props.siteId, props.initial);
  const [items, setItems] = useItems(props.items);
  const [orders, setOrders] = useState(props.orders);
  const [tab, setTab] = useState<StoreTab>(props.items.length ? (props.orders.some((o) => o.status === "new") ? "orders" : "products") : "products");
  const [notice, setNotice] = useState<Notice>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | OrderRow["status"]>("all");
  const [, start] = useTransition();
  const st = s.settings;
  const newCount = orders.filter((o) => o.status === "new").length;
  const products = items.filter((i) => i.kind === "product");
  const bankNeedsDetails = st.payments.some((p) => p.id === "bank" && p.on && p.instructions.includes("(add them in the Store settings)"));
  const revenue = orders.filter((o) => o.status === "paid" || o.status === "fulfilled").reduce((a, o) => a + Number(o.total), 0);

  const steps = [
    { done: products.some((p) => p.status === "published"), text: "Add your first product and put it live", go: () => setTab("products") },
    { done: !bankNeedsDetails && st.shipping.length > 0, text: "Check delivery options and how customers pay", go: () => setTab("settings") },
    { done: props.published, text: "Publish your website", go: undefined },
  ];
  const changeStatus = (o: OrderRow, status: OrderRow["status"]) => {
    if (status === "cancelled" && !confirm(`Cancel order #${o.number}? Any stock is put back. This can't be undone.`)) return;
    start(async () => {
      const r = await setOrderStatus(props.siteId, o.id, status);
      if (!r.ok) return setNotice({ tone: "bad", text: r.error });
      setNotice(null);
      setOrders((x) => x.map((y) => (y.id === o.id ? { ...y, status } : y)));
    });
  };
  const exportCsv = () => downloadCsv(fileName(props.siteName, "orders"), toCsv([
    ["Order", "Date", "Status", "Name", "Email", "Phone", "Items", "Subtotal", "Delivery", "Total", "Currency", "Delivery method", "Payment", "Address", "Note"],
    ...orders.map((o) => [o.number, o.created_at.slice(0, 10), ORDER_STATUS[o.status].label, o.name, o.email, o.phone, o.items.map((l) => `${l.qty} x ${l.title}${l.choice ? ` (${l.choice})` : ""}`).join("; "),
      o.subtotal, o.shipping, o.total, o.currency, o.shipping_method, o.payment_method, o.address, o.note]),
  ]));
  const tabs: TabDef<StoreTab>[] = [
    { id: "products", label: "Products", icon: Package, count: products.length },
    { id: "orders", label: "Orders", icon: ShoppingBag, count: newCount },
    { id: "settings", label: "Delivery & payment", icon: Settings2 },
  ];
  const shown = orders.filter((o) => filter === "all" || o.status === filter);

  return (
    <InstalledApp appId="store" siteId={props.siteId} siteName={props.siteName} enabled={props.enabled} editable={props.editable} published={props.published}
      liveUrl={`${props.liveUrl}/shop`} installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={notice ?? s.notice}
      removeText="The shop disappears from your website. Your products and orders are kept, so you can reinstall it later."
      actions={tab === "orders" && orders.length > 0 ? <Button variant="secondary" onClick={exportCsv}><Download className="size-4" />Download CSV</Button> : undefined}>
      <Clashes paths={props.clashes} />
      {steps.some((x) => !x.done) && (
        <Card className="mb-5 p-5">
          <p className="text-[14px] font-semibold">Get your shop ready</p>
          <ol className="mt-3 space-y-2">
            {steps.map((x, i) => (
              <li key={i} className="flex items-center gap-3 text-[13.5px]">
                <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold", x.done ? "bg-good text-white" : "bg-soft text-ink-3")}>{x.done ? <Check className="size-3.5" /> : i + 1}</span>
                {x.go && !x.done ? <button onClick={x.go} className="font-medium text-accent hover:underline">{x.text}</button> : <span className={cn(x.done && "text-ink-3 line-through")}>{x.text}</span>}
              </li>
            ))}
          </ol>
        </Card>
      )}

      {tab === "products" && <ItemsManager kind="product" ctx={itemsCtx(props, { currency: st.currency })} items={items} setItems={setItems} onNotice={setNotice} />}

      {tab === "orders" && (
        orders.length === 0 ? <Empty icon={ShoppingBag} title="No orders yet" text="When someone checks out on your website, their order appears here and in Contacts, and you're sent the details by any Automations you've set up." /> : (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Card className="p-4"><p className="text-[12.5px] text-ink-3">Orders</p><p className="text-[1.5rem] font-semibold tabular-nums">{orders.length}</p></Card>
              <Card className="p-4"><p className="text-[12.5px] text-ink-3">Waiting for payment</p><p className="text-[1.5rem] font-semibold tabular-nums">{newCount}</p></Card>
              <Card className="p-4"><p className="text-[12.5px] text-ink-3">Paid (shown here)</p><p className="text-[1.5rem] font-semibold tabular-nums">{formatMoney(revenue, st.currency)}</p></Card>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["all", "new", "paid", "fulfilled", "cancelled"] as const).map((f) => (
                <button key={f} onClick={() => setFilter(f)} className={cn("h-8 rounded-full px-3 text-[12.5px] font-medium", filter === f ? "bg-ink text-on-ink" : "bg-panel text-ink-2 ring-1 ring-inset ring-line")}>
                  {f === "all" ? "All" : ORDER_STATUS[f].label} <span className="opacity-60">{f === "all" ? orders.length : orders.filter((o) => o.status === f).length}</span>
                </button>
              ))}
            </div>
            <Card className="divide-y divide-line overflow-hidden">
              {shown.map((o) => (
                <div key={o.id}>
                  <button onClick={() => setOpen(open === o.id ? null : o.id)} className="flex w-full items-center gap-3 px-4 py-3 text-start hover:bg-soft/60" aria-expanded={open === o.id}>
                    <span className="w-16 shrink-0 text-[13.5px] font-semibold tabular-nums">#{o.number}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium">{o.name}</span><span className="block truncate text-[12.5px] text-ink-3">{fmtDate(o.created_at, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {o.items.reduce((a, l) => a + l.qty, 0)} items · {o.payment_method}</span></span>
                    <span className="text-[14px] font-semibold tabular-nums">{formatMoney(Number(o.total), o.currency, { always2: true })}</span>
                    <Badge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</Badge>
                    <ChevronDown className={cn("size-4 text-ink-3 transition", open === o.id && "rotate-180")} />
                  </button>
                  {open === o.id && (
                    <div className="grid gap-5 bg-soft/40 px-4 py-4 sm:grid-cols-[1.4fr_1fr]">
                      <div>
                        <table className="w-full text-[13.5px]"><tbody>
                          {o.items.map((l, k) => <tr key={k} className="border-b border-line last:border-0"><td className="py-1.5">{l.qty} × {l.title}{l.choice && <span className="text-ink-3"> ({l.choice})</span>}</td><td className="py-1.5 text-end tabular-nums">{formatMoney(l.price * l.qty, o.currency, { always2: true })}</td></tr>)}
                          <tr><td className="pt-2 text-ink-3">{o.shipping_method ?? "Delivery"}</td><td className="pt-2 text-end tabular-nums text-ink-3">{Number(o.shipping) ? formatMoney(Number(o.shipping), o.currency, { always2: true }) : "Free"}</td></tr>
                          <tr className="font-semibold"><td className="pt-1">Total</td><td className="pt-1 text-end tabular-nums">{formatMoney(Number(o.total), o.currency, { always2: true })}</td></tr>
                        </tbody></table>
                        {o.note && <p className="mt-3 rounded-lg bg-panel px-3 py-2 text-[13px]"><strong>Note:</strong> {o.note}</p>}
                      </div>
                      <div className="space-y-2 text-[13.5px]">
                        <p><a href={`mailto:${o.email}?subject=${encodeURIComponent(`Your order #${o.number}`)}`} className="inline-flex items-center gap-1.5 font-medium text-accent hover:underline"><Mail className="size-3.5" />{o.email}</a></p>
                        {o.phone && <p>{o.phone}</p>}
                        {o.address && <p className="whitespace-pre-line text-ink-2">{o.address}</p>}
                        <p className="text-ink-3">Pays by: {o.payment_method}</p>
                        {props.editable && o.status !== "cancelled" && (
                          <div className="flex flex-wrap gap-1.5 pt-2">
                            {o.status === "new" && <Button size="sm" onClick={() => changeStatus(o, "paid")}><CreditCard className="size-4" />Mark paid</Button>}
                            {o.status !== "fulfilled" && <Button size="sm" variant={o.status === "paid" ? "primary" : "secondary"} onClick={() => changeStatus(o, "fulfilled")}><Truck className="size-4" />Mark sent / collected</Button>}
                            {o.status !== "new" && <Button size="sm" variant="secondary" onClick={() => changeStatus(o, "new")}>Back to new</Button>}
                            <Button size="sm" variant="secondary" className="text-bad" onClick={() => changeStatus(o, "cancelled")}>Cancel</Button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {shown.length === 0 && <p className="px-4 py-8 text-center text-[13.5px] text-ink-3">No orders here.</p>}
            </Card>
            <p className="text-[12.5px] text-ink-3">Payments aren&apos;t taken on the website: customers follow the instructions you set for the payment method they chose. Mark orders paid once the money arrives.</p>
          </div>
        )
      )}

      {tab === "settings" && (
        <fieldset disabled={!props.editable} className="grid gap-5 lg:grid-cols-2">
          <Section title="Shop" text="How the shop appears on your website.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Row label="Menu label"><Input value={st.navLabel} maxLength={24} onChange={(e) => s.patch({ navLabel: e.target.value })} /></Row>
              <Row label="Currency"><Select value={st.currency} onChange={(e) => s.patch({ currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Row>
            </div>
            <Row label="Introduction (optional)"><Textarea rows={2} maxLength={400} value={st.intro} onChange={(e) => s.patch({ intro: e.target.value })} /></Row>
            <Row label="Thank-you message" help="Shown when an order is placed, above how to pay."><Textarea rows={2} maxLength={400} value={st.thanks} onChange={(e) => s.patch({ thanks: e.target.value })} /></Row>
          </Section>
          <Section title="Delivery" text="The options customers choose from at checkout.">
            {st.shipping.map((x, i) => (
              <div key={i} className="rounded-xl border border-line p-3">
                <div className="grid grid-cols-[1fr_110px_auto] gap-2">
                  <Input aria-label="Name" value={x.name} maxLength={60} placeholder="Standard delivery" onChange={(e) => s.patch({ shipping: st.shipping.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)) })} />
                  <Input aria-label="Price" inputMode="decimal" value={String(x.price)} onChange={(e) => s.patch({ shipping: st.shipping.map((y, j) => (j === i ? { ...y, price: Number(e.target.value.replace(/[^\d.]/g, "")) || 0 } : y)) })} />
                  <button type="button" disabled={st.shipping.length <= 1} onClick={() => s.patch({ shipping: st.shipping.filter((_, j) => j !== i) })} className="rounded-lg px-2 text-ink-3 hover:text-bad disabled:opacity-30" aria-label="Remove option"><Trash2 className="size-4" /></button>
                </div>
                <Input className="mt-2" aria-label="Note" value={x.note} maxLength={120} placeholder="e.g. 2–3 working days" onChange={(e) => s.patch({ shipping: st.shipping.map((y, j) => (j === i ? { ...y, note: e.target.value } : y)) })} />
                <label className="mt-2 flex items-center gap-2 text-[12.5px] text-ink-2"><input type="checkbox" className="accent-[var(--accent)]" checked={x.address} onChange={() => s.patch({ shipping: st.shipping.map((y, j) => (j === i ? { ...y, address: !y.address } : y)) })} />Ask for a delivery address</label>
              </div>
            ))}
            {st.shipping.length < 8 && <Button variant="secondary" size="sm" onClick={() => s.patch({ shipping: [...st.shipping, { name: st.shipping.some((x) => x.name === "Collection") ? "" : "Collection", price: 0, note: "", address: false }] })}><Plus className="size-4" />Add an option</Button>}
            <Row label="Free delivery over (optional)" help="Leave empty to always charge delivery.">
              <Input inputMode="decimal" value={st.freeOver ?? ""} placeholder="e.g. 50" onChange={(e) => s.patch({ freeOver: Number(e.target.value.replace(/[^\d.]/g, "")) || null })} />
            </Row>
          </Section>
          <Section title="How customers pay" text="No card details are taken on your website. After ordering, customers see the instructions for the method they chose." className="lg:col-span-2">
            {bankNeedsDetails && <Alert tone="warn">Add your bank details to the bank transfer instructions before customers can use it.</Alert>}
            {st.payments.map((p, i) => (
              <div key={p.id} className="rounded-xl border border-line p-4">
                <Toggle label={PAYMENT_DEFAULTS[p.id].label.replace(/ \(.*\)$/, "")} checked={p.on} disabled={!props.editable}
                  onChange={() => s.patch({ payments: st.payments.map((y, j) => (j === i ? { ...y, on: !y.on } : y)) })} />
                {p.on && (
                  <div className="mt-3 grid gap-3">
                    <Row label="Shown at checkout as"><Input value={p.label} maxLength={80} onChange={(e) => s.patch({ payments: st.payments.map((y, j) => (j === i ? { ...y, label: e.target.value } : y)) })} /></Row>
                    <Row label="Instructions after ordering" help={p.id === "invoice" ? "Send a payment link from Stripe, PayPal, Square or your bank, then mark the order paid." : undefined}>
                      <Textarea rows={3} maxLength={1000} value={p.instructions} onChange={(e) => s.patch({ payments: st.payments.map((y, j) => (j === i ? { ...y, instructions: e.target.value } : y)) })} />
                    </Row>
                  </div>
                )}
              </div>
            ))}
          </Section>
          <div className="lg:col-span-2"><SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} /></div>
        </fieldset>
      )}
    </InstalledApp>
  );
}

/* ================================================================ Directory */

type DirTab = "listings" | "settings";
export function DirectoryApp(props: Common & { initial: DirectorySettings }) {
  const s = useAppSettings("directory", props.siteId, props.initial);
  const [items, setItems] = useItems(props.items);
  const [tab, setTab] = useState<DirTab>("listings");
  const [notice, setNotice] = useState<Notice>(null);
  const st = s.settings;
  const pending = items.filter((i) => i.status === "pending").length;
  const tabs: TabDef<DirTab>[] = [{ id: "listings", label: "Listings", icon: MapPinned, count: pending || items.length }, { id: "settings", label: "Settings", icon: Settings2 }];
  return (
    <InstalledApp appId="directory" siteId={props.siteId} siteName={props.siteName} enabled={props.enabled} editable={props.editable} published={props.published}
      liveUrl={`${props.liveUrl}/directory`} installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={notice ?? s.notice}
      removeText="The directory disappears from your website. Your listings are kept, so you can reinstall it later.">
      <Clashes paths={props.clashes} />
      {pending > 0 && tab === "listings" && <Alert className="mb-4">{pending} {pending === 1 ? "business is" : "businesses are"} waiting for you to approve {pending === 1 ? "its listing" : "their listings"}.</Alert>}
      {tab === "listings" && <ItemsManager kind="listing" ctx={itemsCtx(props, { categories: st.categories })} items={items} setItems={setItems} onNotice={setNotice} />}
      {tab === "settings" && (
        <fieldset disabled={!props.editable} className="grid gap-5 lg:grid-cols-2">
          <Section title="Directory page">
            <div className="grid gap-4 sm:grid-cols-2">
              <Row label="Menu label"><Input value={st.navLabel} maxLength={24} onChange={(e) => s.patch({ navLabel: e.target.value })} /></Row>
              <Row label="Heading"><Input value={st.title} maxLength={80} onChange={(e) => s.patch({ title: e.target.value })} /></Row>
            </div>
            <Row label="Introduction (optional)"><Textarea rows={3} maxLength={400} value={st.intro} onChange={(e) => s.patch({ intro: e.target.value })} /></Row>
            <Row label="Categories" help="One per line, in the order you want them. Visitors filter by these."><Textarea rows={6} value={st.categories.join("\n")} onChange={(e) => s.patch({ categories: lines(e.target.value, 40) })} placeholder={"Cafés\nShops\nTrades"} /></Row>
          </Section>
          <Section title="Let businesses add themselves" text="Adds an “Add your business” form. Nothing appears until you approve it.">
            <Toggle label="Take submissions" checked={st.submissions} onChange={() => s.patch({ submissions: !st.submissions })} disabled={!props.editable} />
            {st.submissions && <Row label="Text above the form"><Textarea rows={2} maxLength={300} value={st.submitIntro} onChange={(e) => s.patch({ submitIntro: e.target.value })} /></Row>}
          </Section>
          <div className="lg:col-span-2"><SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} /></div>
        </fieldset>
      )}
    </InstalledApp>
  );
}

/* ================================================================ enquiries shared by Properties and Careers */

function LeadList({ rows, empty, siteName, what, titleLabel }: { rows: LeadRow[]; empty: ReactNode; siteName: string; what: string; titleLabel: string }) {
  if (!rows.length) return <>{empty}</>;
  const exportCsv = () => downloadCsv(fileName(siteName, what), toCsv([
    ["Date", titleLabel, "Name", "Email", "Phone", "Details"],
    ...rows.map((r) => [r.created_at.slice(0, 10), String(r.data.title ?? ""), r.name, r.email, r.phone, r.message]),
  ]));
  return (
    <div className="space-y-3">
      <div className="flex justify-between gap-3"><p className="text-[13px] text-ink-3">These are also in your <a href="/app/leads" className="font-medium text-accent hover:underline">Enquiries</a> inbox and in Contacts.</p><Button variant="secondary" size="sm" onClick={exportCsv}><Download className="size-4" />CSV</Button></div>
      <Card className="divide-y divide-line">
        {rows.map((r) => {
          const extra = [typeof r.data.cv === "string" && ["CV", r.data.cv], typeof r.data.linkedin === "string" && ["LinkedIn", r.data.linkedin]].filter(Boolean) as [string, string][];
          const body = String(r.message ?? "").split("\n\n").filter((p, i) => i > 0 && !/^(CV|LinkedIn): /.test(p)).join("\n\n");
          return (
            <div key={r.id} className="px-4 py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[14px] font-semibold">{r.name} <span className="font-normal text-ink-3">· {String(r.data.title ?? "")}</span></p>
                <p className="text-[12.5px] text-ink-3">{fmtDate(r.created_at, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
                {r.email && <a href={`mailto:${r.email}`} className="text-accent hover:underline">{r.email}</a>}
                {r.phone && <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="text-ink-2">{r.phone}</a>}
                {r.data.request === "viewing" && <Badge tone="accent">Viewing</Badge>}{r.data.request === "question" && <Badge>Question</Badge>}
                {typeof r.data.when === "string" && <span className="text-ink-2">Prefers: {r.data.when}</span>}
                {extra.map(([k, v]) => <a key={k} href={v} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 font-medium text-accent hover:underline">{k}<ExternalLink className="size-3" /></a>)}
              </div>
              {body && <p className="mt-2 whitespace-pre-line text-[13.5px] text-ink-2">{body}</p>}
            </div>
          );
        })}
      </Card>
    </div>
  );
}

/* ================================================================ Property Listings */

type PropTab = "properties" | "enquiries" | "settings";
export function PropertiesApp(props: Common & { initial: PropertySettings; leads: LeadRow[] }) {
  const s = useAppSettings("properties", props.siteId, props.initial);
  const [items, setItems] = useItems(props.items);
  const [tab, setTab] = useState<PropTab>("properties");
  const [notice, setNotice] = useState<Notice>(null);
  const st = s.settings;
  const tabs: TabDef<PropTab>[] = [
    { id: "properties", label: "Properties", icon: House, count: items.length },
    { id: "enquiries", label: "Viewing requests", icon: Inbox, count: props.leads.filter((l) => !l.read_at).length },
    { id: "settings", label: "Settings", icon: Settings2 },
  ];
  return (
    <InstalledApp appId="properties" siteId={props.siteId} siteName={props.siteName} enabled={props.enabled} editable={props.editable} published={props.published}
      liveUrl={`${props.liveUrl}/properties`} installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={notice ?? s.notice}
      removeText="Property pages disappear from your website. Your properties and enquiries are kept, so you can reinstall it later.">
      <Clashes paths={props.clashes} />
      {tab === "properties" && <ItemsManager kind="property" ctx={itemsCtx(props, { currency: st.currency, areaUnit: st.areaUnit })} items={items} setItems={setItems} onNotice={setNotice} />}
      {tab === "enquiries" && <LeadList rows={props.leads} siteName={props.siteName} what="viewing-requests" titleLabel="Property"
        empty={<Empty icon={Inbox} title="No viewing requests yet" text="Every property page has a form to book a viewing or ask a question. Requests appear here, in Enquiries and in Contacts." />} />}
      {tab === "settings" && (
        <fieldset disabled={!props.editable} className="grid gap-5 lg:grid-cols-2">
          <Section title="Property pages">
            <div className="grid gap-4 sm:grid-cols-3">
              <Row label="Menu label"><Input value={st.navLabel} maxLength={24} onChange={(e) => s.patch({ navLabel: e.target.value })} /></Row>
              <Row label="Currency"><Select value={st.currency} onChange={(e) => s.patch({ currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Row>
              <Row label="Floor area in"><Select value={st.areaUnit} onChange={(e) => s.patch({ areaUnit: e.target.value === "sqm" ? "sqm" : "sqft" })}><option value="sqft">Square feet</option><option value="sqm">Square metres</option></Select></Row>
            </div>
            <Row label="Introduction (optional)"><Textarea rows={3} maxLength={400} value={st.intro} onChange={(e) => s.patch({ intro: e.target.value })} /></Row>
          </Section>
          <Section title="Mortgage calculator" text="Shown on properties for sale, clearly labelled as an estimate.">
            <Toggle label="Show the calculator" checked={st.mortgage} onChange={() => s.patch({ mortgage: !st.mortgage })} disabled={!props.editable} />
            {st.mortgage && (
              <div className="grid gap-4 sm:grid-cols-3">
                <Row label="Starting rate (%)"><Input type="number" step="0.1" min={0} max={20} value={st.rate} onChange={(e) => s.patch({ rate: Number(e.target.value) })} /></Row>
                <Row label="Deposit (%)"><Input type="number" min={0} max={100} value={st.deposit} onChange={(e) => s.patch({ deposit: Number(e.target.value) })} /></Row>
                <Row label="Term (years)"><Input type="number" min={1} max={40} value={st.term} onChange={(e) => s.patch({ term: Number(e.target.value) })} /></Row>
              </div>
            )}
          </Section>
          <div className="lg:col-span-2"><SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} /></div>
        </fieldset>
      )}
    </InstalledApp>
  );
}

/* ================================================================ SaaS Kit */

type SaasTab = "pricing" | "waitlist" | "roadmap" | "changelog";
const emptyPlan = (): Plan => ({ name: "", monthly: null, yearly: null, blurb: "", features: [], highlight: false, cta: "Get started", href: "#waitlist" });

export function SaasApp(props: Common & { initial: SaasSettings; waitlist: WaitRow[] }) {
  const s = useAppSettings("saas", props.siteId, props.initial);
  const [items, setItems] = useItems(props.items);
  const [wait, setWait] = useState(props.waitlist);
  const [tab, setTab] = useState<SaasTab>("pricing");
  const [notice, setNotice] = useState<Notice>(null);
  const [, start] = useTransition();
  const st = s.settings;
  const setPlan = (i: number, p: Partial<Plan>) => s.patch({ plans: st.plans.map((x, j) => (j === i ? { ...x, ...p } : p.highlight ? { ...x, highlight: false } : x)) });
  const pendingIdeas = items.filter((i) => i.kind === "roadmap" && i.status === "pending").length;

  // The same queue order visitors see: every referral moves someone up 3 places.
  const queue = useMemo(() => {
    const byJoin = [...wait].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
    return byJoin.map((w, i) => ({ w, score: i + 1 - 3 * w.referrals })).sort((a, b) => a.score - b.score || a.w.created_at.localeCompare(b.w.created_at)).map((x) => x.w);
  }, [wait]);
  const remove = (w: WaitRow) => confirm(`Remove ${w.email} from the waitlist?`) && start(async () => {
    const r = await removeFromWaitlist(props.siteId, w.id);
    if (!r.ok) return setNotice({ tone: "bad", text: r.error });
    setWait((x) => x.filter((y) => y.id !== w.id));
  });
  const exportCsv = () => downloadCsv(fileName(props.siteName, "waitlist"), toCsv([["Place", "Email", "Name", "Referrals", "Joined"], ...queue.map((w, i) => [i + 1, w.email, w.name, w.referrals, w.created_at.slice(0, 10)])]));

  const tabs: TabDef<SaasTab>[] = [
    { id: "pricing", label: "Pricing", icon: CreditCard },
    { id: "waitlist", label: "Waitlist", icon: Users, count: wait.length },
    { id: "roadmap", label: "Roadmap", icon: ListChecks, count: pendingIdeas },
    { id: "changelog", label: "Changelog", icon: Megaphone },
  ];
  const saveBar = <SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} />;
  return (
    <InstalledApp appId="saas" siteId={props.siteId} siteName={props.siteName} enabled={props.enabled} editable={props.editable} published={props.published}
      liveUrl={props.liveUrl} installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={notice ?? s.notice}
      removeText="Pricing, early access, roadmap and changelog pages disappear from your website. Your plans, waitlist and posts are kept."
      actions={tab === "waitlist" && wait.length > 0 ? <Button variant="secondary" onClick={exportCsv}><Download className="size-4" />Download CSV</Button> : undefined}>
      <Clashes paths={props.clashes} />

      {tab === "pricing" && (
        <fieldset disabled={!props.editable} className="space-y-5">
          <Section title="Pricing page" text={st.plans.length ? `At ${props.liveUrl.replace(/^https?:\/\//, "")}/pricing` : "Add a plan to create a /pricing page."}>
            <div className="grid gap-4 sm:grid-cols-3">
              <Row label="Menu label"><Input value={st.navLabel} maxLength={24} onChange={(e) => s.patch({ navLabel: e.target.value })} /></Row>
              <Row label="Currency"><Select value={st.currency} onChange={(e) => s.patch({ currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</Select></Row>
              <Row label="Yearly saving label (optional)"><Input value={st.yearlyNote} maxLength={40} placeholder="2 months free" onChange={(e) => s.patch({ yearlyNote: e.target.value })} /></Row>
            </div>
            <Row label="Heading"><Input value={st.pricingTitle} maxLength={80} onChange={(e) => s.patch({ pricingTitle: e.target.value })} /></Row>
            <Row label="Introduction (optional)"><Textarea rows={2} maxLength={300} value={st.pricingIntro} onChange={(e) => s.patch({ pricingIntro: e.target.value })} /></Row>
          </Section>
          <div className="grid gap-4 lg:grid-cols-2">
            {st.plans.map((p, i) => (
              <Card key={i} className={cn("space-y-3 p-5", p.highlight && "ring-2 ring-accent")}>
                <div className="flex items-center justify-between gap-2"><p className="text-[14px] font-semibold">Plan {i + 1}</p>
                  <button type="button" onClick={() => s.patch({ plans: st.plans.filter((_, j) => j !== i) })} className="rounded-lg p-1.5 text-ink-3 hover:text-bad" aria-label="Remove plan"><Trash2 className="size-4" /></button></div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Row label="Name"><Input value={p.name} maxLength={40} placeholder="Pro" onChange={(e) => setPlan(i, { name: e.target.value })} /></Row>
                  <Row label="Per month"><Input inputMode="decimal" value={p.monthly ?? ""} placeholder="Custom" onChange={(e) => setPlan(i, { monthly: e.target.value === "" ? null : Number(e.target.value.replace(/[^\d.]/g, "")) || 0 })} /></Row>
                  <Row label="Per year"><Input inputMode="decimal" value={p.yearly ?? ""} placeholder="Optional" onChange={(e) => setPlan(i, { yearly: e.target.value === "" ? null : Number(e.target.value.replace(/[^\d.]/g, "")) || 0 })} /></Row>
                </div>
                <Row label="One-line description"><Input value={p.blurb} maxLength={160} onChange={(e) => setPlan(i, { blurb: e.target.value })} /></Row>
                <Row label="What's included" help="One per line."><Textarea rows={4} value={p.features.join("\n")} onChange={(e) => setPlan(i, { features: lines(e.target.value, 15) })} /></Row>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Row label="Button text"><Input value={p.cta} maxLength={30} onChange={(e) => setPlan(i, { cta: e.target.value })} /></Row>
                  <Row label="Button goes to" help="#waitlist, a page like /contact, or a full https:// link (e.g. your app's sign-up or a payment link)."><Input value={p.href} maxLength={500} onChange={(e) => setPlan(i, { href: e.target.value })} /></Row>
                </div>
                <Toggle label="Highlight as most popular" checked={p.highlight} onChange={() => setPlan(i, { highlight: !p.highlight })} disabled={!props.editable} />
              </Card>
            ))}
            {st.plans.length < 4 && (
              <button type="button" onClick={() => s.patch({ plans: [...st.plans, emptyPlan()] })} className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line-2 text-[13.5px] font-medium text-ink-3 hover:border-ink-3 hover:text-ink">
                <Plus className="size-5" />Add a plan
              </button>
            )}
          </div>
          {st.plans.some((p) => !p.name.trim()) && <p className="text-[12.5px] text-ink-3">Plans without a name aren&apos;t saved.</p>}
          {saveBar}
        </fieldset>
      )}

      {tab === "waitlist" && (
        <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
          <div>
            {wait.length === 0 ? <Empty icon={Rocket} title="No one on the waitlist yet" text="Share your early access page. Each person gets their own link, and every friend who joins moves them 3 places up." /> : (
              <Card className="divide-y divide-line">
                {queue.map((w, i) => (
                  <div key={w.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="w-10 text-[13px] font-semibold tabular-nums text-ink-3">#{i + 1}</span>
                    <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-medium">{w.email}</p><p className="text-[12.5px] text-ink-3">{w.name ? `${w.name} · ` : ""}Joined {fmtDate(w.created_at)}{w.referrals ? ` · ${w.referrals} referred` : ""}</p></div>
                    {props.editable && <button onClick={() => remove(w)} className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-bad" aria-label={`Remove ${w.email}`}><Trash2 className="size-4" /></button>}
                  </div>
                ))}
              </Card>
            )}
          </div>
          <fieldset disabled={!props.editable}>
            <Section title="Early access page" text={`At ${props.liveUrl.replace(/^https?:\/\//, "")}/early-access`}>
              <Toggle label="Waitlist open" checked={st.waitlist.on} onChange={() => s.patch({ waitlist: { ...st.waitlist, on: !st.waitlist.on } })} disabled={!props.editable} />
              <Row label="Headline"><Input value={st.waitlist.headline} maxLength={80} onChange={(e) => s.patch({ waitlist: { ...st.waitlist, headline: e.target.value } })} /></Row>
              <Row label="Text"><Textarea rows={3} maxLength={300} value={st.waitlist.text} onChange={(e) => s.patch({ waitlist: { ...st.waitlist, text: e.target.value } })} /></Row>
              <Row label="Button"><Input value={st.waitlist.button} maxLength={30} onChange={(e) => s.patch({ waitlist: { ...st.waitlist, button: e.target.value } })} /></Row>
            </Section>
            {saveBar}
          </fieldset>
        </div>
      )}

      {tab === "roadmap" && (
        <div className="space-y-5">
          <fieldset disabled={!props.editable}>
            <Card className="grid gap-4 p-5 sm:grid-cols-2">
              <Toggle label="Show the roadmap" text="A public /roadmap page where people vote." checked={st.roadmap.on} onChange={() => s.patch({ roadmap: { ...st.roadmap, on: !st.roadmap.on } })} disabled={!props.editable} />
              <Toggle label="Let visitors suggest ideas" text="Suggestions wait for your approval." checked={st.roadmap.ideas} onChange={() => s.patch({ roadmap: { ...st.roadmap, ideas: !st.roadmap.ideas } })} disabled={!props.editable || !st.roadmap.on} />
            </Card>
            {saveBar}
          </fieldset>
          <ItemsManager kind="roadmap" ctx={itemsCtx(props)} items={items} setItems={setItems} onNotice={setNotice} addLabel="Add to roadmap" />
        </div>
      )}

      {tab === "changelog" && (
        <div className="space-y-5">
          <fieldset disabled={!props.editable}>
            <Card className="p-5"><Toggle label="Show the changelog" text="A public /changelog page, with a page for each update." checked={st.changelog.on} onChange={() => s.patch({ changelog: { on: !st.changelog.on } })} disabled={!props.editable} /></Card>
            {saveBar}
          </fieldset>
          <ItemsManager kind="changelog" ctx={itemsCtx(props)} items={items} setItems={setItems} onNotice={setNotice} addLabel="Write an update" />
        </div>
      )}
    </InstalledApp>
  );
}

/* ================================================================ Events */

type EvTab = "events" | "attendees" | "settings";
export function EventsApp(props: Common & { initial: EventSettings; rsvps: RsvpRow[] }) {
  const s = useAppSettings("events", props.siteId, props.initial);
  const [items, setItems] = useItems(props.items);
  const [rsvps, setRsvps] = useState(props.rsvps);
  const [tab, setTab] = useState<EvTab>("events");
  const [notice, setNotice] = useState<Notice>(null);
  const [event, setEvent] = useState<string>("");
  const [, start] = useTransition();
  const st = s.settings;
  const title = (id: string) => String(items.find((i) => i.id === id)?.data.title ?? "Deleted event");
  const shown = rsvps.filter((r) => !event || r.item_id === event);
  const going = shown.filter((r) => r.status === "going");
  const cancel = (r: RsvpRow) => confirm(`Cancel ${r.name}'s RSVP? Their ${r.guests === 1 ? "place is" : "places are"} freed up.`) && start(async () => {
    const res = await cancelRsvp(props.siteId, r.id);
    if (!res.ok) return setNotice({ tone: "bad", text: res.error });
    setRsvps((x) => x.map((y) => (y.id === r.id ? { ...y, status: "cancelled" } : y)));
    setItems((x) => x.map((i) => (i.id === r.item_id ? { ...i, taken: Math.max(0, i.taken - r.guests) } : i)));
  });
  const exportCsv = () => downloadCsv(fileName(props.siteName, "attendees"), toCsv([["Event", "Name", "Email", "Places", "Status", "Replied"], ...shown.map((r) => [title(r.item_id), r.name, r.email, r.guests, r.status, r.created_at.slice(0, 10)])]));
  const tabs: TabDef<EvTab>[] = [
    { id: "events", label: "Events", icon: CalendarDays, count: items.length },
    { id: "attendees", label: "Attendees", icon: Users, count: rsvps.filter((r) => r.status === "going").length },
    { id: "settings", label: "Settings", icon: Settings2 },
  ];
  return (
    <InstalledApp appId="events" siteId={props.siteId} siteName={props.siteName} enabled={props.enabled} editable={props.editable} published={props.published}
      liveUrl={`${props.liveUrl}/events`} installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={notice ?? s.notice}
      removeText="Event pages disappear from your website. Your events and attendee lists are kept, so you can reinstall it later."
      actions={tab === "attendees" && shown.length > 0 ? <Button variant="secondary" onClick={exportCsv}><Download className="size-4" />Download CSV</Button> : undefined}>
      <Clashes paths={props.clashes} />
      {tab === "events" && <ItemsManager kind="event" ctx={itemsCtx(props, { timezone: st.timezone })} items={items} setItems={setItems} onNotice={setNotice} />}
      {tab === "attendees" && (
        rsvps.length === 0 ? <Empty icon={Users} title="No RSVPs yet" text="When people RSVP on your website they appear here, with how many places they need." /> : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Select value={event} onChange={(e) => setEvent(e.target.value)} className="w-auto" aria-label="Event">
                <option value="">All events</option>{items.map((i) => <option key={i.id} value={i.id}>{String(i.data.title)}</option>)}
              </Select>
              <p className="text-[13px] text-ink-3"><strong className="text-ink">{going.reduce((a, r) => a + r.guests, 0)}</strong> places taken by <strong className="text-ink">{going.length}</strong> {going.length === 1 ? "person" : "people"}</p>
            </div>
            <Card className="divide-y divide-line">
              {shown.map((r) => (
                <div key={r.id} className={cn("flex items-center gap-3 px-4 py-3", r.status === "cancelled" && "opacity-55")}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium">{r.name} {r.guests > 1 && <span className="text-ink-3">+{r.guests - 1}</span>}</p>
                    <p className="truncate text-[12.5px] text-ink-3"><a href={`mailto:${r.email}`} className="hover:underline">{r.email}</a>{!event && ` · ${title(r.item_id)}`} · {fmtDate(r.created_at)}</p>
                  </div>
                  {r.status === "cancelled" ? <Badge>Cancelled</Badge> : props.editable && <Button size="sm" variant="secondary" onClick={() => cancel(r)}>Cancel</Button>}
                </div>
              ))}
            </Card>
          </div>
        )
      )}
      {tab === "settings" && (
        <fieldset disabled={!props.editable} className="max-w-2xl">
          <Section title="Events page">
            <div className="grid gap-4 sm:grid-cols-2">
              <Row label="Menu label"><Input value={st.navLabel} maxLength={24} onChange={(e) => s.patch({ navLabel: e.target.value })} /></Row>
              <Row label="Time zone" help="Event times are entered and shown in this zone."><Select value={st.timezone} onChange={(e) => s.patch({ timezone: e.target.value })}>{[...new Set([st.timezone, ...ZONES])].map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}</Select></Row>
            </div>
            <Row label="Introduction (optional)"><Textarea rows={3} maxLength={400} value={st.intro} onChange={(e) => s.patch({ intro: e.target.value })} /></Row>
          </Section>
          <SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} />
        </fieldset>
      )}
    </InstalledApp>
  );
}

/* ================================================================ Careers */

type JobTab = "jobs" | "applications" | "settings";
export function JobsApp(props: Common & { initial: JobSettings; leads: LeadRow[] }) {
  const s = useAppSettings("jobs", props.siteId, props.initial);
  const [items, setItems] = useItems(props.items);
  const [tab, setTab] = useState<JobTab>("jobs");
  const [notice, setNotice] = useState<Notice>(null);
  const st = s.settings;
  const tabs: TabDef<JobTab>[] = [
    { id: "jobs", label: "Jobs", icon: Briefcase, count: items.length },
    { id: "applications", label: "Applications", icon: FileText, count: props.leads.filter((l) => !l.read_at).length },
    { id: "settings", label: "Settings", icon: Settings2 },
  ];
  return (
    <InstalledApp appId="jobs" siteId={props.siteId} siteName={props.siteName} enabled={props.enabled} editable={props.editable} published={props.published}
      liveUrl={`${props.liveUrl}/careers`} installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={notice ?? s.notice}
      removeText="The careers page disappears from your website. Your jobs and applications are kept, so you can reinstall it later.">
      <Clashes paths={props.clashes} />
      {tab === "jobs" && <ItemsManager kind="job" ctx={itemsCtx(props)} items={items} setItems={setItems} onNotice={setNotice} />}
      {tab === "applications" && <LeadList rows={props.leads} siteName={props.siteName} what="applications" titleLabel="Job"
        empty={<Empty icon={FileText} title="No applications yet" text="Each job page has an application form. Candidates share a link to their CV or LinkedIn, and applications appear here, in Enquiries and in Contacts." />} />}
      {tab === "settings" && (
        <fieldset disabled={!props.editable} className="max-w-2xl">
          <Section title="Careers page">
            <Row label="Menu label"><Input value={st.navLabel} maxLength={24} onChange={(e) => s.patch({ navLabel: e.target.value })} /></Row>
            <Row label="Introduction (optional)"><Textarea rows={3} maxLength={600} value={st.intro} onChange={(e) => s.patch({ intro: e.target.value })} /></Row>
            <Row label="Why work with you (optional)" help="One reason per line. Only write things that are true for your team."><Textarea rows={5} value={st.why.join("\n")} onChange={(e) => s.patch({ why: lines(e.target.value, 8) })} /></Row>
          </Section>
          <SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} />
        </fieldset>
      )}
    </InstalledApp>
  );
}

