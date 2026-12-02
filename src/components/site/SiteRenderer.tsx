import type { CSSProperties, ReactNode } from "react";
import type {
  ContactProps, CtaProps, FaqProps, FeaturesProps, GalleryProps, HeroProps, Link, Page, PricingProps, Section,
  SiteDoc, StatsProps, TeamProps, TestimonialsProps, TextImageProps, Tone,
} from "@/lib/site/schema";
import { fontHref, themeVars } from "@/lib/site/theme";
import { SITE_ICONS } from "./icons";
import { ContactForm } from "./ContactForm";
import { Check, Quote } from "lucide-react";

export type RenderMode = "public" | "preview" | "editor" | "thumb";

type Ctx = { basePath: string; mode: RenderMode; siteId: string | null; pagePath: string };

function resolveHref(href: string, ctx: Ctx) {
  if (href.startsWith("/") && !href.startsWith("//")) return (ctx.basePath + (href === "/" ? "" : href)) || "/";
  return href;
}

function SiteLink({ link, ctx, className, style }: { link: Link; ctx: Ctx; className?: string; style?: CSSProperties }) {
  if (!link.label) return null;
  const href = resolveHref(link.href, ctx);
  const external = /^https?:/.test(href);
  return (
    <a href={href} className={className} style={style} data-track="cta" {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {link.label}
    </a>
  );
}

const TONE_VARS: Record<Tone, Record<string, string>> = {
  default: { "--t-bg": "var(--s-bg)", "--t-fg": "var(--s-text)", "--t-muted": "var(--s-muted)", "--t-card": "var(--s-surface)", "--t-border": "var(--s-border)", "--t-accent": "var(--s-primary)" },
  muted: { "--t-bg": "var(--s-surface)", "--t-fg": "var(--s-text)", "--t-muted": "var(--s-muted)", "--t-card": "var(--s-bg)", "--t-border": "var(--s-border)", "--t-accent": "var(--s-primary)" },
  primary: { "--t-bg": "var(--s-primary)", "--t-fg": "var(--s-on-primary)", "--t-muted": "color-mix(in srgb, var(--s-on-primary) 78%, transparent)", "--t-card": "color-mix(in srgb, var(--s-on-primary) 12%, transparent)", "--t-border": "color-mix(in srgb, var(--s-on-primary) 22%, transparent)", "--t-accent": "var(--s-on-primary)" },
  dark: { "--t-bg": "var(--s-dark)", "--t-fg": "var(--s-on-dark)", "--t-muted": "var(--s-on-dark-muted)", "--t-card": "color-mix(in srgb, var(--s-on-dark) 7%, transparent)", "--t-border": "color-mix(in srgb, var(--s-on-dark) 14%, transparent)", "--t-accent": "var(--s-primary)" },
};

const PAD = { sm: "py-10 @3xl:py-14", md: "py-16 @3xl:py-24", lg: "py-24 @3xl:py-36" };

const btnPrimary =
  "inline-flex items-center justify-center rounded-[calc(var(--s-radius)*0.7)] px-6 py-3 text-[15px] font-semibold transition hover:opacity-90";
const btnGhost =
  "inline-flex items-center justify-center rounded-[calc(var(--s-radius)*0.7)] border px-6 py-3 text-[15px] font-semibold transition hover:opacity-80";

function primaryBtnStyle(tone: Tone): CSSProperties {
  return tone === "primary"
    ? { background: "var(--s-on-primary)", color: "var(--s-primary)" }
    : { background: "var(--s-primary)", color: "var(--s-on-primary)" };
}

const H2 = "text-3xl font-semibold leading-tight tracking-tight @3xl:text-[2.6rem] [font-family:var(--s-heading)] text-balance";

function Heading({ title, sub, align, eyebrow }: { title: string; sub?: string; align: "left" | "center"; eyebrow?: string }) {
  if (!title && !sub) return null;
  return (
    <div className={align === "center" ? "mx-auto mb-12 max-w-2xl text-center" : "mb-12 max-w-2xl"}>
      {eyebrow && <p className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--t-accent)]">{eyebrow}</p>}
      {title && <h2 className={H2}>{title}</h2>}
      {sub && <p className="mt-4 text-lg leading-relaxed text-[var(--t-muted)] text-pretty">{sub}</p>}
    </div>
  );
}

