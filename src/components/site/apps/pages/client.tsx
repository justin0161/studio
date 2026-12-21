"use client";

// The interactive parts of app pages on published websites: photo galleries, the shop basket
// and checkout, and the forms visitors fill in. All styled from the website's theme.
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { formatMoney, monthlyRepayment, type Plan, type StoreSettings } from "@/lib/apps/collections";
import { BTN_GHOST, BTN_PRIMARY, FIELD, LABEL, RADIUS, DISPLAY } from "./kit";

async function post(url: string, body: unknown) {
  try {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: res.ok, json };
  } catch {
    return { ok: false, json: { error: "You seem to be offline. Please check your connection and try again." } as Record<string, unknown> };
  }
}

/** Hidden field bots fill in and people never see. */
const Honeypot = () => (
  <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
    <label>Company website<input name="company_website" tabIndex={-1} autoComplete="off" /></label>
  </div>
);
const botFilled = (form: HTMLFormElement) => Boolean((form.elements.namedItem("company_website") as HTMLInputElement | null)?.value);

function Field({ label, children, hint, optional }: { label: string; children: ReactNode; hint?: string; optional?: boolean }) {
  return (
    <label className="block">
      <span className={LABEL}>{label}{optional && <span className="font-normal text-[var(--s-muted)]"> (optional)</span>}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[13px] text-[var(--s-muted)]">{hint}</span>}
    </label>
  );
}

function Alert({ children, tone = "error" }: { children: ReactNode; tone?: "error" | "ok" }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`${RADIUS} px-4 py-3 text-[14.5px] font-medium ${tone === "error" ? "bg-[#fef2f2] text-[#991b1b]" : "bg-[#f0fdf4] text-[#166534]"}`}>{children}</p>
  );
}

