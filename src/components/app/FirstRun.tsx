import Link from "next/link";
import { ArrowRight, Globe, ImageIcon, LayoutTemplate, Link2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Showcase } from "@/components/app/Showcase";

const IDEAS = [
  "A cosy coffee shop in Bristol",
  "A personal trainer in Leeds",
  "A wedding photographer",
  "A dental clinic in London",
];

export function PromptBar({ hero }: { hero?: boolean }) {
  return (
    <form action="/app/create" method="get"
      className={cn("group relative flex w-full items-center gap-2 rounded-2xl bg-panel p-1.5 shadow-[0_0_0_1px_rgba(9,9,11,.09),0_1px_2px_rgba(9,9,11,.05),0_12px_32px_-16px_rgba(90,72,224,.35)] transition focus-within:shadow-[0_0_0_1px_rgba(90,72,224,.55),0_0_0_4px_rgba(90,72,224,.12),0_12px_32px_-16px_rgba(90,72,224,.45)]")}>
      <Sparkles className={cn("ms-2.5 shrink-0 text-accent", hero ? "size-5" : "size-[18px]")} />
      <label htmlFor="home-prompt" className="sr-only">Describe the website you want</label>
      <input id="home-prompt" name="prompt" required minLength={8} maxLength={4000} autoComplete="off"
        placeholder={hero ? "Describe your business, e.g. a florist in Bath…" : "Describe a business, e.g. a florist in Bath…"}
        className={cn("min-w-0 flex-1 bg-transparent px-1 text-ink outline-none placeholder:text-ink-3", hero ? "py-3 text-[16px]" : "py-2 text-[14.5px]")} />
      <button className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-ink font-medium text-on-ink transition hover:bg-ink-hover", hero ? "h-11 px-5 text-[14.5px]" : "h-9 px-3.5 text-[13.5px]")}>
        <span className="hidden sm:inline">{hero ? "Build my website" : "Build"}</span><ArrowRight className="size-4" />
      </button>
    </form>
  );
}

export const START = [
  { href: "/app/connect", icon: Link2, title: "Use my existing website", text: "Keep the website you have and add our tools to it." },
  { href: "/app/create?mode=url", icon: Globe, title: "Redesign my website", text: "Paste your current address and we rebuild it, modern and fast." },
  { href: "/app/create?mode=image", icon: ImageIcon, title: "Match a look I like", text: "Upload a screenshot and we match its colours and feel." },
  { href: "/app/templates", icon: LayoutTemplate, title: "Start from a template", text: "Pick a finished design made for your kind of business." },
];

export function StartOptions() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {START.map((o) => (
        <Link key={o.href} href={o.href} className="group flex items-start gap-3.5 rounded-2xl bg-panel p-4 shadow-card transition duration-200 hover:-translate-y-0.5 hover:shadow-lift">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-soft text-ink-2 transition group-hover:bg-accent-soft group-hover:text-accent"><o.icon className="size-[17px]" /></span>
          <span>
            <span className="flex items-center gap-1 text-[14px] font-medium">{o.title}<ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" /></span>
            <span className="mt-0.5 block text-[13px] leading-snug text-ink-3">{o.text}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

/** The first screen for a workspace with no websites yet: one clear thing to do. */
export function FirstRun({ firstName }: { firstName: string }) {
  return (
      <div className="animate-fade-up">
        <div className="relative overflow-hidden rounded-3xl bg-[linear-gradient(180deg,#f6f5ff_0%,#ffffff_100%)] px-5 pb-12 pt-14 text-center ring-1 ring-inset ring-accent/10 sm:px-10 sm:pb-16 sm:pt-20">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(40%_50%_at_50%_0%,rgba(130,121,210,.22),transparent),radial-gradient(30%_40%_at_85%_10%,rgba(195,190,233,.18),transparent),radial-gradient(30%_40%_at_15%_15%,rgba(125,211,252,.16),transparent)]" />
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(90,72,224,.06)_1px,transparent_1px),linear-gradient(90deg,rgba(90,72,224,.06)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(60%_60%_at_50%_30%,black,transparent)]" />
          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-panel px-3 py-1 text-[12.5px] font-medium text-ink-2 shadow-card">
              <span className="size-1.5 rounded-full bg-accent" />Your website, ready in under a minute
            </span>
            <h1 className="mt-6 text-[2.4rem] font-semibold leading-[1.04] tracking-[-0.045em] sm:text-[3.4rem]">
              {firstName ? <>Hi {firstName}, what are we building today?</> : <>What are we building today?</>}
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-[16px] leading-relaxed text-ink-3">Describe your business in a sentence. We design the pages, write the words and choose the photos.</p>
            <div className="mt-8 text-start"><PromptBar hero /></div>
            <p className="mt-3 text-[14px] text-ink-2">
              {"Already have a website? "}
              <Link href="/app/connect" className="inline-flex items-center gap-1 font-semibold text-accent underline-offset-4 hover:underline">Use your existing website<ArrowRight className="size-3.5" /></Link>
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {IDEAS.map((i) => (
                <Link key={i} href={`/app/create?prompt=${encodeURIComponent(i)}`} className="rounded-full bg-panel px-3 py-1.5 text-[12.5px] text-ink-2 shadow-card transition hover:text-ink hover:shadow-lift">{i}</Link>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-6"><StartOptions /></div>
        <Showcase />
      </div>
      );
}
