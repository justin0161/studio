import type { Metadata } from "next";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import Link from "next/link";
import { Check } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/ui";
import { LanguageButton } from "@/i18n/LanguagePicker";
import { PLAN_FEATURES } from "@/lib/pricing";
import { EnquiryForm } from "./EnquiryForm";

export const metadata: Metadata = {
  title: "Work Office App Enterprise",
  description: "Custom website limits, dedicated support and custom solutions. Tell us what you need.",
};

export default async function EnterprisePage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const email = auth.user && !auth.user.is_anonymous ? (auth.user.email ?? "") : "";

  return (
    <div className="min-h-dvh bg-white text-ink">
      <VisitBeacon />
      <section className="relative isolate overflow-hidden bg-[#100e0b] text-white">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_50%_0%,rgba(114,104,205,.42),transparent_70%)]" />
        <header className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/"><Logo light className="text-[19px]" /></Link>
          <div className="flex items-center gap-2">
            <LanguageButton dark className="h-10 rounded-full px-3" />
            <Link href="/#pricing" className="inline-flex h-10 items-center rounded-full px-4 text-sm font-medium text-white/80 transition hover:text-white">All plans</Link>
          </div>
        </header>
        <div className="mx-auto max-w-3xl px-5 pb-36 pt-14 text-center sm:px-8 sm:pt-20">
          <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#a8a1e0]">Enterprise</p>
          <h1 className="mt-5 text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.045em] text-balance sm:text-[4rem]">Work Office App, shaped around your business.</h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-white/65">For teams and organisations that need more than our standard plans. Tell us what you need and we&apos;ll put together a plan and a price that fit.</p>
        </div>
      </section>

      <section className="relative -mt-24 px-4 pb-24 sm:px-6">
        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_1.5fr]">
          <div className="rounded-3xl bg-[#0d0c16] p-7 text-white shadow-[0_30px_80px_-30px_rgba(90,72,224,.7)] sm:p-8 lg:self-start">
            <p className="font-semibold">Enterprise</p>
            <p className="mt-4 text-[2.4rem] font-semibold leading-none tracking-[-0.04em]">Custom</p>
            <p className="mt-2 text-[13px] text-white/50">Priced for your needs</p>
            <ul className="mt-7 space-y-3 border-t border-white/10 pt-7 text-[14.5px] text-white/80">
              {PLAN_FEATURES.enterprise.map((f) => <li key={f.text} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-[#c4bef5]" />{f.text}</li>)}
            </ul>
          </div>
          <EnquiryForm email={email} />
        </div>
      </section>
    </div>
  );
}
