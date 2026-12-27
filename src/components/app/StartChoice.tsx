"use client";

import { CONNECT_ON, TEAM_ON } from "@/lib/features";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { ArrowRight, Globe, ImageIcon, LayoutTemplate, Link2, Loader2, MessageCircle, Rocket, Sparkles, Wand2 } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { askCaspa } from "@/components/helper/CaspaHelper";
import { connectWebsite } from "@/app/actions/connect";
import { routeStart } from "@/lib/start";
import { TEAM } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

const IDEAS = [
  "A cosy coffee shop in Bristol",
  "A personal trainer in Leeds",
  "A wedding photographer",
  "A plumber in Manchester",
];

const HOW = [
  { icon: MessageCircle, title: "Tell Morgan about your business", text: "One sentence is plenty." },
  { icon: Sparkles, title: "Your website is ready", text: "Maxxe builds one in under a minute." },
  { icon: Rocket, title: "Your AI team gets to work", text: "They learn your business and draft replies, posts and more for you to check." },
];

type Reply =
  | { kind: "website"; url: string; host: string }
  | { kind: "asked"; text: string }
  | { kind: "short" }
  | null;

/**
 * The start of everything: one box. Maxxe works out what you typed. A description builds the
 * website, a web address offers to connect or rebuild it, and a question opens his chat.
 */
