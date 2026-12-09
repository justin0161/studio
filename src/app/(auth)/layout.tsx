import Link from "next/link";
import { Logo } from "@/components/ui";
import { LanguageButton } from "@/i18n/LanguagePicker";
import { ThemeScope, ThemeToggle } from "@/components/theme/ThemeToggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <ThemeScope />
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="w-fit"><Logo className="text-lg" /></Link>
          <span className="flex items-center gap-1"><ThemeToggle /><LanguageButton /></span>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">{children}</div>
        <p className="text-xs text-ink-3">© {new Date().getFullYear()} Caspa Studio</p>
      </div>
      <div className="relative m-3 hidden overflow-hidden rounded-[28px] bg-[#0d0c16] text-white lg:block">
        <div aria-hidden className="absolute -end-32 -top-40 size-[620px] rounded-full bg-[radial-gradient(circle,rgba(114,104,205,.55),transparent_62%)]" />
        <div aria-hidden className="absolute -bottom-52 -start-24 size-[520px] rounded-full bg-[radial-gradient(circle,rgba(158,151,220,.22),transparent_62%)]" />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.04)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(70%_60%_at_50%_45%,black,transparent)]" />
        <div className="relative flex h-full flex-col justify-center px-16">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#c4bef5]">Website + business tools</p>
          <h2 className="mt-4 max-w-md text-[3.2rem] font-semibold leading-[1.02] tracking-[-0.04em] text-balance">Build it with AI. <span className="font-serif font-normal italic tracking-[-0.01em] text-[#c4bef5]">Run your business from it.</span></h2>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-white/65">Describe your business and get a complete website. Then sell products, take bookings, collect reviews, manage customers and automate your workflows, all from one place.</p>
          <ul className="mt-9 space-y-3.5 text-[15px] text-white/80">
            {["Free plan, no card required", "A shop, bookings, reviews and customers built in", "Everything in one dashboard"].map((t) => (
              <li key={t} className="flex items-center gap-3"><span className="flex size-5 items-center justify-center rounded-full bg-[#8478ea] text-[11px] font-bold text-[#0d0c16]">✓</span>{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
