"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ArrowLeft, Banknote, CalendarCheck, Check, CircleCheck, Copy, ExternalLink, Eye, Mail, MessageCircle, MessageSquareText, Pencil,
  Plus, ReceiptText, Send, Settings2, Share2, Trash2, X,
} from "lucide-react";
import { Badge, Card, Input, Label, Textarea } from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  STATUS_INFO, addDays, canTakeDeposit, canWhatsApp, depositFor, itemsTotal, money, parsePence, quoteMessage, quoteRef, smsQuoteLink,
  ukToday, validEmail, whatsAppQuoteLink, type QuoteItem, type QuoteSettings,
} from "@/lib/apps/quotes";
import { deleteQuote, emailQuote, markQuoteSent, saveQuote, setQuoteStatus, type QuoteRow } from "@/app/actions/quotes";
import { InstalledApp, SaveBar, useAppSettings, type TabDef } from "./InstalledApp";

type Tab = "quotes" | "setup";
type Draft = { id?: string; customerName: string; customerPhone: string; customerEmail: string; title: string; items: { label: string; qty: string; price: string }[]; notes: string; depositPence: number; depositPercent: number | null; validDays: number };

const TONE = { muted: "neutral", blue: "accent", amber: "warn", green: "good", red: "bad" } as const;
const STEPS: { key: keyof QuoteRow; label: string }[] = [
  { key: "sent_at", label: "Sent" }, { key: "viewed_at", label: "Opened" }, { key: "accepted_at", label: "Accepted" },
  { key: "deposit_paid_at", label: "Deposit paid" }, { key: "confirmed_at", label: "Confirmed" },
];
const when = (iso: string | null) => iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";
const longDate = (iso: string | null) => iso ? new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";