function Img({ src, alt, className }: { src: string; alt: string; className?: string }) {
  if (!src) {
    return <div className={(className ?? "") + " bg-[linear-gradient(135deg,var(--s-surface),color-mix(in_srgb,var(--s-primary)_25%,var(--s-surface)))]"} aria-hidden />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={className + " object-cover"} />;
}

// ------------------------------------------------------------------ sections

function Hero({ p, s, ctx }: { p: HeroProps; s: Section; ctx: Ctx }) {
  const tone = s.style.tone;
  if (p.layout === "image-bg") {
    return (
      <div className="relative isolate overflow-hidden">
        <Img src={p.image} alt="" className="absolute inset-0 -z-10 h-full w-full" />
        <div className="absolute inset-0 -z-10 bg-black/55" />
        <div className={`mx-auto max-w-6xl px-6 ${PAD[s.style.padding]} @3xl:py-40 text-white ${s.style.align === "center" ? "text-center" : ""}`}>
          {p.eyebrow && <p className="mb-4 text-sm font-semibold uppercase tracking-[0.16em] text-white/80">{p.eyebrow}</p>}
          <h1 className={`text-4xl font-semibold leading-[1.05] tracking-tight @3xl:text-6xl [font-family:var(--s-heading)] text-balance ${s.style.align === "center" ? "mx-auto max-w-3xl" : "max-w-3xl"}`}>{p.heading}</h1>
          {p.subheading && <p className={`mt-6 text-lg leading-relaxed text-white/85 @3xl:text-xl ${s.style.align === "center" ? "mx-auto max-w-2xl" : "max-w-2xl"}`}>{p.subheading}</p>}
          <div className={`mt-10 flex flex-wrap gap-3 ${s.style.align === "center" ? "justify-center" : ""}`}>
            <SiteLink link={p.primaryCta} ctx={ctx} className={btnPrimary} style={{ background: "var(--s-primary)", color: "var(--s-on-primary)" }} />
            <SiteLink link={p.secondaryCta} ctx={ctx} className={btnGhost + " border-white/40 text-white"} />
          </div>
        </div>
      </div>
    );
  }
  const centered = p.layout === "centered";
  return (
    <div className={`mx-auto max-w-6xl px-6 ${PAD[s.style.padding]}`}>
      <div className={centered ? "mx-auto max-w-3xl text-center" : "grid items-center gap-12 @3xl:grid-cols-2"}>
        <div>
          {p.eyebrow && <p className="mb-4 text-sm font-semibold uppercase tracking-[0.16em] text-[var(--t-accent)]">{p.eyebrow}</p>}
          <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight @3xl:text-[3.6rem] [font-family:var(--s-heading)] text-balance">{p.heading}</h1>
          {p.subheading && <p className="mt-6 text-lg leading-relaxed text-[var(--t-muted)] @3xl:text-xl text-pretty">{p.subheading}</p>}
          <div className={`mt-10 flex flex-wrap gap-3 ${centered ? "justify-center" : ""}`}>
            <SiteLink link={p.primaryCta} ctx={ctx} className={btnPrimary} style={primaryBtnStyle(tone)} />
            <SiteLink link={p.secondaryCta} ctx={ctx} className={btnGhost + " border-[var(--t-border)]"} />
          </div>
        </div>
        {centered ? (
          p.image && <Img src={p.image} alt="" className="mt-14 aspect-[16/8] w-full rounded-[var(--s-radius)]" />
        ) : (
          <Img src={p.image} alt="" className="aspect-[4/3.4] w-full rounded-[var(--s-radius)] shadow-xl" />
        )}
      </div>
    </div>
  );
}

function Features({ p, s }: { p: FeaturesProps; s: Section }) {
  const cols = { 2: "@2xl:grid-cols-2", 3: "@2xl:grid-cols-2 @4xl:grid-cols-3", 4: "@2xl:grid-cols-2 @4xl:grid-cols-4" }[p.columns];
  return (
    <div className={`mx-auto max-w-6xl px-6 ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} sub={p.subheading} align={s.style.align} />
      <div className={`grid gap-5 ${cols}`}>
        {p.items.map((it, i) => {
          const Icon = SITE_ICONS[it.icon];
          return (
            <div key={i} className="rounded-[var(--s-radius)] border border-[var(--t-border)] bg-[var(--t-card)] p-7">
              <div className="mb-5 inline-flex size-11 items-center justify-center rounded-[calc(var(--s-radius)*0.7)] bg-[color-mix(in_srgb,var(--t-accent)_14%,transparent)] text-[var(--t-accent)]">
                <Icon className="size-5" strokeWidth={1.8} />
              </div>
              <h3 className="text-lg font-semibold [font-family:var(--s-heading)]">{it.title}</h3>
              <p className="mt-2 leading-relaxed text-[var(--t-muted)]">{it.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TextImage({ p, s, ctx }: { p: TextImageProps; s: Section; ctx: Ctx }) {
  return (
    <div className={`mx-auto max-w-6xl px-6 ${PAD[s.style.padding]}`}>
      <div className="grid items-center gap-12 @3xl:grid-cols-2 @3xl:gap-16">
        <div className={p.imageSide === "left" ? "@3xl:order-2" : ""}>
          {p.eyebrow && <p className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--t-accent)]">{p.eyebrow}</p>}
          {p.heading && <h2 className={H2}>{p.heading}</h2>}
          {p.text && <div className="mt-5 space-y-4 text-lg leading-relaxed text-[var(--t-muted)]">{p.text.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}</div>}
          {p.bullets.length > 0 && (
            <ul className="mt-6 space-y-3">
              {p.bullets.map((b, i) => (
                <li key={i} className="flex gap-3"><Check className="mt-1 size-5 shrink-0 text-[var(--t-accent)]" /><span>{b}</span></li>
              ))}
            </ul>
          )}
          {p.cta.label && <div className="mt-8"><SiteLink link={p.cta} ctx={ctx} className={btnPrimary} style={primaryBtnStyle(s.style.tone)} /></div>}
        </div>
        <Img src={p.image} alt={p.heading} className="aspect-[4/3.2] w-full rounded-[var(--s-radius)]" />
      </div>
    </div>
  );
}

function Stats({ p, s }: { p: StatsProps; s: Section }) {
  return (
    <div className={`mx-auto max-w-6xl px-6 ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} align={s.style.align} />
      <div className="grid grid-cols-2 gap-8 @3xl:flex @3xl:justify-center @3xl:gap-6">
        {p.items.map((it, i) => (
          <div key={i} className="text-center @3xl:flex-1">
            <p className="text-4xl font-semibold tracking-tight @3xl:text-5xl [font-family:var(--s-heading)] text-[var(--t-accent)]">{it.value}</p>
            <p className="mt-2 text-[var(--t-muted)]">{it.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Gallery({ p, s }: { p: GalleryProps; s: Section }) {
  return (
    <div className={`mx-auto max-w-6xl px-6 ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} sub={p.subheading} align={s.style.align} />
      <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-3 @3xl:gap-4">
        {p.images.map((im, i) => (
          <figure key={i} className="group overflow-hidden rounded-[var(--s-radius)]">
            <Img src={im.src} alt={im.caption} className="aspect-[4/3] w-full transition duration-500 group-hover:scale-[1.03]" />
            {im.caption && <figcaption className="mt-2 text-sm text-[var(--t-muted)]">{im.caption}</figcaption>}
          </figure>
        ))}
      </div>
    </div>
  );
}

function Testimonials({ p, s }: { p: TestimonialsProps; s: Section }) {
  return (
    <div className={`mx-auto max-w-6xl px-6 ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} align={s.style.align} />
      <div className="grid gap-5 @3xl:grid-cols-3">
        {p.items.map((t, i) => (
          <figure key={i} className="flex flex-col rounded-[var(--s-radius)] border border-[var(--t-border)] bg-[var(--t-card)] p-7">
            <Quote className="size-7 text-[var(--t-accent)] opacity-70" />
            <blockquote className="mt-4 flex-1 text-[17px] leading-relaxed">{t.quote}</blockquote>
            <figcaption className="mt-6">
              <p className="font-semibold">{t.name}</p>
              {t.role && <p className="text-sm text-[var(--t-muted)]">{t.role}</p>}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

function Pricing({ p, s, ctx }: { p: PricingProps; s: Section; ctx: Ctx }) {
  return (
    <div className={`mx-auto max-w-6xl px-6 ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} sub={p.subheading} align={s.style.align} />
      <div className={`grid gap-5 ${p.plans.length >= 3 ? "@3xl:grid-cols-3" : "@3xl:grid-cols-2"} ${p.plans.length === 4 ? "@5xl:grid-cols-4" : ""}`}>
        {p.plans.map((pl, i) => (
          <div key={i} className={`flex flex-col rounded-[var(--s-radius)] border p-7 ${pl.highlighted ? "border-[var(--s-primary)] shadow-xl ring-1 ring-[var(--s-primary)]" : "border-[var(--t-border)]"} bg-[var(--t-card)]`}>
            <p className="font-semibold">{pl.name}</p>
            {pl.description && <p className="mt-1 text-sm text-[var(--t-muted)]">{pl.description}</p>}
            <p className="mt-5 text-4xl font-semibold tracking-tight [font-family:var(--s-heading)]">{pl.price}<span className="text-base font-normal text-[var(--t-muted)]">{pl.period}</span></p>
            <ul className="mt-6 flex-1 space-y-3 text-[15px]">
              {pl.features.map((f, j) => <li key={j} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-[var(--t-accent)]" />{f}</li>)}
            </ul>
            <SiteLink link={pl.cta} ctx={ctx} className={btnPrimary + " mt-8 w-full"} style={pl.highlighted ? { background: "var(--s-primary)", color: "var(--s-on-primary)" } : { border: "1px solid var(--t-border)" }} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Team({ p, s }: { p: TeamProps; s: Section }) {
  return (
    <div className={`mx-auto max-w-6xl px-6 ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} sub={p.subheading} align={s.style.align} />
      <div className="grid grid-cols-2 gap-6 @3xl:grid-cols-3 @5xl:grid-cols-4">
        {p.members.map((m, i) => (
          <div key={i}>
            <Img src={m.image} alt={m.name} className="aspect-[4/5] w-full rounded-[var(--s-radius)]" />
            <p className="mt-4 font-semibold">{m.name}</p>
            <p className="text-sm text-[var(--t-muted)]">{m.role}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Faq({ p, s }: { p: FaqProps; s: Section }) {
  return (
    <div className={`mx-auto max-w-3xl px-6 ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} align={s.style.align} />
      <div className="divide-y divide-[var(--t-border)] border-y border-[var(--t-border)]">
        {p.items.map((q, i) => (
          <details key={i} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">
              {q.q}
              <span className="text-2xl leading-none text-[var(--t-accent)] transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 leading-relaxed text-[var(--t-muted)]">{q.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

function Cta({ p, s, ctx }: { p: CtaProps; s: Section; ctx: Ctx }) {
  return (
    <div className={`mx-auto max-w-4xl px-6 ${PAD[s.style.padding]} ${s.style.align === "center" ? "text-center" : ""}`}>
      <h2 className={H2}>{p.heading}</h2>
      {p.text && <p className={`mt-4 text-lg text-[var(--t-muted)] ${s.style.align === "center" ? "mx-auto max-w-2xl" : "max-w-2xl"}`}>{p.text}</p>}
      <div className="mt-8"><SiteLink link={p.button} ctx={ctx} className={btnPrimary} style={primaryBtnStyle(s.style.tone)} /></div>
    </div>
  );
}

function Contact({ p, s, ctx }: { p: ContactProps; s: Section; ctx: Ctx }) {
  const details = [
    p.email && { label: "Email", value: p.email, href: `mailto:${p.email}` },
    p.phone && { label: "Phone", value: p.phone, href: `tel:${p.phone.replace(/[^\d+]/g, "")}` },
    p.address && { label: "Address", value: p.address },
    p.hours && { label: "Opening hours", value: p.hours },
  ].filter(Boolean) as { label: string; value: string; href?: string }[];
  return (
    <div className={`mx-auto max-w-6xl px-6 ${PAD[s.style.padding]}`} id="contact">
      <div className="grid gap-12 @3xl:grid-cols-2">
        <div>
          <h2 className={H2}>{p.heading}</h2>
          {p.text && <p className="mt-4 text-lg leading-relaxed text-[var(--t-muted)]">{p.text}</p>}
          <dl className="mt-8 space-y-5">
            {details.map((d) => (
              <div key={d.label}>
                <dt className="text-sm font-medium uppercase tracking-wider text-[var(--t-muted)]">{d.label}</dt>
                <dd className="mt-1 whitespace-pre-line text-lg">{d.href ? <a href={d.href} className="underline-offset-4 hover:underline">{d.value}</a> : d.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="text-[var(--s-text)]">
          <ContactForm siteId={ctx.siteId} path={ctx.pagePath} title={p.formTitle} submitLabel={p.submitLabel} showPhone={p.showPhoneField} live={ctx.mode === "public"} />
        </div>
      </div>
    </div>
  );
}

export function SectionView({ section, ctx }: { section: Section; ctx: Ctx }) {
  const s = section;
  let body: ReactNode = null;
  switch (s.type) {
    case "hero": body = <Hero p={s.props as HeroProps} s={s} ctx={ctx} />; break;
    case "features": body = <Features p={s.props as FeaturesProps} s={s} />; break;
    case "textImage": body = <TextImage p={s.props as TextImageProps} s={s} ctx={ctx} />; break;
    case "stats": body = <Stats p={s.props as StatsProps} s={s} />; break;
    case "gallery": body = <Gallery p={s.props as GalleryProps} s={s} />; break;
    case "testimonials": body = <Testimonials p={s.props as TestimonialsProps} s={s} />; break;
    case "pricing": body = <Pricing p={s.props as PricingProps} s={s} ctx={ctx} />; break;
    case "team": body = <Team p={s.props as TeamProps} s={s} />; break;
    case "faq": body = <Faq p={s.props as FaqProps} s={s} />; break;
    case "cta": body = <Cta p={s.props as CtaProps} s={s} ctx={ctx} />; break;
    case "contact": body = <Contact p={s.props as ContactProps} s={s} ctx={ctx} />; break;
  }
  return (
    <section style={{ ...TONE_VARS[s.style.tone], background: "var(--t-bg)", color: "var(--t-fg)" } as CSSProperties}>
      {body}
    </section>
  );
}

// ------------------------------------------------------------------ shell

export function SiteShell({
  doc, page, ctx, showBranding, children,
}: { doc: SiteDoc; page: Page; ctx: Ctx; showBranding: boolean; children: ReactNode }) {
  const navPages = doc.pages;
  return (
    <div
      className="@container min-h-full w-full antialiased [font-family:var(--s-body)]"
      style={{ ...themeVars(doc.theme), background: "var(--s-bg)", color: "var(--s-text)" } as CSSProperties}
    >
      <link rel="stylesheet" href={fontHref(doc.theme)} precedence="default" />
      <header className="sticky top-0 z-30 border-b border-[var(--s-border)] bg-[color-mix(in_srgb,var(--s-bg)_88%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-6">
          <a href={resolveHref("/", ctx)} className="flex min-w-0 items-center gap-2.5 text-lg font-semibold tracking-tight [font-family:var(--s-heading)]">
            {doc.brand.logoUrl
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={doc.brand.logoUrl} alt={doc.brand.name} className="h-8 w-auto" />
              : <span className="truncate">{doc.brand.name}</span>}
          </a>
          <nav className="hidden items-center gap-7 text-[15px] @3xl:flex">
            {navPages.map((p) => (
              <a key={p.id} href={resolveHref("/" + p.slug, ctx)} className={`transition hover:text-[var(--s-primary)] ${p.id === page.id ? "font-semibold text-[var(--s-text)]" : "text-[var(--s-muted)]"}`}>{p.title}</a>
            ))}
            {doc.nav.showCta && <SiteLink link={doc.nav.cta} ctx={ctx} className="rounded-[calc(var(--s-radius)*0.7)] bg-[var(--s-primary)] px-4 py-2 font-semibold text-[var(--s-on-primary)] transition hover:opacity-90" />}
          </nav>
          <details className="relative @3xl:hidden">
            <summary className="flex size-10 cursor-pointer list-none items-center justify-center rounded-lg border border-[var(--s-border)]" aria-label="Menu">
              <span className="block h-0.5 w-4 bg-current shadow-[0_5px_0_currentColor,0_-5px_0_currentColor]" />
            </summary>
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-[var(--s-border)] bg-[var(--s-bg)] p-2 shadow-xl">
              {navPages.map((p) => (
                <a key={p.id} href={resolveHref("/" + p.slug, ctx)} className="block rounded-lg px-3 py-2.5 hover:bg-[var(--s-surface)]">{p.title}</a>
              ))}
              {doc.nav.showCta && <SiteLink link={doc.nav.cta} ctx={ctx} className="mt-1 block rounded-lg bg-[var(--s-primary)] px-3 py-2.5 text-center font-semibold text-[var(--s-on-primary)]" />}
            </div>
          </details>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t border-[var(--s-border)] bg-[var(--s-surface)]">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 @3xl:grid-cols-3">
          <div>
            <p className="text-lg font-semibold [font-family:var(--s-heading)]">{doc.brand.name}</p>
            {doc.brand.tagline && <p className="mt-2 text-sm text-[var(--s-muted)]">{doc.brand.tagline}</p>}
          </div>
          <div className="space-y-1.5 text-sm">
            {navPages.map((p) => <a key={p.id} href={resolveHref("/" + p.slug, ctx)} className="block text-[var(--s-muted)] hover:text-[var(--s-text)]">{p.title}</a>)}
          </div>
          <div className="space-y-1.5 text-sm text-[var(--s-muted)]">
            {doc.footer.email && <a href={`mailto:${doc.footer.email}`} className="block hover:text-[var(--s-text)]">{doc.footer.email}</a>}
            {doc.footer.phone && <p>{doc.footer.phone}</p>}
            {doc.footer.address && <p className="whitespace-pre-line">{doc.footer.address}</p>}
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-[var(--s-border)] px-6 py-5 text-xs text-[var(--s-muted)]">
          <p>{doc.footer.text || `© ${new Date().getFullYear()} ${doc.brand.name}. All rights reserved.`}</p>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- published sites link out to the Studio homepage */}
          {showBranding && <a href="/" className="rounded-full border border-[var(--s-border)] px-3 py-1 hover:text-[var(--s-text)]">Made with Studio</a>}
        </div>
      </footer>
    </div>
  );
}

export function SiteRenderer({
  doc, page, basePath, mode, siteId = null, showBranding = true,
}: { doc: SiteDoc; page: Page; basePath: string; mode: RenderMode; siteId?: string | null; showBranding?: boolean }) {
  const ctx: Ctx = { basePath, mode, siteId, pagePath: "/" + page.slug };
  return (
    <SiteShell doc={doc} page={page} ctx={ctx} showBranding={showBranding}>
      {page.sections.length === 0 && (
        <div className="mx-auto max-w-2xl px-6 py-32 text-center text-[var(--s-muted)]">This page has no sections yet.</div>
      )}
      {page.sections.map((s) => <SectionView key={s.id} section={s} ctx={ctx} />)}
    </SiteShell>
  );
}

export type { Ctx as RenderCtx };