function Done({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div role="status" className={`${RADIUS} border border-[var(--s-border)] bg-[var(--s-surface)] p-6 text-center`}>
      <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-[var(--s-primary)] text-[var(--s-on-primary)]">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
      </span>
      <p className={`${DISPLAY} text-[1.35rem]`}>{title}</p>
      {children && <div className="mt-2 text-[15px] leading-relaxed text-[var(--s-muted)]">{children}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- gallery */

export function Gallery({ images, alt, ratio = "aspect-[4/3]" }: { images: string[]; alt: string; ratio?: string }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const count = images.length;
  const go = useCallback((d: number) => setI((x) => (x + d + count) % count), [count]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, go]);
  if (!count) return <div aria-hidden className={`${ratio} ${RADIUS} bg-[linear-gradient(135deg,var(--s-surface),color-mix(in_srgb,var(--s-primary)_22%,var(--s-surface)))]`} />;
  const arrow = (d: number, cls: string) => (
    <button type="button" onClick={(e) => { e.stopPropagation(); go(d); }} aria-label={d > 0 ? "Next photo" : "Previous photo"}
      className={`absolute top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#111] shadow-lg transition hover:bg-white ${cls}`}>
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d={d > 0 ? "m9 5 7 7-7 7" : "m15 5-7 7 7 7"} /></svg>
    </button>
  );
  return (
    <div>
      <div className={`relative overflow-hidden ${RADIUS} bg-[var(--s-surface)] ${ratio}`}>
        <button type="button" onClick={() => setOpen(true)} className="absolute inset-0 cursor-zoom-in" aria-label={`Open photo ${i + 1} of ${count} full screen`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[i]} alt={i === 0 ? alt : `${alt}, photo ${i + 1}`} className="size-full object-cover" />
        </button>
        {count > 1 && <>{arrow(-1, "left-3")}{arrow(1, "right-3")}<span className="absolute bottom-3 right-3 rounded-full bg-black/65 px-2.5 py-1 text-[12.5px] font-semibold text-white">{i + 1} / {count}</span></>}
      </div>
      {count > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((src, k) => (
            <button type="button" key={src + k} onClick={() => setI(k)} aria-label={`Show photo ${k + 1}`} aria-current={k === i ? "true" : undefined}
              className={`relative size-16 shrink-0 overflow-hidden rounded-[max(calc(var(--s-radius)*0.5),6px)] ring-2 ring-offset-2 ring-offset-[var(--s-bg)] transition @3xl:size-20 ${k === i ? "ring-[var(--s-primary)]" : "ring-transparent opacity-70 hover:opacity-100"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
      {open && (
        <div role="dialog" aria-modal="true" aria-label={alt} className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-4" onClick={() => setOpen(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[i]} alt={alt} className="max-h-full max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
          {count > 1 && <>{arrow(-1, "left-4")}{arrow(1, "right-4")}</>}
          <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
          <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-sm text-white/75">{i + 1} / {count}</p>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- basket */

export type CartLine = { key: string; id: string; slug: string; title: string; price: number; image: string; choice: string; qty: number; max: number | null };
const cartKey = (slug: string) => `caspa-cart:${slug}`;
const EMPTY: CartLine[] = [];
const cache = new Map<string, { raw: string | null; lines: CartLine[] }>();

function readCart(slug: string): CartLine[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(cartKey(slug)); } catch { return EMPTY; }
  const hit = cache.get(slug);
  if (hit && hit.raw === raw) return hit.lines;
  let lines: CartLine[] = EMPTY;
  try {
    const v = raw ? JSON.parse(raw) : [];
    if (Array.isArray(v)) lines = v.filter((l) => l && typeof l.id === "string" && typeof l.qty === "number" && l.qty > 0).slice(0, 50);
  } catch { /* a broken basket starts again empty */ }
  cache.set(slug, { raw, lines });
  return lines;
}
function writeCart(slug: string, lines: CartLine[]) {
  try { localStorage.setItem(cartKey(slug), JSON.stringify(lines)); } catch { /* private mode: the basket lasts for this page only */ }
  window.dispatchEvent(new Event("caspa-cart"));
}
function subscribe(cb: () => void) {
  window.addEventListener("caspa-cart", cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener("caspa-cart", cb); window.removeEventListener("storage", cb); };
}
function useCart(slug: string) {
  const lines = useSyncExternalStore(subscribe, () => readCart(slug), () => EMPTY);
  const set = useCallback((next: CartLine[]) => writeCart(slug, next), [slug]);
  return [lines, set] as const;
}
const openBasket = () => window.dispatchEvent(new Event("caspa-cart-open"));

export function AddToCart({ slug, product, currency, choices, choicesLabel, stock }: {
  slug: string; currency: string; choices: string[]; choicesLabel: string; stock: number | null;
  product: { id: string; slug: string; title: string; price: number; image: string };
}) {
  const [lines, setLines] = useCart(slug);
  const [choice, setChoice] = useState("");
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<{ text: string; tone: "ok" | "error" } | null>(null);
  const inBasket = lines.filter((l) => l.id === product.id).reduce((s, l) => s + l.qty, 0);
  const left = stock === null ? null : Math.max(0, stock - inBasket);
  const soldOut = stock !== null && stock <= 0;
  const selectId = useId();

  function add() {
    if (choices.length && !choice) { setMsg({ text: `Please choose ${choicesLabel ? choicesLabel.toLowerCase() : "an option"} first.`, tone: "error" }); return; }
    if (left !== null && qty > left) { setMsg({ text: left ? `Only ${left} more available.` : "You already have all we have in your basket.", tone: "error" }); return; }
    const key = `${product.id}|${choice}`;
    const found = lines.find((l) => l.key === key);
    const next = found
      ? lines.map((l) => (l.key === key ? { ...l, qty: Math.min(99, l.qty + qty), price: product.price, max: stock } : l))
      : [...lines, { key, id: product.id, slug: product.slug, title: product.title, price: product.price, image: product.image, choice, qty, max: stock }];
    setLines(next);
    setQty(1);
    setMsg({ text: "Added to your basket.", tone: "ok" });
  }

  if (soldOut) return <p className={`${RADIUS} bg-[var(--s-surface)] px-4 py-3.5 text-[15px] font-semibold`}>Sold out</p>;
  return (
    <div className="space-y-4">
      {choices.length > 0 && (
        <div>
          <label htmlFor={selectId} className={LABEL}>{choicesLabel || "Option"}</label>
          {choices.length <= 6 ? (
            <div role="radiogroup" aria-label={choicesLabel || "Option"} className="flex flex-wrap gap-2">
              {choices.map((c) => (
                <button key={c} type="button" role="radio" aria-checked={choice === c} onClick={() => { setChoice(c); setMsg(null); }}
                  className={`rounded-[max(calc(var(--s-radius)*0.6),6px)] border px-4 py-2.5 text-[14.5px] font-medium transition ${choice === c ? "border-[var(--s-text)] bg-[var(--s-text)] text-[var(--s-bg)]" : "border-[var(--s-border)] hover:border-[var(--s-text)]"}`}>{c}</button>
              ))}
            </div>
          ) : (
            <select id={selectId} value={choice} onChange={(e) => { setChoice(e.target.value); setMsg(null); }} className={FIELD}>
              <option value="">Choose…</option>
              {choices.map((c) => <option key={c}>{c}</option>)}
            </select>
          )}
        </div>
      )}
      <div className="flex gap-3">
        <div className={`flex items-center rounded-[max(calc(var(--s-radius)*0.75),6px)] border border-[var(--s-border)]`}>
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="One fewer" className="flex size-12 items-center justify-center text-xl disabled:opacity-40" disabled={qty <= 1}>−</button>
          <span aria-live="polite" aria-label={`Quantity ${qty}`} className="w-8 text-center text-[16px] font-semibold tabular-nums">{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(99, left ?? 99, q + 1))} aria-label="One more" className="flex size-12 items-center justify-center text-xl disabled:opacity-40" disabled={qty >= Math.min(99, left ?? 99)}>+</button>
        </div>
        <button type="button" onClick={add} className={`${BTN_PRIMARY} flex-1`}>Add to basket · {formatMoney(product.price * qty, currency)}</button>
      </div>
      {stock !== null && stock <= 5 && <p className="text-[14px] font-medium text-[#b45309]">Only {stock} left</p>}
      {msg && (
        <div className="flex flex-wrap items-center gap-3">
          <Alert tone={msg.tone}>{msg.text}</Alert>
          {msg.tone === "ok" && <button type="button" onClick={openBasket} className="text-[14.5px] font-semibold underline underline-offset-4">View basket</button>}
        </div>
      )}
    </div>
  );
}

type OrderDone = { number: number; total: number; currency: string; payment: string; instructions: string };

/** The basket button and drawer, on every page of a website with the Online Store switched on. */
export function ShopBasket({ slug, base, store }: { slug: string; base: string; store: StoreSettings }) {
  const [lines, setLines] = useCart(slug);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"basket" | "details">("basket");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<OrderDone | null>(null);
  const payments = store.payments.filter((p) => p.on);
  const [shipping, setShipping] = useState(store.shipping[0]?.name ?? "");
  const [payment, setPayment] = useState(payments[0]?.id ?? "invoice");
  const panel = useRef<HTMLDivElement>(null);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const ship = store.shipping.find((s) => s.name === shipping) ?? store.shipping[0];
  const free = store.freeOver !== null && subtotal >= store.freeOver;
  const shipCost = ship && !free ? ship.price : 0;
  const money = (v: number) => formatMoney(v, store.currency);

  useEffect(() => {
    const show = () => { setOpen(true); setStep("basket"); setDone(null); setError(""); };
    window.addEventListener("caspa-cart-open", show);
    return () => window.removeEventListener("caspa-cart-open", show);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open]);

  const setQty = (key: string, qty: number) => setLines(qty <= 0 ? lines.filter((l) => l.key !== key) : lines.map((l) => (l.key === key ? { ...l, qty: Math.min(99, l.max ?? 99, qty) } : l)));

  async function checkout(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true); setError("");
    const { ok, json } = await post("/api/apps/store", {
      slug, company_website: botFilled(form) ? "x" : "",
      items: lines.map((l) => ({ id: l.id, qty: l.qty, choice: l.choice, title: l.title })),
      shipping, payment, name: f.get("name"), email: f.get("email"), phone: f.get("phone"), address: f.get("address"), note: f.get("note"),
    });
    setBusy(false);
    if (!ok) { setError(String(json.error ?? "Couldn't place your order. Please try again.")); return; }
    setDone({ number: Number(json.number), total: Number(json.total), currency: String(json.currency ?? store.currency), payment: String(json.payment ?? ""), instructions: String(json.instructions ?? "") });
    setLines([]);
  }

  return (
    <>
      {count > 0 && !open && (
        <button type="button" onClick={() => { setOpen(true); setStep("basket"); setDone(null); }} aria-label={`Basket, ${count} ${count === 1 ? "item" : "items"}`}
          className="fixed bottom-5 left-5 z-[60] inline-flex h-14 items-center gap-2.5 rounded-full bg-[var(--s-text)] pl-5 pr-3 text-[15px] font-semibold text-[var(--s-bg)] shadow-[0_16px_40px_-12px_rgba(0,0,0,.5)] transition hover:-translate-y-0.5">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 8Z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></svg>
          Basket
          <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-[var(--s-primary)] px-2 text-[var(--s-on-primary)] tabular-nums">{count}</span>
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Your basket">
          <div className="absolute inset-0 bg-black/45 motion-safe:animate-[a-in_.2s_both]" onClick={() => setOpen(false)} />
          <div ref={panel} tabIndex={-1} className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-[var(--s-bg)] text-[var(--s-text)] shadow-2xl outline-none">
            <div className="flex items-center justify-between border-b border-[var(--s-border)] px-5 py-4">
              <p className={`${DISPLAY} text-[1.3rem]`}>{done ? "Order placed" : step === "details" ? "Checkout" : "Your basket"}</p>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close basket" className="flex size-10 items-center justify-center rounded-full hover:bg-[var(--s-surface)]">
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {done ? (
                <div className="space-y-5">
                  <Done title={`Order #${done.number}`}><p>{store.thanks}</p></Done>
                  <div className={`${RADIUS} border border-[var(--s-border)] p-4`}>
                    <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--s-muted)]">How to pay</p>
                    <p className="mt-1.5 font-semibold">{done.payment} · {formatMoney(done.total, done.currency, { always2: true })}</p>
                    <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-[var(--s-muted)]">{done.instructions}</p>
                  </div>
                  <p className="text-[14px] text-[var(--s-muted)]">Please keep your order number: #{done.number}.</p>
                  <button type="button" onClick={() => setOpen(false)} className={`${BTN_GHOST} w-full`}>Keep browsing</button>
                </div>
              ) : !lines.length ? (
                <div className="py-16 text-center">
                  <p className="font-semibold">Your basket is empty</p>
                  <a href={`${base}/shop`} className={`${BTN_PRIMARY} mt-5`}>Go to the shop</a>
                </div>
              ) : step === "basket" ? (
                <ul className="divide-y divide-[var(--s-border)]">
                  {lines.map((l) => (
                    <li key={l.key} className="flex gap-4 py-4 first:pt-0">
                      <a href={`${base}/shop/${l.slug}`} className="size-20 shrink-0 overflow-hidden rounded-[max(calc(var(--s-radius)*0.6),6px)] bg-[var(--s-surface)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {l.image && <img src={l.image} alt="" className="size-full object-cover" />}
                      </a>
                      <div className="min-w-0 flex-1">
                        <a href={`${base}/shop/${l.slug}`} className="block font-semibold leading-snug hover:underline">{l.title}</a>
                        {l.choice && <p className="text-[14px] text-[var(--s-muted)]">{l.choice}</p>}
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <div className="flex items-center rounded-full border border-[var(--s-border)]">
                            <button type="button" onClick={() => setQty(l.key, l.qty - 1)} aria-label={`One fewer ${l.title}`} className="flex size-9 items-center justify-center">−</button>
                            <span className="w-6 text-center text-[14.5px] font-semibold tabular-nums">{l.qty}</span>
                            <button type="button" onClick={() => setQty(l.key, l.qty + 1)} disabled={l.qty >= Math.min(99, l.max ?? 99)} aria-label={`One more ${l.title}`} className="flex size-9 items-center justify-center disabled:opacity-35">+</button>
                          </div>
                          <p className="font-semibold tabular-nums">{money(l.price * l.qty)}</p>
                        </div>
                        <button type="button" onClick={() => setQty(l.key, 0)} className="mt-1 text-[13px] text-[var(--s-muted)] underline-offset-2 hover:underline">Remove</button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <form id="caspa-checkout" onSubmit={checkout} className="relative space-y-4" noValidate={false}>
                  <Honeypot />
                  <Field label="Your name"><input name="name" required maxLength={200} autoComplete="name" className={FIELD} /></Field>
                  <Field label="Email"><input name="email" type="email" required maxLength={254} autoComplete="email" className={FIELD} /></Field>
                  <Field label="Phone" optional><input name="phone" type="tel" maxLength={50} autoComplete="tel" className={FIELD} /></Field>
                  {store.shipping.length > 0 && (
                    <fieldset>
                      <legend className={LABEL}>Delivery</legend>
                      <div className="space-y-2">
                        {store.shipping.map((s) => (
                          <label key={s.name} className={`flex cursor-pointer items-start gap-3 rounded-[max(calc(var(--s-radius)*0.6),6px)] border p-3.5 transition ${shipping === s.name ? "border-[var(--s-primary)] bg-[color-mix(in_srgb,var(--s-primary)_6%,var(--s-bg))]" : "border-[var(--s-border)]"}`}>
                            <input type="radio" name="shipping" value={s.name} checked={shipping === s.name} onChange={() => setShipping(s.name)} className="mt-1 accent-[var(--s-primary)]" />
                            <span className="flex-1"><span className="flex justify-between gap-3 font-semibold"><span>{s.name}</span><span className="tabular-nums">{free || s.price === 0 ? "Free" : money(s.price)}</span></span>
                              {s.note && <span className="block text-[13.5px] text-[var(--s-muted)]">{s.note}</span>}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}
                  {ship?.address && <Field label="Delivery address"><textarea name="address" required rows={3} maxLength={1000} autoComplete="street-address" className={FIELD} /></Field>}
                  <fieldset>
                    <legend className={LABEL}>Payment</legend>
                    <div className="space-y-2">
                      {payments.map((p) => (
                        <label key={p.id} className={`flex cursor-pointer items-start gap-3 rounded-[max(calc(var(--s-radius)*0.6),6px)] border p-3.5 transition ${payment === p.id ? "border-[var(--s-primary)] bg-[color-mix(in_srgb,var(--s-primary)_6%,var(--s-bg))]" : "border-[var(--s-border)]"}`}>
                          <input type="radio" name="payment" value={p.id} checked={payment === p.id} onChange={() => setPayment(p.id)} className="mt-1 accent-[var(--s-primary)]" />
                          <span className="font-semibold">{p.label}</span>
                        </label>
                      ))}
                    </div>
                    <p className="mt-2 text-[13px] text-[var(--s-muted)]">No card details are taken on this website. You&apos;ll see how to pay once you&apos;ve ordered.</p>
                  </fieldset>
                  <Field label="Note" optional><textarea name="note" rows={2} maxLength={2000} className={FIELD} /></Field>
                  {error && <Alert>{error}</Alert>}
                </form>
              )}
            </div>
            {!done && lines.length > 0 && (
              <div className="space-y-3 border-t border-[var(--s-border)] px-5 py-4">
                <dl className="space-y-1 text-[15px]">
                  <div className="flex justify-between"><dt className="text-[var(--s-muted)]">Subtotal</dt><dd className="tabular-nums">{money(subtotal)}</dd></div>
                  {step === "details" && ship && <div className="flex justify-between"><dt className="text-[var(--s-muted)]">{ship.name}</dt><dd className="tabular-nums">{shipCost ? money(shipCost) : "Free"}</dd></div>}
                  {step === "basket" && store.freeOver !== null && !free && <p className="text-[13.5px] text-[var(--s-muted)]">Free delivery on orders over {money(store.freeOver)}.</p>}
                  {step === "details" && <div className="flex justify-between pt-1 text-[17px] font-semibold"><dt>Total</dt><dd className="tabular-nums">{money(subtotal + shipCost)}</dd></div>}
                </dl>
                {step === "basket"
                  ? <button type="button" onClick={() => setStep("details")} className={`${BTN_PRIMARY} w-full`}>Checkout</button>
                  : <div className="flex gap-2">
                      <button type="button" onClick={() => { setStep("basket"); setError(""); }} className={BTN_GHOST}>Back</button>
                      <button type="submit" form="caspa-checkout" disabled={busy} className={`${BTN_PRIMARY} flex-1`}>{busy ? "Placing order…" : `Place order · ${money(subtotal + shipCost)}`}</button>
                    </div>}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- directory */

export function ListingForm({ slug, categories, base }: { slug: string; categories: string[]; base: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    setBusy(true); setError("");
    const { ok, json } = await post("/api/apps/directory", { ...f, slug });
    setBusy(false);
    if (!ok) { setError(String(json.error ?? "Couldn't send your listing.")); return; }
    setSent(true);
  }
  if (sent) return <Done title="Thanks, we've got it"><p>We&apos;ll check your listing and add it to the directory. We may email you if we have questions.</p><a href={`${base}/directory`} className={`${BTN_GHOST} mt-5`}>Back to the directory</a></Done>;
  return (
    <form onSubmit={submit} className="relative grid gap-4 @3xl:grid-cols-2">
      <Honeypot />
      <div className="@3xl:col-span-2"><Field label="Business or place name"><input name="title" required maxLength={120} className={FIELD} /></Field></div>
      {categories.length > 0 && (
        <Field label="Category"><select name="category" className={FIELD} defaultValue=""><option value="">Choose…</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></Field>
      )}
      <Field label="Website" optional><input name="website" inputMode="url" maxLength={500} placeholder="https://" className={FIELD} /></Field>
      <div className="@3xl:col-span-2"><Field label="Short description" optional hint="One or two sentences about what you do."><textarea name="summary" rows={3} maxLength={300} className={FIELD} /></Field></div>
      <Field label="Contact email" hint="We use this to check your listing. It's only shown if you ask us to."><input name="email" type="email" required maxLength={254} autoComplete="email" className={FIELD} /></Field>
      <Field label="Phone" optional><input name="phone" type="tel" maxLength={50} className={FIELD} /></Field>
      <div className="@3xl:col-span-2"><Field label="Address" optional><input name="address" maxLength={300} className={FIELD} /></Field></div>
      {error && <div className="@3xl:col-span-2"><Alert>{error}</Alert></div>}
      <div className="@3xl:col-span-2"><button disabled={busy} className={BTN_PRIMARY}>{busy ? "Sending…" : "Send for approval"}</button></div>
    </form>
  );
}

/* ---------------------------------------------------------------- properties and jobs */

export function EnquiryForm({ slug, app, item, title }: { slug: string; app: "properties" | "jobs"; item: string; title: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [type, setType] = useState<"viewing" | "question">("viewing");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    setBusy(true); setError("");
    const { ok, json } = await post("/api/apps/enquire", { ...f, slug, app, item, type });
    setBusy(false);
    if (!ok) { setError(String(json.error ?? "Couldn't send. Please try again.")); return; }
    setSent(true);
  }
  if (sent) return app === "jobs"
    ? <Done title="Application sent"><p>Thanks for applying for {title}. We&apos;ll be in touch by email.</p></Done>
    : <Done title={type === "viewing" ? "Viewing request sent" : "Question sent"}><p>Thanks. We&apos;ll get back to you about {title} as soon as we can.</p></Done>;
  return (
    <form onSubmit={submit} className="relative space-y-4">
      <Honeypot />
      {app === "properties" && (
        <div role="radiogroup" aria-label="What would you like?" className="grid grid-cols-2 gap-1 rounded-full bg-[var(--s-surface)] p-1">
          {(["viewing", "question"] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={type === k} onClick={() => setType(k)}
              className={`rounded-full px-3 py-2 text-[14px] font-semibold transition ${type === k ? "bg-[var(--s-bg)] shadow-sm" : "text-[var(--s-muted)]"}`}>{k === "viewing" ? "Book a viewing" : "Ask a question"}</button>
          ))}
        </div>
      )}
      <Field label="Your name"><input name="name" required maxLength={200} autoComplete="name" className={FIELD} /></Field>
      <Field label="Email"><input name="email" type="email" required maxLength={254} autoComplete="email" className={FIELD} /></Field>
      <Field label="Phone" optional={app === "jobs"}><input name="phone" type="tel" maxLength={50} autoComplete="tel" required={app === "properties"} className={FIELD} /></Field>
      {app === "properties" && type === "viewing" && <Field label="When suits you?" optional><input name="when" maxLength={200} placeholder="e.g. weekday evenings, Saturday morning" className={FIELD} /></Field>}
      {app === "jobs" && <>
        <Field label="Link to your CV" hint="A Google Drive, Dropbox or OneDrive link that anyone with the link can view." optional><input name="cv" inputMode="url" maxLength={500} placeholder="https://" className={FIELD} /></Field>
        <Field label="LinkedIn profile" optional><input name="linkedin" inputMode="url" maxLength={500} placeholder="https://linkedin.com/in/…" className={FIELD} /></Field>
      </>}
      <Field label={app === "jobs" ? "Why you'd be great" : "Message"} optional={app === "properties"}>
        <textarea name="message" rows={4} maxLength={4000} className={FIELD} />
      </Field>
      {error && <Alert>{error}</Alert>}
      <button disabled={busy} className={`${BTN_PRIMARY} w-full`}>{busy ? "Sending…" : app === "jobs" ? "Send application" : type === "viewing" ? "Request a viewing" : "Send question"}</button>
    </form>
  );
}

export function MortgageCalc({ price, currency, rate, deposit, term }: { price: number; currency: string; rate: number; deposit: number; term: number }) {
  const [d, setD] = useState(deposit);
  const [r, setR] = useState(rate);
  const [y, setY] = useState(term);
  const monthly = monthlyRepayment(price, d, r, y);
  const row = (label: string, value: number, set: (n: number) => void, min: number, max: number, step: number, unit: string) => (
    <label className="block">
      <span className="flex justify-between text-[14px]"><span className="font-semibold">{label}</span><span className="tabular-nums text-[var(--s-muted)]">{value}{unit}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} className="mt-2 w-full accent-[var(--s-primary)]" />
    </label>
  );
  return (
    <div className={`${RADIUS} border border-[var(--s-border)] p-5`}>
      <p className={`${DISPLAY} text-[1.25rem]`}>Mortgage calculator</p>
      <p className="mt-3 text-[2rem] font-semibold tabular-nums tracking-[-0.03em]">{formatMoney(Math.round(monthly), currency)}<span className="text-[15px] font-medium text-[var(--s-muted)]"> a month</span></p>
      <p className="text-[13.5px] text-[var(--s-muted)]">Borrowing {formatMoney(Math.round(price * (1 - d / 100)), currency)}</p>
      <div className="mt-5 space-y-4">
        {row("Deposit", d, setD, 0, 90, 1, "%")}
        {row("Interest rate", r, setR, 0, 12, 0.1, "%")}
        {row("Term", y, setY, 5, 40, 1, " years")}
      </div>
      <p className="mt-4 text-[12.5px] leading-relaxed text-[var(--s-muted)]">An estimate for a repayment mortgage only, not financial advice. Your lender will confirm what you can borrow.</p>
    </div>
  );
}

/* ---------------------------------------------------------------- SaaS */

export function Pricing({ plans, currency, yearlyNote, base }: { plans: Plan[]; currency: string; yearlyNote: string; base: string }) {
  const hasYearly = plans.some((p) => p.yearly !== null);
  const [yearly, setYearly] = useState(false);
  const href = (h: string) => (h === "#waitlist" ? `${base}/early-access` : h.startsWith("/") ? `${base}${h === "/" ? "" : h}` : h);
  return (
    <div>
      {hasYearly && (
        <div className="mb-10 flex justify-center">
          <div role="radiogroup" aria-label="Billing" className="inline-flex items-center gap-1 rounded-full border border-[var(--s-border)] bg-[var(--s-bg)] p-1">
            {[false, true].map((y) => (
              <button key={String(y)} type="button" role="radio" aria-checked={yearly === y} onClick={() => setYearly(y)}
                className={`rounded-full px-5 py-2 text-[14.5px] font-semibold transition ${yearly === y ? "bg-[var(--s-text)] text-[var(--s-bg)]" : "text-[var(--s-muted)]"}`}>
                {y ? "Yearly" : "Monthly"}{y && yearlyNote && <span className={`ml-2 rounded-full px-2 py-0.5 text-[12px] ${yearly ? "bg-[var(--s-primary)] text-[var(--s-on-primary)]" : "bg-[var(--s-surface)]"}`}>{yearlyNote}</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className={`grid gap-5 ${plans.length >= 3 ? "@3xl:grid-cols-3" : plans.length === 2 ? "@3xl:grid-cols-2 @3xl:max-w-4xl @3xl:mx-auto" : "max-w-md mx-auto"} ${plans.length === 4 ? "@5xl:grid-cols-4" : ""}`}>
        {plans.map((p) => {
          const price = yearly && p.yearly !== null ? p.yearly : p.monthly;
          const per = yearly && p.yearly !== null ? "/year" : "/month";
          return (
            <div key={p.name} className={`relative flex flex-col ${RADIUS} border p-7 ${p.highlight ? "border-[var(--s-primary)] shadow-[0_30px_60px_-30px_color-mix(in_srgb,var(--s-primary)_55%,transparent)] ring-1 ring-[var(--s-primary)]" : "border-[var(--s-border)]"}`}>
              {p.highlight && <span className="absolute -top-3 left-7 rounded-full bg-[var(--s-primary)] px-3 py-1 text-[12px] font-semibold text-[var(--s-on-primary)]">Most popular</span>}
              <p className="text-[17px] font-semibold">{p.name}</p>
              {p.blurb && <p className="mt-1 text-[14.5px] text-[var(--s-muted)]">{p.blurb}</p>}
              <p className="mt-6 flex items-baseline gap-1">
                <span className={`${DISPLAY} text-[2.6rem] leading-none`}>{price === null ? "Custom" : price === 0 ? "Free" : formatMoney(price, currency)}</span>
                {price !== null && price > 0 && <span className="text-[15px] text-[var(--s-muted)]">{per}</span>}
              </p>
              <a href={href(p.href)} className={`${p.highlight ? BTN_PRIMARY : BTN_GHOST} mt-7 w-full`}>{p.cta}</a>
              {p.features.length > 0 && (
                <ul className="mt-7 space-y-3 border-t border-[var(--s-border)] pt-6">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-3 text-[15px]">
                      <svg viewBox="0 0 20 20" className="mt-0.5 size-[18px] shrink-0 text-[var(--s-accent)]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 10.5 3.2 3.2L15 7" /></svg>{f}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const noSubscribe = () => () => {};
const voterKey = "caspa-voter";
function voterId() {
  try {
    let v = localStorage.getItem(voterKey);
    if (!v || !/^[0-9a-f-]{36}$/.test(v)) { v = crypto.randomUUID(); localStorage.setItem(voterKey, v); }
    return v;
  } catch { return crypto.randomUUID(); }
}

export function VoteButton({ slug, item, votes }: { slug: string; item: string; votes: number }) {
  const key = `caspa-voted:${slug}`;
  const [n, setN] = useState(votes);
  const saved = useSyncExternalStore(noSubscribe, () => { try { return (JSON.parse(localStorage.getItem(key) ?? "[]") as string[]).includes(item); } catch { return false; } }, () => false);
  const [override, setVoted] = useState<boolean | null>(null);
  const voted = override ?? saved;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function vote() {
    setBusy(true); setError("");
    const { ok, json } = await post("/api/apps/saas", { slug, action: "vote", item, voter: voterId() });
    setBusy(false);
    if (!ok) { setError(String(json.error ?? "Couldn't vote.")); return; }
    setN(Number(json.votes)); setVoted(Boolean(json.voted));
    try {
      const all = new Set(JSON.parse(localStorage.getItem(key) ?? "[]") as string[]);
      if (json.voted) all.add(item); else all.delete(item);
      localStorage.setItem(key, JSON.stringify([...all].slice(-500)));
    } catch { /* fine */ }
  }
  return (
    <div className="shrink-0 text-center">
      <button type="button" onClick={vote} disabled={busy} aria-pressed={voted} aria-label={voted ? `Remove your vote (${n} votes)` : `Vote for this (${n} votes)`}
        className={`flex w-14 flex-col items-center rounded-[max(calc(var(--s-radius)*0.6),6px)] border py-2 transition ${voted ? "border-[var(--s-primary)] bg-[var(--s-primary)] text-[var(--s-on-primary)]" : "border-[var(--s-border)] hover:border-[var(--s-primary)]"}`}>
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m6 15 6-6 6 6" /></svg>
        <span className="text-[15px] font-semibold tabular-nums">{n}</span>
      </button>
      {error && <p role="alert" className="mt-1 w-20 text-[11.5px] text-[#991b1b]">{error}</p>}
    </div>
  );
}

export function IdeaForm({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    setBusy(true); setError("");
    const { ok, json } = await post("/api/apps/saas", { ...f, slug, action: "idea" });
    setBusy(false);
    if (!ok) { setError(String(json.error ?? "Couldn't send your idea.")); return; }
    setSent(true); form.reset();
  }
  if (sent) return <Done title="Thanks for the idea"><p>We read every suggestion. If it fits, it&apos;ll appear on the roadmap for others to vote on.</p><button type="button" onClick={() => setSent(false)} className={`${BTN_GHOST} mt-4`}>Suggest another</button></Done>;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className={BTN_PRIMARY}>Suggest an idea</button>;
  return (
    <form onSubmit={submit} className={`relative space-y-4 ${RADIUS} border border-[var(--s-border)] p-5`}>
      <Honeypot />
      <Field label="Your idea"><input name="title" required maxLength={120} placeholder="In a few words" className={FIELD} autoFocus /></Field>
      <Field label="Tell us more" optional><textarea name="body" rows={3} maxLength={1000} placeholder="What would it help you do?" className={FIELD} /></Field>
      <Field label="Email" optional hint="Only if you'd like to hear when it ships."><input name="email" type="email" maxLength={254} className={FIELD} /></Field>
      {error && <Alert>{error}</Alert>}
      <div className="flex gap-2"><button disabled={busy} className={BTN_PRIMARY}>{busy ? "Sending…" : "Send idea"}</button><button type="button" onClick={() => setOpen(false)} className={BTN_GHOST}>Cancel</button></div>
    </form>
  );
}

type Place = { position: number; total: number; referrals: number; code: string; already?: boolean };

export function WaitlistForm({ slug, button, base }: { slug: string; button: string; base: string }) {
  const store = `caspa-waitlist:${slug}`;
  const [place, setPlace] = useState<Place | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");

  useEffect(() => {
    let code = "";
    try { code = localStorage.getItem(store) ?? ""; } catch { /* none saved */ }
    if (!/^[a-z0-9]{8}$/.test(code)) return;
    post("/api/apps/saas", { slug, action: "status", code }).then(({ ok, json }) => { if (ok) setPlace(json as unknown as Place); });
  }, [slug, store]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    const ref = new URLSearchParams(window.location.search).get("ref") ?? "";
    setBusy(true); setError("");
    const { ok, json } = await post("/api/apps/saas", { ...f, slug, action: "join", ref });
    setBusy(false);
    if (!ok) { setError(String(json.error ?? "Couldn't join the waitlist.")); return; }
    const p = json as unknown as Place;
    setPlace(p);
    try { localStorage.setItem(store, p.code); } catch { /* fine */ }
  }

  const link = place ? `${origin}${base}/early-access?ref=${place.code}` : "";
  async function share() {
    if (!link) return;
    if (navigator.share) { try { await navigator.share({ url: link }); return; } catch { /* cancelled: copy instead */ } }
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the link is shown to copy by hand */ }
  }

  if (place) return (
    <div className={`${RADIUS} border border-[var(--s-border)] bg-[var(--s-bg)] p-6 text-left shadow-[0_30px_60px_-40px_rgba(0,0,0,.4)]`}>
      <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--s-muted)]">{place.already ? "You're already on the list" : "You're on the list"}</p>
      <p className="mt-2 flex items-baseline gap-2"><span className={`${DISPLAY} text-[3.2rem] leading-none tabular-nums`}>#{place.position}</span><span className="text-[15px] text-[var(--s-muted)]">of {place.total}</span></p>
      <p className="mt-4 text-[15px] leading-relaxed">Share your link. Every friend who joins moves you 3 places up.{place.referrals > 0 && <> You&apos;ve brought in <strong>{place.referrals}</strong> so far.</>}</p>
      <div className="mt-4 flex gap-2">
        <input readOnly value={link} aria-label="Your share link" onFocus={(e) => e.currentTarget.select()} className={`${FIELD} min-w-0 flex-1 text-[14px]`} />
        <button type="button" onClick={share} className={BTN_PRIMARY}>{copied ? "Copied" : "Share"}</button>
      </div>
    </div>
  );
  return (
    <form onSubmit={submit} className="relative">
      <Honeypot />
      <div className="flex flex-col gap-2 @xl:flex-row">
        <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com" aria-label="Email" className={`${FIELD} @xl:flex-1 py-3`} />
        <button disabled={busy} className={BTN_PRIMARY}>{busy ? "Joining…" : button}</button>
      </div>
      {error && <div className="mt-3"><Alert>{error}</Alert></div>}
      <p className="mt-3 text-[13px] text-[var(--s-muted)]">We&apos;ll only email you about access. Unsubscribe any time.</p>
    </form>
  );
}

/* ---------------------------------------------------------------- events */

type Ics = { title: string; starts: string; ends: string; location: string; description: string; url: string };
const icsDate = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (m) => `\\${m}`);

export function AddToCalendar({ ev }: { ev: Ics }) {
  const ends = ev.ends || new Date(Date.parse(ev.starts) + 2 * 3600_000).toISOString();
  const google = useMemo(() => {
    const u = new URLSearchParams({ action: "TEMPLATE", text: ev.title, dates: `${icsDate(ev.starts)}/${icsDate(ends)}`, details: `${ev.description}\n\n${ev.url}`.trim(), location: ev.location });
    return `https://calendar.google.com/calendar/render?${u}`;
  }, [ev, ends]);
  function download() {
    const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Work Office App//Events//EN", "BEGIN:VEVENT",
      `UID:${icsDate(ev.starts)}-${Math.abs([...ev.url].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7))}@caspa`,
      `DTSTAMP:${icsDate(new Date().toISOString())}`, `DTSTART:${icsDate(ev.starts)}`, `DTEND:${icsDate(ends)}`,
      `SUMMARY:${icsText(ev.title)}`, ev.location && `LOCATION:${icsText(ev.location)}`, `DESCRIPTION:${icsText(`${ev.description}\n\n${ev.url}`.trim())}`, `URL:${ev.url}`,
      "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
    a.download = `${ev.title.replace(/[^\w]+/g, "-").toLowerCase().slice(0, 40) || "event"}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <div className="flex flex-wrap gap-2">
      <a href={google} target="_blank" rel="noopener noreferrer" className={`${BTN_GHOST} px-4 py-2.5 text-[14px]`}>Google Calendar</a>
      <button type="button" onClick={download} className={`${BTN_GHOST} px-4 py-2.5 text-[14px]`}>Apple / Outlook (.ics)</button>
    </div>
  );
}

export function RsvpForm({ slug, item, left, ev }: { slug: string; item: string; left: number | null; ev: Ics }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ guests: number; link: string | null; already: boolean } | null>(null);
  const max = Math.min(10, left ?? 10);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    setBusy(true); setError("");
    const { ok, json } = await post("/api/apps/events", { ...f, slug, item });
    setBusy(false);
    if (!ok) { setError(String(json.error ?? "Couldn't save your place.")); return; }
    setDone({ guests: Number(json.guests) || 1, link: typeof json.link === "string" && json.link ? json.link : null, already: Boolean(json.already) });
  }
  if (done) return (
    <div className="space-y-4">
      <Done title={done.already ? "You're already going" : "You're going!"}>
        <p>{done.guests > 1 ? `We've saved ${done.guests} places for you.` : "We've saved your place."}</p>
      </Done>
      {done.link && (
        <div className={`${RADIUS} border border-[var(--s-border)] p-4`}>
          <p className="text-[14px] font-semibold">Joining link</p>
          <a href={done.link} target="_blank" rel="noopener noreferrer" className="mt-1 block break-all text-[15px] font-medium text-[var(--s-accent)] underline underline-offset-4">{done.link}</a>
          <p className="mt-1 text-[13px] text-[var(--s-muted)]">Save this link; you&apos;ll need it to join.</p>
        </div>
      )}
      <div><p className="mb-2 text-[14px] font-semibold">Add it to your calendar</p><AddToCalendar ev={{ ...ev, description: done.link ? `${ev.description}\n\nJoin: ${done.link}`.trim() : ev.description }} /></div>
    </div>
  );
  return (
    <form onSubmit={submit} className="relative space-y-4">
      <Honeypot />
      <Field label="Your name"><input name="name" required maxLength={200} autoComplete="name" className={FIELD} /></Field>
      <Field label="Email"><input name="email" type="email" required maxLength={254} autoComplete="email" className={FIELD} /></Field>
      {max > 1 && (
        <Field label="How many people?">
          <select name="guests" defaultValue="1" className={FIELD}>{Array.from({ length: max }, (_, k) => <option key={k + 1} value={k + 1}>{k + 1}</option>)}</select>
        </Field>
      )}
      {error && <Alert>{error}</Alert>}
      <button disabled={busy} className={`${BTN_PRIMARY} w-full`}>{busy ? "Saving…" : "RSVP"}</button>
    </form>
  );
}

/* ---------------------------------------------------------------- sharing */

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = window.location.href.split("#")[0];
    if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { /* cancelled */ } }
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* nothing else to do */ }
  }
  return (
    <button type="button" onClick={share} className={`${BTN_GHOST} px-4 py-2.5 text-[14px]`}>
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
      {copied ? "Link copied" : "Share"}
    </button>
  );
}

/** Sort and filter menus apply as soon as they change (they still work as plain forms without JavaScript). */
export function AutoSubmit() {
  useEffect(() => {
    const onChange = (e: Event) => {
      const el = e.target as HTMLElement;
      if (el instanceof HTMLSelectElement && el.dataset.autosubmit !== undefined) el.form?.requestSubmit();
    };
    document.addEventListener("change", onChange);
    return () => document.removeEventListener("change", onChange);
  }, []);
  return null;
}
