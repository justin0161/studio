"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Globe, ImageIcon, LayoutTemplate, Link2, Sparkles, Wand2 } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { ConnectForm } from "@/app/app/connect/ConnectForm";
import { PromptBar } from "@/components/app/PromptBar";
import { cn } from "@/lib/utils";

type Path = "connect" | "create";

const IDEAS = [
  "A cosy coffee shop in Bristol",
  "A personal trainer in Leeds",
  "A wedding photographer",
  "A dental clinic in London",
];

const CHOICES: { id: Path; icon: typeof Link2; title: string; text: string; points: string[] }[] = [
  {
    id: "connect",
    icon: Link2,
    title: "Connect my website",
    text: "I already have a website and want to keep it.",
    points: ["Works wherever it was built", "Visitor stats and enquiries here"],
  },
  {
    id: "create",
    icon: Sparkles,
    title: "Create a new website",
    text: "I need a website, or I want a fresh one.",
    points: ["Ready in under a minute", "We write the words and pick the photos"],
  },
];

/**
 * The start of everything: Ghozio asks one question with two answers.
 * Picking one opens the ways to do it, right here.
 */
export function StartChoice({ firstName, inspiration }: { firstName: string; inspiration?: ReactNode }) {
  const [path, setPath] = useState<Path | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  // Bring the options into view on small screens, where they open below the cards.
  useEffect(() => {
    if (!path || !panel.current) return;
    const r = panel.current.getBoundingClientRect();
    if (r.top > window.innerHeight * 0.75) panel.current.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [path]);

  const says = path === "connect"
    ? "Great, let's keep the website you have. What's its address?"
    : path === "create"
      ? "Lovely, let's build one. Tell me about your business in a sentence."
      : <>{firstName ? <span>{`Hi ${firstName}!`}</span> : <span>Hi!</span>}{" "}<span>I&apos;m Ghozio, your manager. Let&apos;s get your website sorted. Do you already have one?</span></>;

  return (
    <div className="animate-fade-up">
      <section className="relative isolate overflow-hidden rounded-[28px] bg-[linear-gradient(180deg,#f6f5ff_0%,var(--color-panel)_70%)] px-5 pb-8 pt-10 shadow-card ring-1 ring-inset ring-accent/10 sm:px-10 sm:pb-10 sm:pt-12 dark:bg-[linear-gradient(180deg,rgba(90,72,224,.14)_0%,var(--color-panel)_70%)]">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(40%_50%_at_50%_0%,rgba(130,121,210,.22),transparent),radial-gradient(30%_40%_at_88%_12%,rgba(125,211,252,.14),transparent)]" />

        {/* Ghozio asks */}
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <EmployeeAvatar id="caspa" mood={path ? "happy" : "idle"} className="size-24 sm:size-32" />
          <p className="mt-1 text-[12.5px] font-medium text-ink-3">Ghozio, your manager</p>
          <div className="relative mt-3 rounded-2xl bg-panel px-5 py-3.5 shadow-card ring-1 ring-inset ring-line/60">
            <span aria-hidden className="absolute -top-1.5 start-1/2 size-3 -translate-x-1/2 rotate-45 bg-panel ring-1 ring-line/60 [clip-path:polygon(0_0,100%_0,0_100%)] rtl:translate-x-1/2" />
            <p key={path ?? "ask"} aria-live="polite" className="animate-fade-up text-[clamp(1.05rem,2.6vw,1.35rem)] font-semibold leading-snug tracking-[-0.02em]">{says}</p>
          </div>
        </div>

        {/* The two answers */}
        <div role="group" aria-label="How do you want to start?" className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-2 sm:gap-4">
          {CHOICES.map((c) => {
            const on = path === c.id;
            return (
              <button key={c.id} type="button" onClick={() => setPath(on ? null : c.id)} aria-expanded={on} aria-controls="start-options"
                className={cn(
                  "group relative flex flex-col items-start rounded-2xl bg-panel p-5 text-start shadow-card ring-1 ring-inset transition duration-200 sm:p-6",
                  on ? "ring-2 ring-accent shadow-lift" : "ring-line/70 hover:-translate-y-0.5 hover:shadow-lift hover:ring-accent/40",
                  path && !on && "opacity-60 hover:opacity-100",
                )}>
                <span className={cn("flex size-11 items-center justify-center rounded-xl transition", on ? "bg-accent text-white" : "bg-accent-soft text-accent")}><c.icon className="size-5" /></span>
                <span className="mt-4 flex items-center gap-1.5 text-[17px] font-semibold tracking-[-0.015em]">{c.title}<ArrowRight className={cn("size-4 transition", on ? "rotate-90 text-accent" : "text-ink-3 group-hover:translate-x-0.5")} /></span>
                <span className="mt-1 text-[14px] text-ink-3">{c.text}</span>
                <span className="mt-3 flex flex-col gap-1">
                  {c.points.map((p) => <span key={p} className="flex items-center gap-1.5 text-[12.5px] text-ink-2"><Check className="size-3.5 text-good" />{p}</span>)}
                </span>
                {on && <span className="absolute end-4 top-4 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">Selected</span>}
              </button>
            );
          })}
        </div>

        {/* What opens once they pick */}
        <div id="start-options" ref={panel} className="mx-auto max-w-3xl scroll-mt-24">
          {path === "connect" && (
            <div key="connect" className="mt-5 animate-fade-up rounded-2xl bg-panel p-5 shadow-card ring-1 ring-inset ring-line/60 sm:p-6">
              <ConnectForm initialUrl="" />
              <ol className="mt-4 grid gap-2.5 text-[12.5px] text-ink-2 sm:grid-cols-3">
                {["Enter your website's address", "Copy one line of code into your website", "We check it's there, and you're connected"].map((t, i) => (
                  <li key={t} className="flex items-start gap-2">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-soft text-[11px] font-semibold text-ink">{i + 1}</span>
                    <span className="pt-px">{t}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-5 grid gap-2 border-t border-line pt-4 sm:grid-cols-2">
                <Option href="/app/create?mode=url" icon={Wand2} title="Redesign it instead" text="We rebuild your website from its address, modern and fast." />
                <Option href="/app/connect" icon={Globe} title="What do I get?" text="See everything connecting adds to your website." />
              </div>
            </div>
          )}

          {path === "create" && (
            <div key="create" className="mt-5 animate-fade-up rounded-2xl bg-panel p-5 shadow-card ring-1 ring-inset ring-line/60 sm:p-6">
              <PromptBar hero autoFocus />
              <div className="mt-3 flex flex-wrap gap-2">
                {IDEAS.map((i) => (
                  <Link key={i} href={`/app/create?prompt=${encodeURIComponent(i)}`} className="rounded-full bg-soft px-3 py-1.5 text-[12.5px] text-ink-2 transition hover:bg-accent-soft hover:text-accent">{i}</Link>
                ))}
              </div>
              <p className="mt-5 border-t border-line pt-4 text-[12.5px] font-medium text-ink-3">Or start another way</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <Option href="/app/templates" icon={LayoutTemplate} title="Pick a template" text="A finished design for your kind of business." />
                <Option href="/app/create?mode=image" icon={ImageIcon} title="Match a look I like" text="Upload a screenshot, we match its colours." />
                <Option href="/app/create?mode=url" icon={Wand2} title="Redesign my old one" text="Paste its address and we rebuild it." />
              </div>
            </div>
          )}

          {path && (
            <button type="button" onClick={() => setPath(null)} className="mx-auto mt-4 flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium text-ink-3 transition hover:text-ink">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />Back to both choices
            </button>
          )}
        </div>
      </section>

      {path === "create" && inspiration}
    </div>
  );
}

function Option({ href, icon: Icon, title, text }: { href: string; icon: typeof Link2; title: string; text: string }) {
  return (
    <Link href={href} className="group flex items-start gap-3 rounded-xl p-3 transition hover:bg-soft">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-soft text-ink-2 transition group-hover:bg-accent-soft group-hover:text-accent"><Icon className="size-4" /></span>
      <span className="min-w-0">
        <span className="flex items-center gap-1 text-[13.5px] font-medium">{title}<ArrowRight className="size-3 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100 rtl:rotate-180" /></span>
        <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-3">{text}</span>
      </span>
    </Link>
  );
}
