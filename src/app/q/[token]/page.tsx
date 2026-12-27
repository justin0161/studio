import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarCheck, CircleCheck, Mail, Phone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { cleanItems, money, quoteOpen, quoteRef, ukToday, type QuoteStatus } from "@/lib/apps/quotes";
import { siteUrl } from "@/lib/domains";
import { requestOrigin } from "@/lib/apps/public";
import { QuoteAnswer, PayDeposit } from "./QuoteAnswer";

export const metadata: Metadata = { title: "Your quote", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Quote = {
  number: number; title: string; customerName: string; items: unknown; notes: string; totalPence: number; depositPence: number;
  validUntil: string | null; status: QuoteStatus; createdAt: string; acceptedAt: string | null; acceptedName: string | null; preferredDate: string | null;
  depositPaidAt: string | null; jobDate: string | null;
  business: { name: string; logoUrl: string; color: string; phone: string; email: string; slug: string | null };
  pay: { link: string; accountName: string; sortCode: string; accountNumber: string; terms: string };
};
const safeColor = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#6c47ff");
const day = (ymd: string) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** The customer's quote: the business, the price, and one tap to accept. No Maxxe account needed. */
export default async function QuotePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!UUID.test(token)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_quote", { p_token: token });
  if (!data) notFound();
  const q = data as Quote;
  const items = cleanItems(q.items);
  const color = safeColor(q.business.color);
  const first = q.customerName.split(" ")[0];
  const open = quoteOpen(q.status, q.validUntil, ukToday());
  const expired = (q.status === "sent" || q.status === "viewed") && !open;
  const won = ["accepted", "deposit_paid", "confirmed", "completed"].includes(q.status);
  const site = q.business.slug ? siteUrl(q.business.slug, await requestOrigin()) : "";

  return (
    <div className="min-h-dvh bg-[#f4f5f8] text-[#0f172a]" style={{ "--brand": color } as React.CSSProperties}>
      <div className="h-36 sm:h-44" style={{ background: `linear-gradient(160deg, ${color}, ${color}cc)` }} />
      <main className="mx-auto -mt-28 max-w-lg px-4 pb-16 sm:-mt-32">
        <header className="mb-4 flex items-center gap-3 text-white">
          {q.business.logoUrl
            // eslint-disable-next-line @next/next/no-img-element -- the business's own logo, from its website
            ? <img src={q.business.logoUrl} alt="" className="size-11 rounded-xl bg-white object-contain p-1" />
            : <span className="grid size-11 place-items-center rounded-xl bg-white/20 text-[18px] font-bold">{q.business.name.slice(0, 1)}</span>}
          <div className="min-w-0"><p className="truncate text-[17px] font-semibold">{q.business.name}</p><p className="text-[12.5px] text-white/80">Quote {quoteRef(q.number)}</p></div>
        </header>

        <section className="rounded-[26px] bg-white p-6 shadow-[0_24px_60px_-28px_rgba(15,23,42,.35)]">
          <p className="text-[14px] text-slate-500">Hi {first}, here&apos;s your quote</p>
          {q.title && <h1 className="mt-1 text-[22px] font-bold leading-tight tracking-[-0.02em]">{q.title}</h1>}
          <p className="mt-4 text-[44px] font-bold leading-none tracking-[-0.03em]">{money(q.totalPence)}</p>
          {q.depositPence > 0 && <p className="mt-2 text-[14px] text-slate-600">{money(q.depositPence)} deposit to book{q.totalPence > q.depositPence ? `, then ${money(q.totalPence - q.depositPence)} on the day` : ""}</p>}

          <ul className="mt-6 divide-y divide-slate-100 border-y border-slate-100 text-[15px]">
            {items.map((i, k) => (
              <li key={k} className="flex justify-between gap-4 py-3"><span>{i.label}{i.qty > 1 && <span className="text-slate-400"> × {i.qty}</span>}</span><span className="font-medium tabular-nums">{money(i.qty * i.pricePence)}</span></li>
            ))}
            <li className="flex justify-between gap-4 py-3 font-semibold"><span>Total</span><span className="tabular-nums">{money(q.totalPence)}</span></li>
          </ul>
          {q.notes && <p className="mt-4 whitespace-pre-line text-[14.5px] leading-relaxed text-slate-600">{q.notes}</p>}
          {q.validUntil && !won && q.status !== "declined" && <p className="mt-4 text-[13px] text-slate-500">{expired ? "This quote has ended" : "Open until"} {day(q.validUntil)}</p>}

          <div className="mt-6">
            {open && <QuoteAnswer token={token} color={color} firstName={first} hasDeposit={q.depositPence > 0} />}
            {expired && <p className="rounded-2xl bg-slate-100 p-4 text-[14.5px]">This quote has ended. Get in touch with {q.business.name} for a new one.</p>}
            {q.status === "declined" && <p className="rounded-2xl bg-slate-100 p-4 text-[14.5px]">You declined this quote. Changed your mind? Get in touch with {q.business.name}.</p>}
            {q.status === "cancelled" && <p className="rounded-2xl bg-slate-100 p-4 text-[14.5px]">This quote has been withdrawn. Get in touch with {q.business.name} if you have questions.</p>}
            {won && (
              <div className="space-y-3">
                <p className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 p-4 text-[15px] font-medium text-emerald-800">
                  <CircleCheck className="size-5 shrink-0" />
                  {q.status === "confirmed" || q.status === "completed"
                    ? <>You&apos;re booked in{q.jobDate ? ` for ${new Date(q.jobDate).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "Europe/London" })}` : ""}.</>
                    : <>Accepted{q.acceptedName ? ` by ${q.acceptedName}` : ""}. {q.business.name} will be in touch to confirm.</>}
                </p>
                {q.depositPence > 0 && q.status === "accepted" && <PayDeposit amount={money(q.depositPence)} reference={quoteRef(q.number)} pay={q.pay} color={color} />}
                {q.depositPaidAt && <p className="flex items-center gap-2 px-1 text-[13.5px] text-slate-600"><CalendarCheck className="size-4" />Deposit received. Thank you!</p>}
              </div>
            )}
          </div>
        </section>

        {q.pay.terms && <p className="mt-4 whitespace-pre-line px-2 text-[12.5px] leading-relaxed text-slate-500">{q.pay.terms}</p>}

        {(q.business.phone || q.business.email) && (
          <section className="mt-4 rounded-[22px] bg-white p-5">
            <p className="text-[13px] font-semibold text-slate-500">Questions? Contact {q.business.name}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {q.business.phone && <a href={`tel:${q.business.phone.replace(/[^\d+]/g, "")}`} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-100 text-[14.5px] font-semibold"><Phone className="size-4" />Call</a>}
              {q.business.email && <a href={`mailto:${q.business.email}?subject=${encodeURIComponent(`Quote ${quoteRef(q.number)}`)}`} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-slate-100 text-[14.5px] font-semibold"><Mail className="size-4" />Email</a>}
            </div>
          </section>
        )}
        <p className="mt-6 text-center text-[12px] text-slate-400">
          {site ? <a href={site} className="hover:text-slate-600">{q.business.name}</a> : q.business.name} · Quote sent with Maxxe
        </p>
      </main>
    </div>
  );
}
