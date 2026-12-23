import Link from "next/link";
import { ArrowRight, Globe, ImageIcon, LayoutTemplate, Link2 } from "lucide-react";
import { Showcase } from "@/components/app/Showcase";
import { StartChoice } from "@/components/app/StartChoice";
import { CONNECT_ON } from "@/lib/features";
export { PromptBar } from "@/components/app/PromptBar";

export const START = [
  ...(CONNECT_ON ? [{ href: "/app/connect", icon: Link2, title: "Use my existing website", text: "Keep the website you have and add our tools to it." }] : []),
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

/** The first screen for a workspace with no websites yet: Morgan asks one question with two answers. */
export function FirstRun({ firstName }: { firstName: string }) {
  return <StartChoice firstName={firstName} />;
}
