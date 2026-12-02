import Link from "next/link";
import { Logo } from "@/components/ui";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" className="w-fit"><Logo className="text-lg" /></Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">{children}</div>
        <p className="text-xs text-ink-3">© {new Date().getFullYear()} Studio</p>
      </div>
      <div className="relative hidden overflow-hidden bg-[radial-gradient(120%_80%_at_100%_0%,#e9e5ff_0%,#f7f6ff_45%,#ffffff_100%)] lg:block">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(79,63,240,.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(79,63,240,.06)_1px,transparent_1px)] bg-[size:44px_44px]" />
        <div className="relative flex h-full flex-col justify-center px-16">
          <p className="text-sm font-semibold text-accent">AI website builder</p>
          <h2 className="mt-3 max-w-md text-4xl font-semibold tracking-tight text-balance">Describe it. Redesign it. Publish it.</h2>
          <p className="mt-4 max-w-md text-ink-2">Create beautiful websites from a sentence, a screenshot or your old site, then edit visually or by chatting with AI.</p>
          <ul className="mt-8 space-y-3 text-[15px] text-ink-2">
            {["Free plan, no card required", "Publish to a live address in one click", "Manage every website from one dashboard"].map((t) => (
              <li key={t} className="flex items-center gap-3"><span className="flex size-5 items-center justify-center rounded-full bg-accent text-[11px] text-white">✓</span>{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