/** Quotes: write one, send it by WhatsApp, text or email, then take the deposit and confirm the job. */
export function QuotesApp(props: {
  siteId: string; siteName: string; enabled: boolean; editable: boolean; published: boolean; installed: string[];
  initial: QuoteSettings; quotes: QuoteRow[]; services: string[]; emailReady: boolean; origin: string; business: string;
}) {
  const { siteId, editable } = props;
  const s = useAppSettings("quotes", siteId, props.initial);
  const [tab, setTab] = useState<Tab>("quotes");
  const [quotes, setQuotes] = useState(props.quotes);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const open = quotes.find((q) => q.id === openId) ?? null;
  const upsert = (q: QuoteRow) => setQuotes((all) => [q, ...all.filter((x) => x.id !== q.id)].sort((a, b) => b.created_at.localeCompare(a.created_at)));

  const waiting = quotes.filter((q) => q.status === "sent" || q.status === "viewed");
  const toBook = quotes.filter((q) => q.status === "accepted" || q.status === "deposit_paid");
  const won = quotes.filter((q) => ["accepted", "deposit_paid", "confirmed", "completed"].includes(q.status));
  const tabs: TabDef<Tab>[] = [{ id: "quotes", label: "Quotes", icon: ReceiptText, count: quotes.length }, { id: "setup", label: "Deposits & details", icon: Settings2 }];

  const blank = (): Draft => ({ customerName: "", customerPhone: "", customerEmail: "", title: "", items: [{ label: "", qty: "1", price: "" }], notes: "", depositPence: 0, depositPercent: s.settings.depositPercent, validDays: s.settings.validDays });

  return (
    <InstalledApp appId="quotes" siteId={siteId} siteName={props.siteName} enabled={props.enabled} editable={editable} published={props.published}
      installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={s.notice}
      removeText="Your quotes stay saved, and links you've sent still open.">
      {tab === "quotes" ? (
        draft ? (
          <QuoteBuilder draft={draft} setDraft={setDraft} services={props.services} editable={editable} siteId={siteId} settings={s.settings}
            onSaved={(q) => { upsert(q); setDraft(null); setOpenId(q.id); }} onCancel={() => setDraft(null)} />
        ) : open ? (
          <QuoteDetail q={open} origin={props.origin} business={props.business} emailReady={props.emailReady} editable={editable} settings={s.settings}
            onBack={() => setOpenId(null)} onChange={upsert} onDeleted={() => { setQuotes((a) => a.filter((x) => x.id !== open.id)); setOpenId(null); }}
            onEdit={() => setDraft(toDraft(open))} onSetup={() => setTab("setup")} />
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
              {[["Waiting for an answer", waiting.length], ["Accepted, to book in", toBook.length], ["Won", money(won.reduce((t, q) => t + q.total_pence, 0))]].map(([l, v]) => (
                <Card key={l as string} className="p-3.5 sm:p-5"><p className="text-[20px] font-bold tracking-[-0.02em] sm:text-[26px]">{v}</p><p className="mt-0.5 text-[11.5px] leading-tight text-ink-3 sm:text-[13px]">{l}</p></Card>
              ))}
            </div>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[17px] font-semibold tracking-[-0.01em]">Your quotes</h2>
              {editable && <button type="button" onClick={() => setDraft(blank())} className="btn-night inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-[14px] font-semibold text-white"><Plus className="size-4" />New quote</button>}
            </div>
            {!quotes.length ? (
              <Card className="flex flex-col items-center px-6 py-12 text-center">
                <span className="grid size-14 place-items-center rounded-2xl bg-[linear-gradient(135deg,#ccfbf1,#99f6e4)] text-[#0f766e]"><ReceiptText className="size-7" /></span>
                <p className="mt-4 text-[17px] font-semibold">Send your first quote</p>
                <p className="mt-1 max-w-sm text-[14px] leading-relaxed text-ink-3">Add the price, send it by WhatsApp, text or email, and your customer accepts it in one tap.</p>
                {editable && <button type="button" onClick={() => setDraft(blank())} className="btn-night mt-5 inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-[14px] font-semibold text-white"><Plus className="size-4" />New quote</button>}
              </Card>
            ) : (
              <ul className="space-y-2.5">
                {quotes.map((q) => {
                  const info = STATUS_INFO[q.status];
                  return (
                    <li key={q.id}>
                      <button type="button" onClick={() => setOpenId(q.id)} className="flex w-full items-center gap-3.5 rounded-2xl bg-panel p-4 text-start shadow-card ring-1 ring-line transition hover:-translate-y-px hover:shadow-lift">
                        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-[15px] font-bold text-ink-2">{q.customer_name.slice(0, 1).toUpperCase()}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-semibold">{q.customer_name}</span>
                          <span className="block truncate text-[13px] text-ink-3">{q.title || q.items[0]?.label} · {quoteRef(q.number)}</span>
                        </span>
                        <span className="shrink-0 text-end">
                          <span className="block text-[15px] font-semibold">{money(q.total_pence)}</span>
                          <Badge tone={TONE[info.tone]} className="mt-1">{info.label}</Badge>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )
      ) : (
        <SetupTab s={s} editable={editable} />
      )}
    </InstalledApp>
  );
}

function toDraft(q: QuoteRow): Draft {
  return {
    id: q.id, customerName: q.customer_name, customerPhone: q.customer_phone, customerEmail: q.customer_email, title: q.title, notes: q.notes,
    items: q.items.map((i) => ({ label: i.label, qty: String(i.qty), price: (i.pricePence / 100).toFixed(2).replace(/\.00$/, "") })),
    depositPence: q.deposit_pence, depositPercent: null,
    validDays: q.valid_until ? Math.max(1, Math.round((new Date(`${q.valid_until}T12:00:00Z`).getTime() - new Date(`${ukToday()}T12:00:00Z`).getTime()) / 864e5)) : 30,
  };
}

/* ------------------------------------------------------------------ builder */

function QuoteBuilder({ draft, setDraft, services, editable, siteId, settings, onSaved, onCancel }: {
  draft: Draft; setDraft: (d: Draft) => void; services: string[]; editable: boolean; siteId: string; settings: QuoteSettings;
  onSaved: (q: QuoteRow) => void; onCancel: () => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const items: QuoteItem[] = draft.items.map((i) => ({ label: i.label.trim(), qty: Math.max(1, Math.round(Number(i.qty) || 1)), pricePence: parsePence(i.price) })).filter((i) => i.label);
  const total = itemsTotal(items);
  const deposit = draft.depositPercent === null ? Math.min(draft.depositPence, total) : depositFor(total, draft.depositPercent);
  const set = (p: Partial<Draft>) => setDraft({ ...draft, ...p });
  const setItem = (k: number, p: Partial<Draft["items"][number]>) => set({ items: draft.items.map((x, i) => (i === k ? { ...x, ...p } : x)) });
  const unused = services.filter((sv) => !draft.items.some((i) => i.label.toLowerCase() === sv.toLowerCase())).slice(0, 6);
  const save = () => start(async () => {
    setError("");
    const r = await saveQuote(siteId, { ...draft, items, depositPence: deposit, validUntil: addDays(ukToday(), draft.validDays) });
    if (!r.ok) return setError(r.error);
    onSaved(r.quote);
  });

  return (
    <fieldset disabled={!editable || pending} className="mx-auto max-w-2xl space-y-4">
      <button type="button" onClick={onCancel} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-3.5" />All quotes</button>
      <h2 className="text-[22px] font-bold tracking-[-0.02em]">{draft.id ? "Change quote" : "New quote"}</h2>

      <Card className="space-y-4 p-5">
        <p className="text-[13px] font-semibold text-ink-2">Who&apos;s it for?</p>
        <div><Label htmlFor="q-name">Customer name</Label><Input id="q-name" autoFocus value={draft.customerName} onChange={(e) => set({ customerName: e.target.value })} placeholder="Sarah Jones" maxLength={120} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="q-phone">Mobile <span className="font-normal text-ink-3">(for WhatsApp or a text)</span></Label><Input id="q-phone" inputMode="tel" value={draft.customerPhone} onChange={(e) => set({ customerPhone: e.target.value })} placeholder="07700 900123" maxLength={40} /></div>
          <div><Label htmlFor="q-email">Email <span className="font-normal text-ink-3">(optional)</span></Label><Input id="q-email" type="email" inputMode="email" value={draft.customerEmail} onChange={(e) => set({ customerEmail: e.target.value })} placeholder="sarah@example.com" maxLength={254} /></div>
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <div><Label htmlFor="q-title">What&apos;s the job?</Label><Input id="q-title" value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder="Full colour and cut" maxLength={120} /></div>
        <div>
          <p className="mb-2 text-[13px] font-medium text-ink-2">Price breakdown</p>
          <ul className="space-y-2">
            {draft.items.map((it, k) => (
              <li key={k} className="grid grid-cols-[3.5rem_1fr_2rem] items-center gap-2 rounded-xl max-sm:bg-soft/60 max-sm:p-2 sm:grid-cols-[1fr_3.5rem_6rem_2rem]">
                <Input aria-label="What it's for" className="max-sm:col-span-3" value={it.label} onChange={(e) => setItem(k, { label: e.target.value })} placeholder={k ? "Another item" : "Labour, materials, a service…"} maxLength={160} />
                <Input aria-label="How many" inputMode="numeric" value={it.qty} onChange={(e) => setItem(k, { qty: e.target.value.replace(/\D/g, "").slice(0, 4) })} className="text-center" />
                <div className="relative"><span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[14px] text-ink-3">£</span>
                  <Input aria-label="Price each" inputMode="decimal" value={it.price} onChange={(e) => setItem(k, { price: e.target.value.replace(/[^\d.]/g, "").slice(0, 10) })} placeholder="0" className="ps-7" /></div>
                <button type="button" aria-label="Remove" disabled={draft.items.length === 1} onClick={() => set({ items: draft.items.filter((_, i) => i !== k) })} className="grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-soft hover:text-bad disabled:opacity-30"><X className="size-4" /></button>
              </li>
            ))}
          </ul>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <button type="button" onClick={() => set({ items: [...draft.items, { label: "", qty: "1", price: "" }] })} className="inline-flex h-8 items-center gap-1 rounded-full bg-soft px-3 text-[12.5px] font-semibold text-ink-2 hover:text-ink"><Plus className="size-3.5" />Add a line</button>
            {unused.map((sv) => (
              <button key={sv} type="button" onClick={() => set({ items: [...draft.items.filter((i) => i.label.trim() || i.price), { label: sv, qty: "1", price: "" }] })} className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-[12.5px] font-medium text-ink-3 ring-1 ring-line hover:text-ink"><Plus className="size-3" />{sv}</button>
            ))}
          </div>
        </div>
        <div className="flex items-baseline justify-between border-t border-line pt-3"><span className="text-[14px] font-medium text-ink-2">Total</span><span className="text-[24px] font-bold tracking-[-0.02em]">{money(total)}</span></div>
      </Card>

      <Card className="space-y-4 p-5">
        <div>
          <p className="text-[13px] font-medium text-ink-2">Deposit to book</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[0, 10, 25, 50].map((p) => (
              <button key={p} type="button" onClick={() => set({ depositPercent: p })} className={cn("h-9 rounded-full px-3.5 text-[13px] font-semibold ring-1 transition", draft.depositPercent === p ? "bg-ink text-white ring-ink" : "text-ink-2 ring-line hover:ring-ink/30")}>{p ? `${p}%` : "None"}</button>
            ))}
            <div className="relative w-28"><span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[13px] text-ink-3">£</span>
              <Input aria-label="Deposit amount" inputMode="decimal" value={draft.depositPercent === null ? (draft.depositPence / 100 || "").toString() : ""} placeholder={draft.depositPercent === null ? "0" : "Other"}
                onChange={(e) => set({ depositPercent: null, depositPence: parsePence(e.target.value.replace(/[^\d.]/g, "")) })} className="h-9 ps-7 text-[13px]" /></div>
          </div>
          <p className="mt-2 text-[12.5px] text-ink-3">
            {deposit ? <>They&apos;ll be asked for <strong className="text-ink-2">{money(deposit)}</strong> when they accept. </> : "No deposit: they just accept. "}
            {deposit > 0 && !canTakeDeposit(settings) && <span className="text-warn">Add your payment link or bank details in Deposits &amp; details so they can pay.</span>}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="q-valid">Open for</Label>
            <select id="q-valid" value={draft.validDays} onChange={(e) => set({ validDays: Number(e.target.value) })} className="h-11 w-full rounded-xl border border-line-2 bg-panel px-3 text-sm">
              {[7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>{d} days</option>)}
              {![7, 14, 30, 60, 90].includes(draft.validDays) && <option value={draft.validDays}>{draft.validDays} days</option>}
            </select></div>
        </div>
        <div><Label htmlFor="q-notes">Notes for the customer <span className="font-normal text-ink-3">(optional)</span></Label>
          <Textarea id="q-notes" rows={3} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="What's included, how long it takes, anything to bring…" maxLength={3000} /></div>
      </Card>

      {error && <p role="alert" className="rounded-xl bg-bad-soft px-4 py-3 text-[13.5px] text-bad">{error}</p>}
      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 flex gap-2 rounded-2xl bg-panel/90 p-2 shadow-pop ring-1 ring-line backdrop-blur lg:bottom-4">
        <button type="button" onClick={onCancel} className="h-12 rounded-xl px-4 text-[14px] font-semibold text-ink-2 hover:bg-soft">Cancel</button>
        <button type="button" onClick={save} disabled={pending || !draft.customerName.trim() || !items.length} className="btn-night flex h-12 flex-1 items-center justify-center gap-2 rounded-xl text-[15px] font-semibold text-white disabled:opacity-50">
          {pending ? "Saving…" : <>{draft.id ? "Save changes" : "Next: send it"}<Send className="size-4" /></>}
        </button>
      </div>
    </fieldset>
  );
}

/* ------------------------------------------------------------------ one quote */

function QuoteDetail({ q, origin, business, emailReady, editable, settings, onBack, onChange, onDeleted, onEdit, onSetup }: {
  q: QuoteRow; origin: string; business: string; emailReady: boolean; editable: boolean; settings: QuoteSettings;
  onBack: () => void; onChange: (q: QuoteRow) => void; onDeleted: () => void; onEdit: () => void; onSetup: () => void;
}) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [jobDate, setJobDate] = useState("");
  const link = `${origin}/q/${q.token}`;
  const message = useMemo(() => quoteMessage({ customerName: q.customer_name, title: q.title, totalPence: q.total_pence, depositPence: q.deposit_pence, number: q.number }, business, link), [q, business, link]);
  const info = STATUS_INFO[q.status];
  const answered = !["draft", "sent", "viewed"].includes(q.status);
  const run = (fn: () => Promise<{ ok: true; quote: QuoteRow } | { ok: false; error: string }>, ok?: string) => start(async () => {
    const r = await fn();
    if (!r.ok) return setNote(r.error);
    onChange(r.quote); setNote(ok ?? "");
  });
  const sent = (via: string) => { if (editable) run(() => markQuoteSent(q.id, via)); };
  const first = q.customer_name.split(" ")[0];
  const confirmMsg = `Hi ${first}, you're booked in with ${business}${q.job_date ? ` for ${longDate(q.job_date)}` : ""}. ${q.deposit_paid_at ? "Thanks for your deposit. " : ""}See you then!`;

  const sendBtn = "flex h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl text-[13px] font-semibold transition active:scale-[.98] disabled:opacity-40";
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-3.5" />All quotes</button>

      <Card className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[12.5px] font-medium text-ink-3">{quoteRef(q.number)} · {when(q.created_at)}</p>
            <h2 className="truncate text-[21px] font-bold tracking-[-0.02em]">{q.customer_name}</h2>
            {q.title && <p className="truncate text-[14px] text-ink-2">{q.title}</p>}
          </div>
          <div className="text-end"><p className="text-[24px] font-bold tracking-[-0.02em]">{money(q.total_pence)}</p>{q.deposit_pence > 0 && <p className="text-[12.5px] text-ink-3">Deposit {money(q.deposit_pence)}</p>}</div>
        </div>
        <ol className="mt-5 flex items-center">
          {STEPS.filter((st) => st.key !== "deposit_paid_at" || q.deposit_pence > 0).map((st, i, all) => {
            const at = q[st.key] as string | null;
            return (
              <li key={st.label} className="flex flex-1 items-center last:flex-none">
                <span className="flex flex-col items-center gap-1">
                  <span className={cn("grid size-7 place-items-center rounded-full text-white", at ? "bg-[#0d9488]" : "bg-ink/10")}>{at ? <Check className="size-4" strokeWidth={3} /> : <span className="size-1.5 rounded-full bg-ink/25" />}</span>
                  <span className={cn("whitespace-nowrap text-[10.5px] font-medium", at ? "text-ink-2" : "text-ink-3")}>{st.label}</span>
                </span>
                {i < all.length - 1 && <span className={cn("mx-1 mb-4 h-0.5 flex-1 rounded-full", (q[all[i + 1].key] as string | null) ? "bg-[#0d9488]" : "bg-ink/10")} />}
              </li>
            );
          })}
        </ol>
        {q.status === "declined" && <p className="mt-4 rounded-xl bg-bad-soft px-3.5 py-2.5 text-[13.5px] text-bad">{first} declined this quote{q.customer_note ? `: “${q.customer_note}”` : "."}</p>}
        {(q.preferred_date || (q.customer_note && q.status !== "declined")) && (
          <div className="mt-4 space-y-1 rounded-xl bg-soft px-3.5 py-2.5 text-[13.5px]">
            {q.preferred_date && <p><span className="text-ink-3">Preferred date:</span> {q.preferred_date}</p>}
            {q.customer_note && q.status !== "declined" && <p><span className="text-ink-3">Their note:</span> {q.customer_note}</p>}
          </div>
        )}
      </Card>

      {!answered && (
        <Card className="p-5">
          <p className="text-[16px] font-semibold">{q.status === "draft" ? "Send it to " + first : "Send it again"}</p>
          <p className="mt-0.5 text-[13px] text-ink-3">{q.status === "draft" ? "Pick how. The message is written for you." : q.status === "viewed" ? `${first} opened it ${when(q.viewed_at)}.` : `Sent ${when(q.sent_at)}. You'll see when ${first} opens it.`}</p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <a href={canWhatsApp(q.customer_phone) ? whatsAppQuoteLink(q.customer_phone, message) : undefined} target="_blank" rel="noopener" onClick={() => sent("whatsapp")}
              aria-disabled={!canWhatsApp(q.customer_phone)} className={cn(sendBtn, "bg-[#25d366] text-white", !canWhatsApp(q.customer_phone) && "pointer-events-none opacity-40")}><MessageCircle className="size-5" />WhatsApp</a>
            <a href={q.customer_phone ? smsQuoteLink(q.customer_phone, message) : undefined} onClick={() => sent("text")}
              aria-disabled={!q.customer_phone} className={cn(sendBtn, "bg-accent text-white", !q.customer_phone && "pointer-events-none opacity-40")}><MessageSquareText className="size-5" />Text</a>
            {emailReady ? (
              <button type="button" disabled={!validEmail(q.customer_email) || pending || !editable} onClick={() => run(() => emailQuote(q.id), `Emailed to ${q.customer_email}.`)} className={cn(sendBtn, "bg-ink text-white")}><Mail className="size-5" />Email</button>
            ) : (
              <a href={validEmail(q.customer_email) ? `mailto:${q.customer_email}?subject=${encodeURIComponent(`Your quote from ${business}`)}&body=${encodeURIComponent(message)}` : undefined} onClick={() => sent("email")}
                aria-disabled={!validEmail(q.customer_email)} className={cn(sendBtn, "bg-ink text-white", !validEmail(q.customer_email) && "pointer-events-none opacity-40")}><Mail className="size-5" />Email</a>
            )}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" onClick={async () => { await navigator.clipboard.writeText(link).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1600); sent("link"); }}
              className="flex h-11 items-center justify-center gap-2 rounded-xl text-[13.5px] font-semibold ring-1 ring-line hover:bg-soft">{copied ? <><CircleCheck className="size-4 text-good" />Copied</> : <><Copy className="size-4" />Copy link</>}</button>
            <button type="button" onClick={async () => { if (navigator.share) { try { await navigator.share({ title: `Quote from ${business}`, text: message }); sent("link"); } catch { /* closed */ } } else { await navigator.clipboard.writeText(message).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1600); } }}
              className="flex h-11 items-center justify-center gap-2 rounded-xl text-[13.5px] font-semibold ring-1 ring-line hover:bg-soft"><Share2 className="size-4" />Share</button>
          </div>
          {!q.customer_phone && !validEmail(q.customer_email) && <p className="mt-3 text-[12.5px] text-ink-3">Add a mobile number or email to send it straight to {first}, or copy the link.</p>}
          <details className="mt-3 text-[13px]"><summary className="cursor-pointer font-medium text-ink-3 hover:text-ink">See the message</summary><p className="mt-2 whitespace-pre-line rounded-xl bg-soft p-3 text-ink-2">{message}</p></details>
        </Card>
      )}

      {editable && (q.status === "accepted" || q.status === "deposit_paid") && (
        <Card className="space-y-4 p-5">
          <p className="text-[16px] font-semibold">{first} said yes! Book it in</p>
          {q.status === "accepted" && q.deposit_pence > 0 && (
            <div className="flex items-center gap-3 rounded-xl bg-warn-soft/60 p-3.5">
              <Banknote className="size-5 shrink-0 text-warn" />
              <p className="flex-1 text-[13.5px]">Waiting for the {money(q.deposit_pence)} deposit. {canTakeDeposit(settings) ? `${first} has been shown how to pay.` : <button type="button" onClick={onSetup} className="font-semibold text-accent hover:underline">Add how customers pay</button>}</p>
              <button type="button" disabled={pending} onClick={() => run(() => setQuoteStatus(q.id, "deposit_paid"), "Deposit marked as paid.")} className="h-9 shrink-0 rounded-lg bg-ink px-3 text-[12.5px] font-semibold text-white">Mark paid</button>
            </div>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1"><Label htmlFor="q-job">Job date and time</Label><Input id="q-job" type="datetime-local" value={jobDate} onChange={(e) => setJobDate(e.target.value)} /></div>
            <button type="button" disabled={pending} onClick={() => run(() => setQuoteStatus(q.id, "confirmed", jobDate || undefined), "Job confirmed.")} className="btn-night inline-flex h-11 items-center gap-1.5 rounded-xl px-4 text-[14px] font-semibold text-white"><CalendarCheck className="size-4" />Confirm job</button>
          </div>
        </Card>
      )}

      {q.status === "confirmed" && (
        <Card className="space-y-3 p-5">
          <p className="text-[16px] font-semibold">Job confirmed{q.job_date ? ` for ${longDate(q.job_date)}` : ""}</p>
          <p className="text-[13px] text-ink-3">Let {first} know:</p>
          <div className="grid grid-cols-2 gap-2">
            <a href={canWhatsApp(q.customer_phone) ? whatsAppQuoteLink(q.customer_phone, confirmMsg) : undefined} target="_blank" rel="noopener" aria-disabled={!canWhatsApp(q.customer_phone)} className={cn("flex h-11 items-center justify-center gap-2 rounded-xl bg-[#25d366] text-[13.5px] font-semibold text-white", !canWhatsApp(q.customer_phone) && "pointer-events-none opacity-40")}><MessageCircle className="size-4" />WhatsApp</a>
            <a href={q.customer_phone ? smsQuoteLink(q.customer_phone, confirmMsg) : validEmail(q.customer_email) ? `mailto:${q.customer_email}?subject=${encodeURIComponent("You're booked in")}&body=${encodeURIComponent(confirmMsg)}` : undefined} className="flex h-11 items-center justify-center gap-2 rounded-xl text-[13.5px] font-semibold ring-1 ring-line hover:bg-soft"><MessageSquareText className="size-4" />{q.customer_phone ? "Text" : "Email"}</a>
          </div>
          {editable && <button type="button" disabled={pending} onClick={() => run(() => setQuoteStatus(q.id, "completed"), "Marked as done.")} className="h-10 w-full rounded-xl bg-soft text-[13.5px] font-semibold text-ink-2 hover:text-ink">Mark the job as done</button>}
        </Card>
      )}

      {note && <p role="status" className="rounded-xl bg-soft px-4 py-3 text-[13.5px] text-ink-2">{note}</p>}

      <Card className="p-5">
        <p className="text-[13px] font-semibold text-ink-2">What&apos;s on the quote</p>
        <ul className="mt-3 divide-y divide-line text-[14px]">
          {q.items.map((i, k) => <li key={k} className="flex justify-between gap-3 py-2"><span>{i.label}{i.qty > 1 && <span className="text-ink-3"> × {i.qty}</span>}</span><span className="font-medium">{money(i.qty * i.pricePence)}</span></li>)}
        </ul>
        {q.notes && <p className="mt-3 whitespace-pre-line text-[13.5px] text-ink-2">{q.notes}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {q.status !== "draft" && <a href={link} target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium ring-1 ring-line hover:bg-soft"><Eye className="size-3.5" />See what {first} sees<ExternalLink className="size-3 text-ink-3" /></a>}
          {editable && !answered && <button type="button" onClick={onEdit} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium ring-1 ring-line hover:bg-soft"><Pencil className="size-3.5" />Change</button>}
          {editable && !["declined", "completed", "cancelled"].includes(q.status) && q.status !== "draft" && <button type="button" disabled={pending} onClick={() => { if (confirm("Cancel this quote? The link stops accepting answers.")) run(() => setQuoteStatus(q.id, "cancelled"), "Quote cancelled."); }} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-ink-3 ring-1 ring-line hover:text-ink">Cancel quote</button>}
          {editable && <button type="button" disabled={pending} onClick={() => { if (confirm("Delete this quote for good?")) start(async () => { await deleteQuote(q.id); onDeleted(); }); }} className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-ink-3 hover:text-bad"><Trash2 className="size-3.5" />Delete</button>}
        </div>
      </Card>
      <p className="text-center text-[12px] text-ink-3">Status: <span className="font-medium">{info.label}</span></p>
    </div>
  );
}

/* ------------------------------------------------------------------ settings */

function SetupTab({ s, editable }: { s: ReturnType<typeof useAppSettings<QuoteSettings>>; editable: boolean }) {
  const v = s.settings;
  return (
    <fieldset disabled={!editable} className="mx-auto max-w-2xl space-y-4">
      <Card className="space-y-4 p-5">
        <div><p className="text-[16px] font-semibold">How customers pay a deposit</p>
          <p className="mt-0.5 text-[13px] text-ink-3">Shown the moment a customer accepts. Use either or both. Taking card payments inside Maxxe is coming soon.</p></div>
        <div><Label htmlFor="qs-link">Your payment link</Label><Input id="qs-link" inputMode="url" value={v.payLink} onChange={(e) => s.patch({ payLink: e.target.value })} placeholder="https://buy.stripe.com/… or a SumUp, PayPal or Monzo link" maxLength={400} /></div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><Label htmlFor="qs-an">Account name</Label><Input id="qs-an" value={v.accountName} onChange={(e) => s.patch({ accountName: e.target.value })} maxLength={80} /></div>
          <div><Label htmlFor="qs-sc">Sort code</Label><Input id="qs-sc" inputMode="numeric" value={v.sortCode} onChange={(e) => s.patch({ sortCode: e.target.value })} placeholder="12-34-56" maxLength={8} /></div>
          <div><Label htmlFor="qs-ac">Account number</Label><Input id="qs-ac" inputMode="numeric" value={v.accountNumber} onChange={(e) => s.patch({ accountNumber: e.target.value })} placeholder="12345678" maxLength={8} /></div>
        </div>
      </Card>
      <Card className="space-y-4 p-5">
        <p className="text-[16px] font-semibold">New quotes start with</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="qs-dep">Deposit (% of the total)</Label><Input id="qs-dep" inputMode="numeric" value={String(v.depositPercent)} onChange={(e) => s.patch({ depositPercent: Math.min(100, Number(e.target.value.replace(/\D/g, "")) || 0) })} /></div>
          <div><Label htmlFor="qs-days">Open for (days)</Label><Input id="qs-days" inputMode="numeric" value={String(v.validDays)} onChange={(e) => s.patch({ validDays: Math.min(365, Number(e.target.value.replace(/\D/g, "")) || 1) })} /></div>
        </div>
        <div><Label htmlFor="qs-terms">Terms shown on every quote <span className="font-normal text-ink-3">(optional)</span></Label>
          <Textarea id="qs-terms" rows={3} value={v.terms} onChange={(e) => s.patch({ terms: e.target.value })} placeholder="Deposits are refundable up to 48 hours before the job." maxLength={1500} /></div>
      </Card>
      <Card className="space-y-4 p-5">
        <p className="text-[16px] font-semibold">Your details on quotes</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="qs-ph">Phone</Label><Input id="qs-ph" inputMode="tel" value={v.phone} onChange={(e) => s.patch({ phone: e.target.value })} maxLength={40} /></div>
          <div><Label htmlFor="qs-em">Email (replies go here)</Label><Input id="qs-em" type="email" value={v.email} onChange={(e) => s.patch({ email: e.target.value })} maxLength={254} /></div>
        </div>
        <div><Label htmlFor="qs-no">Email me when a customer answers</Label><Input id="qs-no" type="email" value={v.notifyEmail} onChange={(e) => s.patch({ notifyEmail: e.target.value })} placeholder="you@example.com" maxLength={254} />
          <p className="mt-1.5 text-[12.5px] text-ink-3">You&apos;ll always see answers here too.</p></div>
      </Card>
      <SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} />
    </fieldset>
  );
}
