import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { Logo } from "@/components/ui";
import { safeNext } from "@/lib/gate";

export const metadata: Metadata = { title: "Password required", robots: { index: false, follow: false } };

export default async function GatePage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#100e0b] px-5 text-white">
      <div className="w-full max-w-sm text-center">
        <Logo light className="text-[22px]" />
        <div className="mx-auto mt-10 flex size-12 items-center justify-center rounded-2xl bg-white/[.07] ring-1 ring-white/10"><Lock className="size-5 text-[#b9b2f2]" /></div>
        <h1 className="mt-5 text-2xl font-semibold tracking-[-0.03em]">This site is private for now</h1>
        <p className="mt-2 text-[15px] text-white/60">Enter the password to continue.</p>
        <form action="/gate/unlock" method="post" className="mt-8 space-y-3 text-start">
          <input type="hidden" name="next" value={next} />
          <label htmlFor="gate-password" className="sr-only">Password</label>
          <input
            id="gate-password" name="password" type="password" required autoFocus autoComplete="current-password"
            className="h-12 w-full rounded-xl bg-white px-4 text-[16px] text-[#151420] outline-none ring-2 ring-transparent focus:ring-[#8076d1]"
            placeholder="Password"
          />
          {sp.error ? <p role="alert" className="text-sm text-[#fca5a5]">That password isn&apos;t right. Try again.</p> : null}
          <button className="h-12 w-full rounded-xl bg-white text-[15px] font-semibold text-[#0a0a0e] transition hover:bg-white/85">Continue</button>
        </form>
      </div>
    </main>
  );
}