export function StartChoice({ firstName }: { firstName: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [reply, setReply] = useState<Reply>(null);
  const [error, setError] = useState("");
  const [going, setGoing] = useState(false);
  const [connecting, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const build = (prompt: string) => {
    setGoing(true);
    router.push(`/app/create?prompt=${encodeURIComponent(prompt)}`);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const intent = routeStart(text);
    if (intent.kind === "describe") return build(intent.text);
    if (intent.kind === "question") { askCaspa(intent.text); setReply({ kind: "asked", text: intent.text }); return; }
    if (intent.kind === "website") { setReply(intent); return; }
    setReply({ kind: "short" });
    input.current?.focus();
  };

  const connect = (url: string) => {
    setError("");
    start(async () => {
      const r = await connectWebsite(url);
      if (!r.ok) { setError(r.error); return; }
      router.push(`/app/connect/${r.siteId}`);
    });
  };

  const hi = firstName ? `Hi ${firstName}!` : "Hi!";

  return (
    <div className="animate-fade-up">
      <section className="relative isolate overflow-hidden rounded-[28px] bg-[linear-gradient(180deg,#f6f5ff_0%,var(--color-panel)_70%)] px-5 pb-8 pt-10 shadow-card ring-1 ring-inset ring-accent/10 sm:px-10 sm:pb-10 sm:pt-12 dark:bg-[linear-gradient(180deg,rgba(108,71,255,.14)_0%,var(--color-panel)_70%)]">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(40%_50%_at_50%_0%,rgba(96,165,250,.22),transparent),radial-gradient(30%_40%_at_88%_12%,rgba(125,211,252,.14),transparent)]" />

        {/* Morgan asks */}
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <EmployeeAvatar id="caspa" mood={reply ? "happy" : "idle"} className="size-24 sm:size-32" />
          <p className="mt-1 text-[12.5px] font-medium text-ink-3">Morgan, your manager</p>
          <div className="relative mt-3 rounded-2xl bg-panel px-5 py-3.5 shadow-card ring-1 ring-inset ring-line/60">
            <span aria-hidden className="absolute -top-1.5 start-1/2 size-3 -translate-x-1/2 rotate-45 bg-panel ring-1 ring-line/60 [clip-path:polygon(0_0,100%_0,0_100%)] rtl:translate-x-1/2" />
            <p className="text-[clamp(1.05rem,2.6vw,1.35rem)] font-semibold leading-snug tracking-[-0.02em]">
              {`${hi} Tell me about your business and your AI team will get to work.`}
            </p>
            <p className="mt-1 text-[14px] text-ink-3">I&apos;ll set up your website in under a minute so the team can learn your business. Already have one? Just type its address.</p>
          </div>
        </div>

        {/* The one box */}
        <form onSubmit={submit} className="mx-auto mt-7 max-w-2xl">
          <div className="flex items-center gap-2 rounded-2xl bg-panel p-1.5 shadow-[0_0_0_1px_rgba(9,9,11,.09),0_1px_2px_rgba(9,9,11,.05),0_16px_40px_-18px_rgba(108,71,255,.45)] transition focus-within:shadow-[0_0_0_2px_rgba(108,71,255,.6),0_0_0_6px_rgba(108,71,255,.12),0_16px_40px_-18px_rgba(108,71,255,.5)]">
            <Sparkles className="ms-3 size-5 shrink-0 text-accent" />
            <label htmlFor="start-box" className="sr-only">Tell Morgan about your business, or type your web address</label>
            <input id="start-box" ref={input} autoFocus value={text} maxLength={4000} autoComplete="off"
              onChange={(e) => { setText(e.target.value); if (reply?.kind === "short") setReply(null); }}
              placeholder="e.g. A florist in Bath, or yourbusiness.co.uk"
              className="min-w-0 flex-1 bg-transparent px-1 py-3.5 text-[16px] text-ink outline-none placeholder:text-ink-3 sm:text-[17px]" />
            <button disabled={going} className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-ink px-5 text-[15px] font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-70">
              {going ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4 rtl:rotate-180" />}<span className="hidden sm:inline">Go</span>
            </button>
          </div>
        </form>

        {/* What Morgan says back */}
        <div aria-live="polite" className="mx-auto max-w-2xl">
          {reply?.kind === "short" && (
            <p className="mt-3 animate-fade-up text-center text-[14px] text-ink-2">{"Tell me a little more, like “a florist in Bath that does weddings”."}</p>
          )}
          {reply?.kind === "asked" && (
            <p className="mt-3 flex animate-fade-up items-center justify-center gap-2 text-center text-[14px] text-ink-2"><MessageCircle className="size-4 text-accent" />I&apos;m answering in the chat. When you&apos;re ready, tell me about your business here.</p>
          )}
          {reply?.kind === "website" && (
            <div className="mt-4 animate-fade-up rounded-2xl bg-panel p-4 shadow-card ring-1 ring-inset ring-accent/30 sm:p-5">
              <p className="flex items-center gap-2 text-[15px] font-semibold"><Globe className="size-4 text-accent" />{`Is ${reply.host} your website? What would you like?`}</p>
              <div className={cn("mt-3 grid gap-2", CONNECT_ON && "sm:grid-cols-2")}>
                {CONNECT_ON && <button type="button" onClick={() => connect(reply.url)} disabled={connecting}
                  className="flex items-start gap-3 rounded-xl bg-ink p-3.5 text-start text-on-ink transition hover:bg-ink-hover disabled:opacity-70">
                  {connecting ? <Loader2 className="mt-0.5 size-5 shrink-0 animate-spin" /> : <Link2 className="mt-0.5 size-5 shrink-0" />}
                  <span><span className="block text-[14.5px] font-semibold">{connecting ? "Reading your website…" : "Keep it and connect it"}</span><span className="block text-[12.5px] opacity-75">See visitors and get enquiries here.</span></span>
                </button>}
                <Link href={`/app/create?mode=url&url=${encodeURIComponent(reply.url)}`}
                  className="flex items-start gap-3 rounded-xl p-3.5 ring-1 ring-inset ring-line transition hover:bg-soft">
                  <Wand2 className="mt-0.5 size-5 shrink-0 text-accent" />
                  <span><span className="block text-[14.5px] font-semibold">Build me a better one</span><span className="block text-[12.5px] text-ink-3">Maxxe rebuilds it, modern and fast.</span></span>
                </Link>
              </div>
              {error && <p role="alert" className="mt-2 text-[13px] text-bad">{error}</p>}
            </div>
          )}
        </div>

        {/* One click ideas */}
        {!reply || reply.kind !== "website" ? (
          <div className="mx-auto mt-4 flex max-w-2xl flex-wrap justify-center gap-2">
            <span className="self-center text-[12.5px] text-ink-3">Try:</span>
            {IDEAS.map((i) => (
              <button key={i} type="button" onClick={() => build(i)} disabled={going}
                className="rounded-full bg-panel px-3 py-1.5 text-[12.5px] text-ink-2 shadow-card ring-1 ring-inset ring-line/60 transition hover:text-accent hover:ring-accent/40">{i}</button>
            ))}
          </div>
        ) : null}

        {/* How it works, so nothing is a surprise */}
        <ol className="mx-auto mt-9 grid max-w-3xl gap-3 sm:grid-cols-3">
          {HOW.map((h, i) => (
            <li key={h.title} className="flex items-start gap-3 rounded-2xl bg-panel/70 p-3.5 ring-1 ring-inset ring-line/50">
              <span className="relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <h.icon className="size-4" />
                <span className="absolute -end-1.5 -top-1.5 flex size-4.5 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-on-ink">{i + 1}</span>
              </span>
              <span className="min-w-0">
                <span className="block text-[13.5px] font-semibold leading-snug">{h.title}</span>
                <span className="block text-[12.5px] text-ink-3">{h.text}</span>
              </span>
            </li>
          ))}
        </ol>

        {/* The team that's waiting to start */}
        {TEAM_ON && <Link href="/app/employees" className="group mx-auto mt-6 flex w-fit flex-wrap items-center justify-center gap-3 rounded-2xl bg-panel/70 px-4 py-2.5 ring-1 ring-inset ring-line/50 transition hover:ring-accent/40">
          <span className="flex -space-x-2">
            {TEAM.map((m) => <EmployeeAvatar key={m.id} id={m.id} still className="size-9 rounded-full bg-panel ring-2 ring-panel" />)}
          </span>
          <span className="text-[13px] font-medium text-ink-2 group-hover:text-ink">Meet your AI team</span>
          <ArrowRight className="size-4 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-accent" />
        </Link>}

        {/* For people who'd rather browse */}
        <p className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[13px] text-ink-3">
          <span>Rather pick a design?</span>
          <Link href="/app/templates" className="inline-flex items-center gap-1.5 font-medium text-ink-2 hover:text-ink"><LayoutTemplate className="size-4" />Browse templates</Link>
          <Link href="/app/create?mode=image" className="inline-flex items-center gap-1.5 font-medium text-ink-2 hover:text-ink"><ImageIcon className="size-4" />Match a look I like</Link>
          <button type="button" onClick={() => askCaspa("How does Maxxe work?")} className="inline-flex items-center gap-1.5 font-medium text-ink-2 hover:text-ink"><MessageCircle className="size-4" />Ask Morgan a question</button>
        </p>
      </section>
    </div>
  );
}
