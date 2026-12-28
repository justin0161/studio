import { Bot, DatabaseZap, Lock, PackageX, RefreshCw, ShieldCheck } from "lucide-react";
import { SITES_LABEL } from "@/lib/domains";

// What Maxxe really does to keep websites safe. Every line here matches something in the product:
// HTTPS with HSTS (next.config.ts), websites drawn from content rather than running plugins,
// hidden form traps and message limits (submit_lead), row-level security in the database, and
// browser safety headers. Never promise a website "can't be hacked".
const POINTS = [
  { icon: PackageX, title: "No plugins to break into", text: "Most small-business websites get hacked through old plugins and add-ons. Maxxe websites don't use any, so that way in doesn't exist." },
  { icon: RefreshCw, title: "Kept up to date for you", text: "We fix and improve security for every website at once. There's nothing for you to install or update." },
  { icon: Lock, title: "The padlock on every page", text: "Every website is served over a secure HTTPS connection, and browsers are told to only ever use it." },
  { icon: Bot, title: "Spam and bots kept out", text: "Your forms, popups and chat have hidden traps for bots and limits on how many messages can be sent." },
  { icon: DatabaseZap, title: "Your data stays yours", text: "Enquiries, bookings and customers are locked to your account in the database. Nobody else can see them." },
  { icon: ShieldCheck, title: "Safe for your visitors", text: "Browsers are told to block common tricks, like showing your website inside someone else's page." },
] as const;

export function SecuritySection() {
  return (
    <section id="security" className="scroll-mt-24 border-t border-black/[.06] bg-white py-24 sm:py-32">
      <div className="mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#64748b]">Security</p>
          <h2 className="mt-4 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.04em] text-[#0f172a] sm:text-[3.4rem]">Maxxe keeps your website safe from hackers.</h2>
          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[#475569]">Security is built in and looked after for you, on every plan, including free. You run your business. We keep the website safe.</p>
          {/* A browser address bar: the padlock visitors look for */}
          <div aria-hidden className="mt-9 flex max-w-sm items-center gap-2.5 rounded-full bg-[#f4f4f6] px-4 py-3 ring-1 ring-black/[.06]">
            <Lock className="size-4 text-[#0f172a]" strokeWidth={2.2} />
            <span className="truncate text-[14px] text-[#64748b]">https://<span className="font-semibold text-[#0f172a]">yourbusiness</span>.{SITES_LABEL}</span>
          </div>
        </div>
        <ul className="grid gap-x-10 sm:grid-cols-2">
          {POINTS.map((p) => (
            <li key={p.title} className="border-t border-black/[.08] py-7">
              <p.icon className="size-6 text-[#0f172a]" strokeWidth={1.6} aria-hidden />
              <h3 className="mt-4 text-[18px] font-semibold tracking-[-0.015em] text-[#0f172a]">{p.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
