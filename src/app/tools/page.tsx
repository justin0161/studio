import type { Metadata } from "next";
import { ArrowRight, BookOpenCheck, Bot, ClipboardList, Code2, Contrast, CreditCard, FileText, Globe, Lightbulb, Link2, Megaphone, PenTool, QrCode, Search, Tag, type LucideIcon } from "lucide-react";
import type { ToolKind } from "@/lib/content/tools";
import { TOOL_PAGES } from "@/lib/content/registry";
import { MarketingFooter, MarketingHeader, StartCta } from "@/components/marketing/Chrome";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { DOMAINS, marketingHref } from "@/lib/domains";

const TITLE = "Free tools for small businesses";
const DESCRIPTION = "Free tools to start and grow a small business: business name generator, logo maker, domain checker, business plan generator, business cards and more. No sign-up.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | Caspa Studio` },
  description: DESCRIPTION,
  metadataBase: DOMAINS?.marketing,
  alternates: { canonical: "/tools" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: "/tools", siteName: "Caspa Studio" },
  robots: { index: true, follow: true },
};

const ICONS: Record<ToolKind, LucideIcon> = {
  serp: Search, contrast: Contrast, schema: Code2, plain: BookOpenCheck, utm: Link2,
  names: Tag, "ai-names": Bot, "website-names": Globe, logo: PenTool, ideas: Lightbulb, domain: Search, plan: ClipboardList, slogan: Megaphone, card: CreditCard, describe: FileText,
};
const START: ToolKind[] = ["names", "ai-names", "logo", "domain", "ideas", "plan", "slogan", "card", "website-names", "describe"];

const card = (t: (typeof TOOL_PAGES)[number]) => ({ href: `/tools/${t.slug}`, icon: ICONS[t.tool], name: t.name, text: t.blurb });
const GROUPS = [
  { title: "Start your business", text: "Find an idea, a name and a look, then plan it out.", tools: START.map((k) => TOOL_PAGES.find((t) => t.tool === k)).filter((t) => !!t).map(card) },
  { title: "Get found and grow", text: "Tools for your website, search results and marketing.", tools: [
    { href: "/tools/qr-code-generator", icon: QrCode, name: "QR code generator", text: "QR codes for your website, Wi-Fi, email, phone or texts. Download as PNG or SVG." },
    ...TOOL_PAGES.filter((t) => !START.includes(t.tool)).map(card),
  ] },
];

export default function ToolsIndex() {
  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      <MarketingHeader section={{ label: "Free tools", href: marketingHref("/tools") }} />
      <main>
        <section className="mx-auto max-w-6xl px-5 pb-10 pt-16 sm:px-8 sm:pt-24">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#77748a]">Free tools</p>
          <h1 className="mt-4 max-w-3xl text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.045em] text-balance sm:text-[3.6rem]">Free tools for small businesses</h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-[#4a4658]">Everything you need to start a business and get it online: names, logos, domains, plans and more. Free, no sign-up, use them as often as you like.</p>
        </section>
        {GROUPS.map((g) => (
        <section key={g.title} className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
          <h2 className="text-[1.6rem] font-semibold tracking-[-0.03em]">{g.title}</h2>
          <p className="mt-1 text-[15.5px] text-[#4a4658]">{g.text}</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {g.tools.map((t) => (
            <a key={t.href} href={marketingHref(t.href)} className="group flex flex-col rounded-[24px] bg-[#f6f5f2] p-7 transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-24px_rgba(17,17,24,.35)]">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-[#151420] text-white"><t.icon className="size-5" /></span>
              <h3 className="mt-5 text-[1.3rem] font-semibold tracking-[-0.02em]">{t.name}</h3>
              <p className="mt-2 flex-1 text-[15px] leading-relaxed text-[#4a4658]">{t.text}</p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-[14.5px] font-semibold">Open the tool<ArrowRight className="size-4 transition group-hover:translate-x-0.5" /></span>
            </a>
          ))}
          </div>
        </section>
        ))}
        <StartCta title="The best free tool: a whole website." text="Describe your business in a sentence and Caspa Studio builds it. Free to start, no card needed." />
      </main>
      <MarketingFooter />
    </div>
  );
}
