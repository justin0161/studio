import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import { JsonLd, MarketingFooter, MarketingHeader, StartCta } from "@/components/marketing/Chrome";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { DOMAINS, marketingHref } from "@/lib/domains";
import { QrTool } from "./QrTool";

const TITLE = "Free QR code generator: no sign-up, no expiry";
const DESCRIPTION = "Make a QR code for a website, Wi-Fi network, email, phone number or text message. Free, no sign-up, made in your browser, and the code never expires. Download as PNG or SVG.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} | Caspa Studio` },
  description: DESCRIPTION,
  metadataBase: DOMAINS?.marketing,
  alternates: { canonical: "/tools/qr-code-generator" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: "/tools/qr-code-generator", siteName: "Caspa Studio" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

const FAQ = [
  { q: "Is this QR code generator really free?", a: "Yes. There's no sign-up and no limit, and you can use the codes for anything, including printed menus, posters and business cards." },
  { q: "Will my QR code stop working?", a: "No. The code holds your link or details directly, rather than going through a redirect service, so it keeps working for as long as whatever it points to does." },
  { q: "Is what I type kept private?", a: "Yes. The code is made in your browser, so the details you type aren't sent to us." },
  { q: "Should I download PNG or SVG?", a: "PNG works everywhere, from Word documents to social posts. SVG stays sharp at any size, so it's best for printing on posters, signs and packaging." },
  { q: "How do I make a QR code for my Wi-Fi?", a: "Choose Wi-Fi, type your network name and password, and pick the security type (most home and business networks use WPA or WPA2). Guests scan it to join without typing the password." },
  { q: "Can I change where the code goes later?", a: "Not with this free tool, because the link is stored in the code itself. Caspa Studio websites include a QR Codes app where you can save and manage codes for your site." },
];

export default function QrToolPage() {
  return (
    <div className="min-h-dvh bg-white text-[#151420]">
      <VisitBeacon />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebApplication", name: "Caspa Studio QR code generator", applicationCategory: "UtilitiesApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "GBP" }, description: DESCRIPTION }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <MarketingHeader section={{ label: "Free tools", href: marketingHref("/tools") }} />
      <main>
        <section className="mx-auto max-w-6xl px-5 pb-10 pt-12 sm:px-8 sm:pt-16">
          <nav aria-label="Breadcrumb" className="text-[13px] text-[#77748a]"><a href={marketingHref("/tools")} className="hover:text-[#151420]">Free tools</a><span className="mx-2">/</span><span>QR code generator</span></nav>
          <h1 className="mt-4 max-w-3xl text-[2.4rem] font-semibold leading-[1.04] tracking-[-0.045em] text-balance sm:text-[3.4rem]">Free QR code generator</h1>
          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[#4a4658]">Make a QR code for your website, Wi-Fi, email, phone or a text message. No sign-up, and it never expires.</p>
        </section>
        <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8"><QrTool /></section>
        <section className="border-t border-black/[.06]">
          <div className="mx-auto max-w-3xl px-5 py-20 sm:px-8">
            <h2 className="text-[1.9rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">Questions about QR codes</h2>
            <div className="mt-8 divide-y divide-black/[.07] border-y border-black/[.07]">
              {FAQ.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-semibold [&::-webkit-details-marker]:hidden">{f.q}<ChevronDown className="size-5 shrink-0 text-[#77748a] transition group-open:rotate-180" /></summary>
                  <p className="mt-3 text-[15.5px] leading-relaxed text-[#4a4658]">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <StartCta title="Need a website for that QR code to open?" text="Describe your business in a sentence and Caspa Studio builds the whole site. Free to start." />
      </main>
      <MarketingFooter />
    </div>
  );
}
