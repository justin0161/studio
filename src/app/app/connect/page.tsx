import { leaveIfHasWebsite } from "@/lib/one-website";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BarChart3, Bot, Inbox, LayoutGrid, Link2, Sparkles } from "lucide-react";
import { SITES_LABEL } from "@/lib/domains";
import { ConnectForm } from "./ConnectForm";
import { redirect } from "next/navigation";
import { CONNECT_ON } from "@/lib/features";

export const metadata: Metadata = { title: "Connect your website" };

const GETS = [
  { icon: BarChart3, title: "Visitor stats", text: "See how many people visit, how they found you and which pages they read. No cookie banner needed." },
  { icon: Inbox, title: "Enquiries in one place", text: "An optional “Message us” button on your website. Every message lands in your Enquiries inbox." },
  { icon: LayoutGrid, title: "Apps for your business", text: `Bookings, reviews, events, jobs and more, on your own ${SITES_LABEL} address that you link to from your website.` },
  { icon: Bot, title: "Your AI team and workflows", text: "They learn your business from your website and help with replies, posts and follow-ups." },
];

export default async function ConnectPage({ searchParams }: { searchParams: Promise<{ url?: string }> }) {
  if (!CONNECT_ON) redirect("/app/website/new");
  await leaveIfHasWebsite();
  const { url } = await searchParams;
  return (
    <div className="mx-auto max-w-3xl animate-fade-up">
      <div className="text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Link2 className="size-5" /></span>
        <h1 className="mt-4 text-[clamp(1.6rem,4vw,2.1rem)] font-semibold tracking-[-0.03em]">Connect your website</h1>
        <p className="mx-auto mt-2 max-w-lg text-[15px] text-ink-3">Keep the website you already have, wherever it was built, and run your business from here.</p>
      </div>

      <div className="mt-7 rounded-2xl bg-panel p-5 shadow-card sm:p-6">
        <ConnectForm initialUrl={typeof url === "string" ? url.slice(0, 300) : ""} />
        <ol className="mt-5 grid gap-3 border-t border-line pt-5 text-[13px] text-ink-2 sm:grid-cols-3">
          {["Enter your website's address", "Copy one line of code into your website", "We check it's there, and you're connected"].map((t, i) => (
            <li key={t} className="flex items-start gap-2.5">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-soft text-[12px] font-semibold text-ink">{i + 1}</span>
              <span className="pt-0.5">{t}</span>
            </li>
          ))}
        </ol>
      </div>

      <h2 className="mt-9 text-[15px] font-semibold tracking-[-0.01em]">What you get</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {GETS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex gap-3 rounded-2xl bg-panel p-4 shadow-card">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-soft text-ink-2"><Icon className="size-4" /></span>
            <div>
              <p className="text-[14px] font-semibold">{title}</p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-ink-3">{text}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[12.5px] text-ink-3">Your website keeps working exactly as it does now. You still change its pages wherever it was built.</p>

      <Link href="/app/create?mode=url" className="group mt-8 flex items-center gap-3 rounded-2xl p-4 ring-1 ring-inset ring-line transition hover:bg-panel">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><Sparkles className="size-4" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-semibold">Want a fresh design instead?</span>
          <span className="block text-[13px] text-ink-3">We can rebuild your website from its address, then you edit it here.</span>
        </span>
        <ArrowRight className="size-4 shrink-0 text-ink-3 transition group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}
