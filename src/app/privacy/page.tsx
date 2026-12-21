import type { Metadata } from "next";
import { VisitBeacon } from "@/components/marketing/VisitBeacon";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Chrome";
import { marketingHref } from "@/lib/domains";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How Work Office App collects, uses and protects personal information, for people who use Work Office App and for visitors to websites built with it.",
  alternates: { canonical: marketingHref("/privacy") },
};

const UPDATED = "10 December 2026";

type Section = { id: string; title: string; body: (string | string[])[] };

const SECTIONS: Section[] = [
  {
    id: "who", title: "Who we are",
    body: [
      "Work Office App is an online service for building a website with AI and running a small business from it. This policy explains what personal information we handle, why, and the choices you have.",
      "Our company details and privacy contact will be listed here shortly. Until then, you can reach us through your account or the contact details on our website.",
    ],
  },
  {
    id: "collect", title: "What we collect",
    body: [
      "Information you give us:",
      [
        "Account details, such as your name, email address and password (passwords are stored securely and we can never see them).",
        "Your business details and the content of your websites: text, images, settings and the descriptions you type in.",
        "Messages you send us and anything you write in our tools, such as notes, emails and replies.",
      ],
      "Information created when you use Work Office App:",
      [
        "Basic technical information, such as your browser, device type and the pages you open, used to keep the service working and secure.",
        "Visit counts for our own website and for your websites. These are counted without cookies, using a code that changes every day, so a visitor can't be followed from one day to the next.",
      ],
      "If you try Work Office App as a guest, we create a temporary account without an email address so your work can be saved.",
    ],
  },
  {
    id: "visitors", title: "Visitors to websites built with Work Office App",
    body: [
      "When someone visits a website built with Work Office App and fills in a form, such as an enquiry, booking, review or email sign-up, that information is stored for the website's owner. The business that owns the website decides how it is used, and we process it on their behalf.",
      "If you have a question about information you gave to a business through its website, please contact that business first. We will help them answer it.",
    ],
  },
  {
    id: "use", title: "How we use it",
    body: [
      [
        "To provide Work Office App: creating, saving, publishing and hosting your websites and running the apps you switch on.",
        "To keep your account and our service secure, and to prevent abuse.",
        "To answer your questions and tell you about important changes to the service.",
        "To understand, in total, how Work Office App is used so we can improve it.",
      ],
      "We do not sell your personal information, and we do not use the content of your websites to show you advertising.",
    ],
  },
  {
    id: "ai", title: "AI features",
    body: [
      "When you use an AI feature, such as building a website from a description, asking Morgan for help or giving a job to one of your AI employees, the text needed for that job is sent to our AI provider, Anthropic, to produce the result. This can include your business details and, for jobs like replying to an enquiry or review, the message you asked for help with.",
      "AI drafts are only suggestions. Nothing written by AI is sent to your customers or posted publicly until you choose to do so.",
    ],
  },
  {
    id: "providers", title: "Services we use",
    body: [
      "We use a small number of trusted providers to run Work Office App. They only handle information to provide their service to us:",
      [
        "Supabase, for accounts, sign-in and storing data.",
        "Vercel, for hosting our website and the websites you publish.",
        "Anthropic, for AI features.",
        "Unsplash, for the free stock photos shown on websites. Photos load from Unsplash, so your browser connects to their servers.",
        "Google Fonts, for the typefaces used on websites you build. Fonts load from Google, so your browser connects to their servers.",
      ],
      "Some of these providers may process information outside the UK. Where they do, we rely on the safeguards the law requires.",
    ],
  },
  {
    id: "cookies", title: "Cookies and storage on your device",
    body: [
      "We use essential cookies to keep you signed in and to protect your account. Without them, Work Office App can't work.",
      "We also save a few preferences in your browser, such as your chosen language and whether you have seen a welcome message. These stay on your device.",
      "We don't use advertising cookies or cookies that track you across other websites.",
    ],
  },
  {
    id: "keep", title: "How long we keep it",
    body: [
      "We keep your account information and website content for as long as your account is open. When you delete a website, or ask us to close your account, we delete the related information, except where we need to keep some of it for a limited time for legal, security or accounting reasons.",
    ],
  },
  {
    id: "rights", title: "Your rights",
    body: [
      "Depending on where you live, you may have the right to:",
      [
        "Ask for a copy of the personal information we hold about you.",
        "Ask us to correct it or delete it.",
        "Object to, or ask us to limit, how we use it.",
        "Ask us to move it to another service.",
      ],
      "You can update your details and delete your websites yourself in Work Office App. For anything else, including closing your account, contact us and we will respond as quickly as we can, and within the time the law requires. If you are in the UK, you can also complain to the Information Commissioner's Office (ICO).",
    ],
  },
  {
    id: "security", title: "Keeping it safe",
    body: [
      "Information is encrypted on its way to and from Work Office App. Access to data is limited by account and by role, so only the people you invite to your workspace can see your work.",
      "No service can promise perfect security, but we work hard to protect your information and will let you know if something goes wrong that affects you.",
    ],
  },
  {
    id: "children", title: "Children",
    body: ["Work Office App is meant for businesses and is not aimed at children under 16."],
  },
  {
    id: "changes", title: "Changes to this policy",
    body: ["If we make important changes, we will update the date at the top of this page and, where it matters, let you know in the app or by email."],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-[#fbfaf7] text-[#151420]">
      <VisitBeacon />
      <MarketingHeader section={{ label: "Privacy policy", href: marketingHref("/privacy") }} />
      <main className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-[220px_1fr]">
          <nav aria-label="On this page" className="hidden lg:block">
            <div className="sticky top-24">
              <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#77748a]">On this page</p>
              <ul className="mt-3 space-y-2 text-[14px]">
                {SECTIONS.map((s) => <li key={s.id}><a href={`#${s.id}`} className="text-[#4a4658] hover:text-[#151420]">{s.title}</a></li>)}
              </ul>
            </div>
          </nav>
          <article className="max-w-2xl">
            <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#7428ea]">Legal</p>
            <h1 className="mt-3 text-[2.4rem] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[3rem]">Privacy policy</h1>
            <p className="mt-4 text-[15px] text-[#77748a]">Last updated: {UPDATED}</p>
            <p className="mt-6 text-[17px] leading-relaxed text-[#4a4658]">
              Your privacy matters to us. This page explains, in plain English, what information Work Office App handles and how we look after it.
            </p>
            {SECTIONS.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-24 border-t border-black/[.07] pt-8 mt-10">
                <h2 className="text-[1.35rem] font-semibold tracking-tight">{s.title}</h2>
                <div className="mt-3 space-y-3 text-[15.5px] leading-relaxed text-[#4a4658]">
                  {s.body.map((b, i) =>
                    Array.isArray(b)
                      ? <ul key={i} className="list-disc space-y-1.5 ps-5 marker:text-[#b9b5c6]">{b.map((li) => <li key={li}>{li}</li>)}</ul>
                      : <p key={i}>{b}</p>,
                  )}
                </div>
              </section>
            ))}
          </article>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
