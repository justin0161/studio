import type { ComponentProps, CSSProperties, ReactNode } from "react";
import type {
  ContactProps, CtaProps, FaqProps, FeaturesProps, GalleryProps, HeroProps, Link, MarqueeProps, Page, PricingProps, Section,
  SiteDoc, StatsProps, TeamProps, TestimonialsProps, TextImageProps, Tone,
} from "@/lib/site/schema";
import { fontHref, themeVars } from "@/lib/site/theme";
import { SITE_ICONS } from "./icons";
import { ContactForm } from "./ContactForm";
import { Check, Quote } from "lucide-react";

export type RenderMode = "public" | "preview" | "editor" | "thumb";

type Ctx = { basePath: string; mode: RenderMode; siteId: string | null; pagePath: string; /** Image descriptions (alt text) keyed by image URL, e.g. from the SEO app. */ alts?: Record<string, string> };

function resolveHref(href: string, ctx: Ctx) {
  if (href.startsWith("/") && !href.startsWith("//")) return (ctx.basePath + (href === "/" ? "" : href)) || "/";
  return href;
}

/** An <a>, except in thumbnails, which are often wrapped in a link themselves (no nested links). */
function A({ ctx, ...props }: { ctx: Ctx } & ComponentProps<"a">) {
  if (ctx.mode === "thumb") {
    const { className, style, children } = props;
    return <span className={className} style={style}>{children}</span>;
  }
  return <a {...props} />;
}

function SiteLink({ link, ctx, className, style }: { link: Link; ctx: Ctx; className?: string; style?: CSSProperties }) {
  if (!link.label) return null;
  const href = resolveHref(link.href, ctx);
  const external = /^https?:/.test(href);
  return (
    <A ctx={ctx} href={href} className={className} style={style} data-track="cta" {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {link.label}
    </A>
  );
}

const TONE_VARS: Record<Tone, Record<string, string>> = {
  default: { "--t-bg": "var(--s-bg)", "--t-fg": "var(--s-text)", "--t-muted": "var(--s-muted)", "--t-card": "var(--s-surface)", "--t-border": "var(--s-border)", "--t-accent": "var(--s-accent)" },
  muted: { "--t-bg": "var(--s-surface)", "--t-fg": "var(--s-text)", "--t-muted": "var(--s-muted)", "--t-card": "var(--s-bg)", "--t-border": "var(--s-border)", "--t-accent": "var(--s-accent-surface)" },
  primary: { "--t-bg": "var(--s-primary)", "--t-fg": "var(--s-on-primary)", "--t-muted": "color-mix(in srgb, var(--s-on-primary) 78%, transparent)", "--t-card": "color-mix(in srgb, var(--s-on-primary) 12%, transparent)", "--t-border": "color-mix(in srgb, var(--s-on-primary) 22%, transparent)", "--t-accent": "var(--s-on-primary)" },
  dark: { "--t-bg": "var(--s-dark)", "--t-fg": "var(--s-on-dark)", "--t-muted": "var(--s-on-dark-muted)", "--t-card": "color-mix(in srgb, var(--s-on-dark) 7%, transparent)", "--t-border": "color-mix(in srgb, var(--s-on-dark) 14%, transparent)", "--t-accent": "var(--s-accent-dark)" },
};

const PAD = { sm: "py-12 @3xl:py-16", md: "py-20 @3xl:py-28", lg: "py-24 @3xl:py-36" };
const WRAP = "mx-auto w-full max-w-[76rem] px-5 @3xl:px-10";

const BTN =
  "inline-flex items-center justify-center gap-2 rounded-[max(calc(var(--s-radius)*0.75),6px)] px-6 py-3.5 text-[15px] font-semibold tracking-[-0.01em] transition duration-200 hover:-translate-y-px";
const btnPrimary = BTN + " s-btn shadow-[0_1px_2px_rgba(0,0,0,.12),0_8px_24px_-8px_color-mix(in_srgb,var(--s-primary)_60%,transparent)] hover:brightness-110";
const btnGhost = BTN + " border";

function primaryBtnStyle(tone: Tone): CSSProperties {
  return tone === "primary"
    ? { background: "var(--s-on-primary)", color: "var(--s-primary)" }
    : { background: "var(--s-primary)", color: "var(--s-on-primary)" };
}

const DISPLAY = "[font-family:var(--s-heading)] font-semibold tracking-[-0.035em] text-balance";
const H2 = DISPLAY + " text-[2.1rem] leading-[1.08] @3xl:text-[2.8rem] @5xl:text-[3.4rem]";

function Eyebrow({ children, light }: { children: ReactNode; light?: boolean }) {
  return (
    <p className={`mb-5 inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.16em] ${light ? "text-white/85" : "text-[var(--t-accent)]"}`}>
      <span className={`h-px w-6 ${light ? "bg-white/60" : "bg-[var(--t-accent)]"}`} />{children}
    </p>
  );
}

function Heading({ title, sub, align, eyebrow }: { title: string; sub?: string; align: "left" | "center"; eyebrow?: string }) {
  if (!title && !sub) return null;
  return (
    <div className={align === "center" ? "mx-auto mb-14 max-w-3xl text-center" : "mb-14 max-w-3xl"}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      {title && <h2 className={H2}>{title}</h2>}
      {sub && <p className="mt-5 text-lg leading-relaxed text-[var(--t-muted)] text-pretty @3xl:text-xl">{sub}</p>}
    </div>
  );
}

function Img({ src, alt, className }: { src: string; alt: string; className?: string }) {
  if (!src) {
    return <div className={(className ?? "") + " bg-[linear-gradient(135deg,var(--s-surface),color-mix(in_srgb,var(--s-primary)_25%,var(--s-surface)))]"} aria-hidden />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" decoding="async" className={(className ?? "") + " object-cover"} />;
}

/**
 * Headlines get a designed accent: the phrase after the last comma or full stop
 * is set in italic (and in the brand colour on plain backgrounds), the way an
 * art director would mark it up. Headlines without a natural break stay as they are.
 */
function Accented({ text, light, glow }: { text: string; light?: boolean; glow?: boolean }) {
  const m = /^(.*[,.])\s+(\S[^,.]*[.]?)$/.exec(text.trim());
  if (!m || m[2].split(/\s+/).length > 5 || m[1].length < 4) return <>{text}</>;
  if (glow) return <>{m[1]} <em className="s-glow-text font-[inherit] italic" style={{ fontStyle: "italic" }}>{m[2]}</em></>;
  return <>{m[1]} <em className={`font-[inherit] italic ${light ? "" : "text-[var(--t-accent)]"}`} style={{ fontStyle: "italic" }}>{m[2]}</em></>;
}

// ------------------------------------------------------------------ sections

function Hero({ p, s, ctx }: { p: HeroProps; s: Section; ctx: Ctx }) {
  const tone = s.style.tone;
  const center = s.style.align === "center";
  if (p.layout === "gradient") {
    return (
      <div className="relative isolate overflow-hidden bg-[var(--s-dark)] text-[var(--s-on-dark)]">
        <div aria-hidden className="s-aurora pointer-events-none absolute inset-0 -z-10">
          <span className="left-[-12%] top-[-30%] bg-[var(--s-primary)]" />
          <span className="right-[-14%] top-[-10%] bg-[color-mix(in_oklab,var(--s-primary)_55%,#ffffff)]" />
          <span className="bottom-[-45%] left-[22%] bg-[color-mix(in_oklab,var(--s-primary)_70%,var(--s-accent-dark))]" />
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-[.22] [background-image:linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(70%_60%_at_50%_30%,black,transparent)]" />
        <div className={`${WRAP} s-hero-in flex flex-col items-center pb-16 pt-36 text-center @3xl:pb-24 @3xl:pt-44`}>
          {p.eyebrow && <p className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.07] px-4 py-1.5 text-[13px] font-medium tracking-[0.02em] text-white/85 backdrop-blur"><span className="size-1.5 rounded-full bg-[color-mix(in_oklab,var(--s-primary)_45%,#ffffff)] shadow-[0_0_12px_var(--s-primary)]" />{p.eyebrow}</p>}
          <h1 className={`${DISPLAY} max-w-5xl text-[3rem] leading-[0.98] @3xl:text-[4.8rem] @5xl:text-[6.2rem] @7xl:text-[7rem]`}><Accented text={p.heading} glow /></h1>
          {p.subheading && <p className="mt-7 max-w-2xl text-lg leading-relaxed text-[var(--s-on-dark-muted)] text-pretty @3xl:text-[1.3rem] @3xl:leading-[1.55]">{p.subheading}</p>}
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <SiteLink link={p.primaryCta} ctx={ctx} className={btnPrimary} style={{ background: "var(--s-primary)", color: "var(--s-on-primary)" }} />
            <SiteLink link={p.secondaryCta} ctx={ctx} className={btnGhost + " border-white/20 bg-white/[.06] text-white backdrop-blur-md hover:bg-white/15"} />
          </div>
        </div>
        {p.image && (
          <div className={`${WRAP} s-hero-media pb-20 @3xl:pb-28`}>
            <div className="relative mx-auto max-w-5xl">
              <div aria-hidden className="absolute -inset-x-10 -inset-y-6 -z-10 rounded-[40%] bg-[var(--s-primary)] opacity-40 blur-[90px]" />
              <div className="overflow-hidden rounded-[calc(var(--s-radius)*1.6)] ring-1 ring-white/15 shadow-[0_50px_120px_-40px_rgba(0,0,0,.8)]">
                <Img src={p.image} alt={ctx.alts?.[p.image] ?? ""} className="s-kenburns aspect-[16/9] w-full" />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
  if (p.layout === "image-bg") {
    const tall = s.style.padding === "lg";
    return (
      <div className={`relative isolate flex overflow-hidden ${tall ? "min-h-[620px] @3xl:min-h-[min(860px,100svh)]" : "min-h-[440px] @3xl:min-h-[520px]"}`}>
        <Img src={p.image} alt={ctx.alts?.[p.image] ?? ""} className="s-kenburns absolute inset-0 -z-10 h-full w-full scale-[1.02]" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(0,0,0,.5)_0%,rgba(0,0,0,.38)_40%,rgba(0,0,0,.72)_100%)]" />
        <div className={`${WRAP} s-hero-in flex flex-col ${center ? "items-center justify-center text-center" : "justify-end"} pb-14 pt-32 text-white @3xl:pb-24`}>
          {p.eyebrow && <Eyebrow light>{p.eyebrow}</Eyebrow>}
          <h1 className={`${DISPLAY} text-[2.9rem] leading-[1] @3xl:text-[4.3rem] @5xl:text-[5.6rem] @7xl:text-[6.4rem] ${center ? "max-w-4xl" : "max-w-5xl"}`}><Accented text={p.heading} light /></h1>
          {p.subheading && <p className={`mt-7 text-lg leading-relaxed text-white/85 @3xl:text-[1.35rem] @3xl:leading-[1.55] text-pretty ${center ? "max-w-2xl" : "max-w-2xl"}`}>{p.subheading}</p>}
          <div className={`mt-10 flex flex-wrap gap-3 ${center ? "justify-center" : ""}`}>
            <SiteLink link={p.primaryCta} ctx={ctx} className={btnPrimary} style={{ background: "var(--s-primary)", color: "var(--s-on-primary)" }} />
            <SiteLink link={p.secondaryCta} ctx={ctx} className={btnGhost + " border-white/35 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"} />
          </div>
        </div>
      </div>
    );
  }
  if (p.layout === "editorial") {
    return (
      <div className={`${WRAP} pb-6 pt-14 @3xl:pt-20`}>
        <div className="grid items-end gap-8 @4xl:grid-cols-[1.6fr_1fr] @4xl:gap-14">
          <div className="s-hero-in">
            {p.eyebrow && <Eyebrow>{p.eyebrow}</Eyebrow>}
            <h1 className={`${DISPLAY} text-[3rem] leading-[0.98] @3xl:text-[4.6rem] @5xl:text-[6rem] @7xl:text-[6.8rem]`}><Accented text={p.heading} /></h1>
          </div>
          <div className="s-hero-in s-hero-late @4xl:pb-3">
            {p.subheading && <p className="text-lg leading-relaxed text-[var(--t-muted)] text-pretty @3xl:text-xl">{p.subheading}</p>}
            <div className="mt-8 flex flex-wrap gap-3">
              <SiteLink link={p.primaryCta} ctx={ctx} className={btnPrimary} style={primaryBtnStyle(tone)} />
              <SiteLink link={p.secondaryCta} ctx={ctx} className={btnGhost + " border-[var(--t-border)] hover:bg-[var(--t-card)]"} />
            </div>
          </div>
        </div>
        <div className="s-hero-media mt-12 overflow-hidden rounded-[calc(var(--s-radius)*1.6)] @3xl:mt-16">
          <Img src={p.image} alt={ctx.alts?.[p.image] ?? ""} className="s-kenburns aspect-[16/10] w-full @3xl:aspect-[21/9]" />
        </div>
      </div>
    );
  }
  const centered = p.layout === "centered";
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <div className={centered ? "mx-auto max-w-4xl text-center" : "grid items-center gap-12 @3xl:grid-cols-[1.05fr_1fr] @3xl:gap-16"}>
        <div className="s-hero-in">
          {p.eyebrow && <Eyebrow>{p.eyebrow}</Eyebrow>}
          <h1 className={`${DISPLAY} text-[2.7rem] leading-[1.02] @3xl:text-[3.8rem] @5xl:text-[4.8rem]`}><Accented text={p.heading} /></h1>
          {p.subheading && <p className={`mt-7 text-lg leading-relaxed text-[var(--t-muted)] @3xl:text-xl text-pretty ${centered ? "mx-auto max-w-2xl" : "max-w-xl"}`}>{p.subheading}</p>}
          <div className={`mt-10 flex flex-wrap gap-3 ${centered ? "justify-center" : ""}`}>
            <SiteLink link={p.primaryCta} ctx={ctx} className={btnPrimary} style={primaryBtnStyle(tone)} />
            <SiteLink link={p.secondaryCta} ctx={ctx} className={btnGhost + " border-[var(--t-border)] hover:bg-[var(--t-card)]"} />
          </div>
        </div>
        {centered ? (
          p.image && <Img src={p.image} alt={ctx.alts?.[p.image] ?? ""} className="s-hero-media mt-16 aspect-[16/8] w-full rounded-[calc(var(--s-radius)*1.4)] shadow-[0_30px_80px_-30px_rgba(0,0,0,.35)]" />
        ) : (
          <div className="s-hero-media relative">
            <div className="absolute -inset-3 -z-0 rounded-[calc(var(--s-radius)*1.6)] bg-[color-mix(in_srgb,var(--s-primary)_14%,transparent)] @3xl:-inset-5" aria-hidden />
            <Img src={p.image} alt={ctx.alts?.[p.image] ?? ""} className="relative aspect-[4/4.6] w-full rounded-[calc(var(--s-radius)*1.4)] shadow-[0_30px_80px_-30px_rgba(0,0,0,.4)]" />
          </div>
        )}
      </div>
    </div>
  );
}

function FeaturesList({ p, s }: { p: FeaturesProps; s: Section }) {
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <div className="grid gap-12 @4xl:grid-cols-[1fr_1.5fr] @4xl:gap-20">
        <div className="@4xl:sticky @4xl:top-28 @4xl:self-start">
          {p.heading && <h2 className={H2}>{p.heading}</h2>}
          {p.subheading && <p className="mt-5 text-lg leading-relaxed text-[var(--t-muted)] text-pretty">{p.subheading}</p>}
        </div>
        <ol className="s-stagger border-t border-[var(--t-border)]">
          {p.items.map((it, i) => (
            <li key={i} className="group grid grid-cols-[3.2rem_1fr] gap-x-4 border-b border-[var(--t-border)] py-8 @3xl:grid-cols-[4.5rem_1fr] @3xl:py-10">
              <span className="[font-family:var(--s-heading)] text-[1.6rem] italic leading-none text-[var(--t-accent)] @3xl:text-[2.2rem]">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="text-[1.5rem] font-semibold leading-tight tracking-[-0.02em] [font-family:var(--s-heading)] transition group-hover:translate-x-1 @3xl:text-[1.9rem]">{it.title}</h3>
                <p className="mt-3 max-w-xl leading-relaxed text-[var(--t-muted)] @3xl:text-[1.05rem]">{it.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function FeaturesBento({ p, s }: { p: FeaturesProps; s: Section }) {
  const [lead, ...rest] = p.items;
  if (!lead) return null;
  const LeadIcon = SITE_ICONS[lead.icon];
  const rows = [rest.slice(0, Math.ceil(rest.length / 2)), rest.slice(Math.ceil(rest.length / 2))].filter((r) => r.length);
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} sub={p.subheading} align={s.style.align} />
      <div className="grid gap-4 @4xl:grid-cols-[1fr_1.7fr]">
        <div className="s-card relative flex min-h-[320px] flex-col justify-between overflow-hidden rounded-[calc(var(--s-radius)*1.4)] bg-[var(--s-primary)] p-9 text-[var(--s-on-primary)] @3xl:p-11">
          <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-[color-mix(in_srgb,var(--s-on-primary)_10%,transparent)]" />
          <LeadIcon className="relative size-10" strokeWidth={1.5} />
          <div className="relative">
            <h3 className="text-[2rem] font-semibold leading-[1.05] tracking-[-0.03em] [font-family:var(--s-heading)] @3xl:text-[2.5rem]">{lead.title}</h3>
            <p className="mt-4 max-w-sm leading-relaxed opacity-85">{lead.text}</p>
          </div>
        </div>
        <div className="grid gap-4">
          {rows.map((row, r) => (
            <div key={r} className="s-stagger grid gap-4 @2xl:grid-flow-col @2xl:auto-cols-fr">
              {row.map((it, i) => {
                const Icon = SITE_ICONS[it.icon];
                return (
                  <div key={i} className="s-card group flex flex-col rounded-[calc(var(--s-radius)*1.2)] bg-[var(--t-card)] p-7 ring-1 ring-[var(--t-border)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_60px_-30px_rgba(0,0,0,.35)]">
                    <Icon className="size-7 text-[var(--t-accent)]" strokeWidth={1.7} />
                    <h3 className="mt-6 text-[1.25rem] font-semibold tracking-[-0.02em] [font-family:var(--s-heading)]">{it.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[var(--t-muted)]">{it.text}</p>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Features({ p, s }: { p: FeaturesProps; s: Section }) {
  if (p.variant === "list") return <FeaturesList p={p} s={s} />;
  if (p.variant === "bento" && p.items.length >= 3) return <FeaturesBento p={p} s={s} />;
  const cols = { 2: "@2xl:grid-cols-2", 3: "@2xl:grid-cols-2 @4xl:grid-cols-3", 4: "@2xl:grid-cols-2 @4xl:grid-cols-4" }[p.columns];
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} sub={p.subheading} align={s.style.align} />
      <div className={`s-stagger grid gap-4 ${cols}`}>
        {p.items.map((it, i) => {
          const Icon = SITE_ICONS[it.icon];
          return (
            <div key={i} className="s-card group relative flex flex-col rounded-[calc(var(--s-radius)*1.2)] bg-[var(--t-card)] p-8 ring-1 ring-[var(--t-border)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_60px_-30px_rgba(0,0,0,.35)] @3xl:p-9">
              <div className="flex items-start justify-between">
                <div className="inline-flex size-12 items-center justify-center rounded-[calc(var(--s-radius)*0.8)] bg-[var(--t-accent)] text-[var(--t-bg)]">
                  <Icon className="size-[22px]" strokeWidth={1.8} />
                </div>
                <span className="text-sm font-semibold tabular-nums text-[var(--t-muted)] opacity-60">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-8 text-[1.35rem] font-semibold tracking-[-0.02em] [font-family:var(--s-heading)]">{it.title}</h3>
              <p className="mt-3 leading-relaxed text-[var(--t-muted)]">{it.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TextImage({ p, s, ctx }: { p: TextImageProps; s: Section; ctx: Ctx }) {
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <div className="grid items-center gap-12 @3xl:grid-cols-2 @3xl:gap-20">
        <div className={p.imageSide === "left" ? "@3xl:order-2" : ""}>
          {p.eyebrow && <Eyebrow>{p.eyebrow}</Eyebrow>}
          {p.heading && <h2 className={H2}>{p.heading}</h2>}
          {p.text && <div className="mt-6 space-y-4 text-lg leading-relaxed text-[var(--t-muted)]">{p.text.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}</div>}
          {p.bullets.length > 0 && (
            <ul className={`mt-8 grid gap-3 ${p.bullets.length % 2 === 0 ? "@2xl:grid-cols-2" : ""}`}>
              {p.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-3 rounded-[calc(var(--s-radius)*0.8)] bg-[var(--t-card)] p-4 ring-1 ring-[var(--t-border)]">
                  <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--t-accent)] text-[var(--t-bg)]"><Check className="size-3" strokeWidth={3} /></span>
                  <span className="text-[15px] font-medium leading-snug">{b}</span>
                </li>
              ))}
            </ul>
          )}
          {p.cta.label && <div className="mt-10"><SiteLink link={p.cta} ctx={ctx} className={btnPrimary} style={primaryBtnStyle(s.style.tone)} /></div>}
        </div>
        <div className="s-frame overflow-hidden rounded-[calc(var(--s-radius)*1.4)] shadow-[0_30px_80px_-35px_rgba(0,0,0,.4)]">
          <Img src={p.image} alt={ctx.alts?.[p.image] || p.heading} className="s-parallax aspect-[4/4.4] w-full" />
        </div>
      </div>
    </div>
  );
}

function Stats({ p, s }: { p: StatsProps; s: Section }) {
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} align={s.style.align} />
      <div className={`s-stagger grid gap-y-10 @3xl:flex @3xl:divide-x @3xl:divide-[var(--t-border)] ${p.items.length % 2 ? "grid-cols-1" : "grid-cols-2"}`}>
        {p.items.map((it, i) => (
          <div key={i} className="px-2 text-center @3xl:flex-1 @3xl:px-8">
            {/* Wordy values ("Same-day", "Insured") get a smaller size so they never overflow. */}
            <p className={`${DISPLAY} leading-none text-[var(--t-accent)] ${it.value.length <= 4 ? "text-5xl @3xl:text-[4.2rem]" : it.value.length <= 8 ? "text-[2.6rem] @3xl:text-[3.4rem]" : "text-[2rem] @3xl:text-[2.6rem]"}`}>{it.value}</p>
            <p className="mt-3 text-[15px] font-medium text-[var(--t-muted)]">{it.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Gallery({ p, s, ctx }: { p: GalleryProps; s: Section; ctx: Ctx }) {
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} sub={p.subheading} align={s.style.align} />
      <div className="s-stagger grid auto-rows-[180px] grid-cols-2 gap-3 @3xl:auto-rows-[260px] @3xl:grid-cols-4 @3xl:gap-4">
        {p.images.map((im, i) => {
          const span = i === 0 && p.images.length >= 5 ? "col-span-2 row-span-2" : "";
          return (
            <figure key={i} className={`group relative overflow-hidden rounded-[calc(var(--s-radius)*1.1)] ${span}`}>
              <Img src={im.src} alt={ctx.alts?.[im.src] || im.caption} className="h-full w-full transition duration-700 group-hover:scale-[1.05]" />
              {im.caption && <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-10 text-sm font-medium text-white">{im.caption}</figcaption>}
            </figure>
          );
        })}
      </div>
    </div>
  );
}

const initials = (name: string) => (name.match(/\p{L}+/gu) ?? ["?"]).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

function TestimonialsSpotlight({ p, s }: { p: TestimonialsProps; s: Section }) {
  const [main, ...others] = p.items;
  if (!main) return null;
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      {p.heading && <p className="mb-10 inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.16em] text-[var(--t-accent)]"><span className="h-px w-6 bg-[var(--t-accent)]" />{p.heading}</p>}
      <figure className="max-w-5xl">
        <blockquote className="[font-family:var(--s-heading)] text-[1.9rem] font-medium leading-[1.2] tracking-[-0.025em] text-balance @3xl:text-[2.9rem] @5xl:text-[3.4rem]">
          <span className="text-[var(--t-accent)]">&ldquo;</span>{main.quote}<span className="text-[var(--t-accent)]">&rdquo;</span>
        </blockquote>
        <figcaption className="mt-8 flex items-center gap-3">
          <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-[var(--t-accent)] text-sm font-semibold text-[var(--t-bg)]">{initials(main.name)}</span>
          <span><span className="block font-semibold">{main.name}</span>{main.role && <span className="block text-sm text-[var(--t-muted)]">{main.role}</span>}</span>
        </figcaption>
      </figure>
      {others.length > 0 && (
        <div className={`mt-14 grid gap-8 border-t border-[var(--t-border)] pt-10 ${others.length > 1 ? "@3xl:grid-cols-2" : ""}`}>
          {others.map((t, i) => (
            <figure key={i}>
              <blockquote className="text-[1.1rem] leading-[1.6]">&ldquo;{t.quote}&rdquo;</blockquote>
              <figcaption className="mt-4 text-sm"><span className="font-semibold">{t.name}</span>{t.role && <span className="text-[var(--t-muted)]"> · {t.role}</span>}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

function Marquee({ p }: { p: MarqueeProps }) {
  if (!p.items.length) return null;
  const row = (hidden?: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {p.items.map((t, i) => (
        <span key={i} className="flex items-center">
          <span className="whitespace-nowrap px-7 [font-family:var(--s-heading)] text-[1.7rem] font-semibold tracking-[-0.02em] @3xl:px-10 @3xl:text-[2.4rem]">{t}</span>
          <span className="text-[1.3rem] text-[var(--t-accent)] opacity-80" aria-hidden>✦</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="overflow-hidden py-7 @3xl:py-9">
      <div className="s-marquee flex w-max">{row()}{row(true)}</div>
    </div>
  );
}

function Testimonials({ p, s }: { p: TestimonialsProps; s: Section }) {
  if (p.variant === "spotlight") return <TestimonialsSpotlight p={p} s={s} />;
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} align={s.style.align} />
      <div className="s-stagger grid gap-4 @3xl:grid-cols-3">
        {p.items.map((t, i) => (
          <figure key={i} className="s-card flex flex-col rounded-[calc(var(--s-radius)*1.2)] bg-[var(--t-card)] p-8 ring-1 ring-[var(--t-border)]">
            <Quote className="size-8 text-[var(--t-accent)]" fill="currentColor" strokeWidth={0} />
            <blockquote className="mt-6 flex-1 text-[1.15rem] leading-[1.6] tracking-[-0.01em]">{t.quote}</blockquote>
            <figcaption className="mt-8 flex items-center gap-3 border-t border-[var(--t-border)] pt-6">
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--t-accent)] text-sm font-semibold text-[var(--t-bg)]">
                {initials(t.name)}
              </span>
              <span>
                <span className="block font-semibold">{t.name}</span>
                {t.role && <span className="block text-sm text-[var(--t-muted)]">{t.role}</span>}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

function Pricing({ p, s, ctx }: { p: PricingProps; s: Section; ctx: Ctx }) {
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} sub={p.subheading} align={s.style.align} />
      <div className={`s-stagger grid items-stretch gap-4 ${p.plans.length >= 3 ? "@3xl:grid-cols-3" : "@3xl:grid-cols-2"} ${p.plans.length === 4 ? "@5xl:grid-cols-4" : ""}`}>
        {p.plans.map((pl, i) => (
          <div key={i} className={`s-card relative flex flex-col rounded-[calc(var(--s-radius)*1.2)] p-8 ${pl.highlighted ? "bg-[var(--s-dark)] text-[var(--s-on-dark)] shadow-[0_30px_80px_-30px_rgba(0,0,0,.5)]" : "bg-[var(--t-card)] ring-1 ring-[var(--t-border)]"}`}>
            {pl.highlighted && <span className="absolute right-6 top-6 rounded-full bg-[var(--s-primary)] px-3 py-1 text-xs font-semibold text-[var(--s-on-primary)]">Most popular</span>}
            <p className="text-lg font-semibold">{pl.name}</p>
            {pl.description && <p className={`mt-1 text-sm ${pl.highlighted ? "text-[var(--s-on-dark-muted)]" : "text-[var(--t-muted)]"}`}>{pl.description}</p>}
            <p className={`${DISPLAY} mt-8 text-5xl`}>{pl.price}<span className={`ml-1 text-base font-normal tracking-normal ${pl.highlighted ? "text-[var(--s-on-dark-muted)]" : "text-[var(--t-muted)]"}`}>{pl.period}</span></p>
            <ul className={`mt-8 flex-1 space-y-3.5 border-t pt-8 text-[15px] ${pl.highlighted ? "border-white/15" : "border-[var(--t-border)]"}`}>
              {pl.features.map((f, j) => <li key={j} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-[var(--s-primary)]" strokeWidth={2.5} />{f}</li>)}
            </ul>
            <SiteLink link={pl.cta} ctx={ctx} className={(pl.highlighted ? btnPrimary : btnGhost + " border-[var(--t-border)] hover:bg-[var(--t-bg)]") + " mt-10 w-full"} style={pl.highlighted ? { background: "var(--s-primary)", color: "var(--s-on-primary)" } : undefined} />
          </div>
        ))}
      </div>
    </div>
  );
}

// Column count follows the number of people, so rows are always full.
const TEAM_COLS: Record<number, string> = {
  1: "mx-auto max-w-sm grid-cols-1",
  2: "grid-cols-2 @3xl:mx-auto @3xl:max-w-3xl",
  3: "grid-cols-2 @3xl:grid-cols-3",
  4: "grid-cols-2 @5xl:grid-cols-4",
  5: "grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4",
};

function Team({ p, s }: { p: TeamProps; s: Section }) {
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} sub={p.subheading} align={s.style.align} />
      <div className={`s-stagger grid gap-4 @3xl:gap-6 ${TEAM_COLS[Math.min(p.members.length, 5)] ?? TEAM_COLS[5]}`}>
        {p.members.map((m, i) => (
          <div key={i} className="group">
            <div className="overflow-hidden rounded-[calc(var(--s-radius)*1.2)]">
              <Img src={m.image} alt={m.name} className="aspect-[4/5] w-full grayscale-[25%] transition duration-700 group-hover:scale-[1.04] group-hover:grayscale-0" />
            </div>
            <p className="mt-5 text-lg font-semibold tracking-[-0.01em]">{m.name}</p>
            <p className="text-[15px] text-[var(--t-muted)]">{m.role}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Faq({ p, s }: { p: FaqProps; s: Section }) {
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <div className="grid gap-10 @3xl:grid-cols-[1fr_1.6fr] @3xl:gap-20">
        <div><h2 className={H2}>{p.heading}</h2></div>
        <div className="divide-y divide-[var(--t-border)] border-y border-[var(--t-border)]">
          {p.items.map((q, i) => (
            <details key={i} className="group py-6" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold tracking-[-0.01em]">
                {q.q}
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--t-card)] text-xl leading-none text-[var(--t-accent)] ring-1 ring-[var(--t-border)] transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[var(--t-muted)]">{q.a}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}

function Cta({ p, s, ctx }: { p: CtaProps; s: Section; ctx: Ctx }) {
  const center = s.style.align === "center";
  if (s.style.tone === "primary" || s.style.tone === "dark") {
    // Shown as a bold banner (the section tone colours the banner, not the page).
    return (
      <div className={`${WRAP} py-6 @3xl:py-10`}>
        <div className={`relative overflow-hidden rounded-[calc(var(--s-radius)*1.6)] px-8 py-16 @3xl:px-16 @3xl:py-24 ${center ? "text-center" : ""}`} style={{ background: "var(--t-bg)" }}>
          <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-white/10 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-black/10 blur-3xl" aria-hidden />
          <h2 className={`${DISPLAY} relative text-[2.3rem] leading-[1.05] @3xl:text-[4rem] ${center ? "mx-auto max-w-3xl" : "max-w-3xl"}`}>{p.heading}</h2>
          {p.text && <p className={`relative mt-5 text-lg text-[var(--t-muted)] @3xl:text-xl ${center ? "mx-auto max-w-2xl" : "max-w-2xl"}`}>{p.text}</p>}
          <div className="relative mt-10"><SiteLink link={p.button} ctx={ctx} className={btnPrimary + " px-8 py-4 text-base"} style={primaryBtnStyle(s.style.tone)} /></div>
        </div>
      </div>
    );
  }
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]} ${center ? "text-center" : ""}`}>
      <h2 className={`${H2} ${center ? "mx-auto max-w-3xl" : "max-w-3xl"}`}>{p.heading}</h2>
      {p.text && <p className={`mt-5 text-lg text-[var(--t-muted)] ${center ? "mx-auto max-w-2xl" : "max-w-2xl"}`}>{p.text}</p>}
      <div className="mt-10"><SiteLink link={p.button} ctx={ctx} className={btnPrimary} style={primaryBtnStyle(s.style.tone)} /></div>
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
    <div className={`${WRAP} ${PAD[s.style.padding]}`} id="contact">
      <div className="grid gap-12 @3xl:grid-cols-[1fr_1.15fr] @3xl:gap-20">
        <div>
          <h2 className={H2}>{p.heading}</h2>
          {p.text && <p className="mt-5 text-lg leading-relaxed text-[var(--t-muted)]">{p.text}</p>}
          <dl className="mt-10 grid gap-4 @2xl:grid-cols-2">
            {details.map((d) => (
              <div key={d.label} className="rounded-[calc(var(--s-radius)*0.9)] bg-[var(--t-card)] p-5 ring-1 ring-[var(--t-border)]">
                <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--t-accent)]">{d.label}</dt>
                <dd className="mt-2 whitespace-pre-line text-[17px] font-medium">{d.href ? <A ctx={ctx} href={d.href} className="underline-offset-4 hover:underline">{d.value}</A> : d.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rounded-[calc(var(--s-radius)*1.3)] bg-[var(--s-bg)] p-6 text-[var(--s-text)] shadow-[0_30px_80px_-30px_rgba(0,0,0,.3)] ring-1 ring-[var(--s-border)] @3xl:p-10">
          <ContactForm siteId={ctx.siteId} path={ctx.pagePath} title={p.formTitle} submitLabel={p.submitLabel} showPhone={p.showPhoneField} live={ctx.mode === "public"} />
        </div>
      </div>
    </div>
  );
}

export function SectionView({ section, ctx, anchor }: { section: Section; ctx: Ctx; anchor?: string }) {
  const s = section;
  const bannerCta = s.type === "cta" && (s.style.tone === "primary" || s.style.tone === "dark");
  let body: ReactNode = null;
  switch (s.type) {
    case "hero": body = <Hero p={s.props as HeroProps} s={s} ctx={ctx} />; break;
    case "features": body = <Features p={s.props as FeaturesProps} s={s} />; break;
    case "textImage": body = <TextImage p={s.props as TextImageProps} s={s} ctx={ctx} />; break;
    case "stats": body = <Stats p={s.props as StatsProps} s={s} />; break;
    case "gallery": body = <Gallery p={s.props as GalleryProps} s={s} ctx={ctx} />; break;
    case "testimonials": body = <Testimonials p={s.props as TestimonialsProps} s={s} />; break;
    case "pricing": body = <Pricing p={s.props as PricingProps} s={s} ctx={ctx} />; break;
    case "team": body = <Team p={s.props as TeamProps} s={s} />; break;
    case "faq": body = <Faq p={s.props as FaqProps} s={s} />; break;
    case "cta": body = <Cta p={s.props as CtaProps} s={s} ctx={ctx} />; break;
    case "contact": body = <Contact p={s.props as ContactProps} s={s} ctx={ctx} />; break;
    case "marquee": body = <Marquee p={s.props as MarqueeProps} />; break;
  }
  // Sections ease into view as visitors scroll (CSS only; off in thumbnails and for reduced motion).
  const reveal = (ctx.mode === "public" || ctx.mode === "preview") && s.type !== "hero" && s.type !== "marquee";
  return (
    <section id={anchor} className={`scroll-mt-24 ${reveal ? "s-reveal" : ""}`} style={{ ...TONE_VARS[s.style.tone], background: bannerCta ? "var(--s-bg)" : "var(--t-bg)", color: "var(--t-fg)" } as CSSProperties}>
      {body}
    </section>
  );
}

// ------------------------------------------------------------------ shell

const NAV_BP = {
  md: { show: "@3xl:flex", hide: "@3xl:hidden" },
  lg: { show: "@5xl:flex", hide: "@5xl:hidden" },
  xl: { show: "@7xl:flex", hide: "@7xl:hidden" },
};

/** In-page anchors: the first section of each kind gets a stable id, so "#contact" and friends work. */
const ANCHORS: Partial<Record<Section["type"], { id: string; label: string }>> = {
  features: { id: "services", label: "Services" }, textImage: { id: "about", label: "About" }, gallery: { id: "work", label: "Work" },
  pricing: { id: "prices", label: "Prices" }, testimonials: { id: "reviews", label: "Reviews" }, faq: { id: "faq", label: "FAQ" }, contact: { id: "contact", label: "Contact" },
};
export function sectionAnchors(page: Page): Map<string, { id: string; label: string }> {
  const out = new Map<string, { id: string; label: string }>();
  const seen = new Set<string>();
  for (const s of page.sections) {
    const a = ANCHORS[s.type];
    if (a && !seen.has(a.id)) { seen.add(a.id); out.set(s.id, a); }
  }
  return out;
}

export function SiteShell({
  doc, page, ctx, showBranding, children,
}: { doc: SiteDoc; page: Page; ctx: Ctx; showBranding: boolean; children: ReactNode }) {
  const navPages = doc.pages;
  // The logo already links home, so the desktop nav leaves "Home" out.
  // A single-page site links to its own sections instead of other pages.
  const onePage = doc.pages.length === 1;
  const linkPages = onePage
    ? [...sectionAnchors(doc.pages[0]).values()].filter((a) => a.id !== "reviews").map((a) => ({ id: "#" + a.id, slug: "#" + a.id, title: a.label }))
    : doc.pages.filter((p) => p.slug !== "");
  // Estimate the desktop nav's width and only show it once there's room; otherwise keep the menu button.
  const navPx = linkPages.reduce((w, p) => w + 34 + p.title.length * 8.6, 0) + (doc.nav.showCta ? 52 + doc.nav.cta.label.length * 8.8 : 0);
  const brandPx = doc.brand.logoUrl ? 140 : Math.min(320, 24 + doc.brand.name.length * 12);
  const need = navPx + brandPx + 110;
  const bp = need <= 760 ? NAV_BP.md : need <= 1010 ? NAV_BP.lg : NAV_BP.xl;
  const first = page.sections[0];
  // Over a full-bleed photo hero the header floats transparently on top of it.
  const overlay = first?.type === "hero" && ["image-bg", "gradient"].includes((first.props as HeroProps).layout);
  // Animation only runs on the live site and previews; the editor and thumbnails stay still.
  const motion = ctx.mode === "public" || ctx.mode === "preview" ? doc.theme.motion : "off";
  const linkTone = overlay ? "text-white/80 hover:text-white" : "text-[var(--s-muted)] hover:text-[var(--s-text)]";
  return (
    <div
      className="s-site @container relative min-h-full w-full antialiased [font-family:var(--s-body)]"
      data-motion={motion}
      style={{ ...themeVars(doc.theme), background: "var(--s-bg)", color: "var(--s-text)" } as CSSProperties}
    >
      <link rel="stylesheet" href={fontHref(doc.theme)} precedence="default" />
      <header className={overlay
        ? "absolute inset-x-0 top-0 z-30 text-white"
        : "sticky top-0 z-30 border-b border-[var(--s-border)] bg-[color-mix(in_srgb,var(--s-bg)_85%,transparent)] backdrop-blur-xl"}>
        <div className="mx-auto flex h-[72px] w-full max-w-[76rem] items-center justify-between gap-6 px-5 @3xl:h-20 @3xl:px-10">
          <A ctx={ctx} href={resolveHref("/", ctx)} className="flex min-w-0 items-center gap-2.5 text-xl font-semibold tracking-[-0.03em] [font-family:var(--s-heading)]">
            {doc.brand.logoUrl
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={doc.brand.logoUrl} alt={doc.brand.name} className="h-9 w-auto" />
              : <span className="truncate">{doc.brand.name}</span>}
          </A>
          <nav className={`hidden items-center gap-1 text-[15px] font-medium ${bp.show}`}>
            {linkPages.map((p) => (
              <A ctx={ctx} key={p.id} href={p.slug.startsWith("#") ? p.slug : resolveHref("/" + p.slug, ctx)}
                className={`rounded-full px-4 py-2 transition ${p.id === page.id ? (overlay ? "bg-white/15 text-white" : "bg-[var(--s-surface)] text-[var(--s-text)]") : linkTone}`}>{p.title}</A>
            ))}
            {doc.nav.showCta && <SiteLink link={doc.nav.cta} ctx={ctx} className="ml-3 rounded-[max(calc(var(--s-radius)*0.75),6px)] bg-[var(--s-primary)] px-5 py-2.5 font-semibold text-[var(--s-on-primary)] transition hover:brightness-110" />}
          </nav>
          <details className={`relative ${bp.hide}`}>
            <summary className={`flex size-11 cursor-pointer list-none items-center justify-center rounded-full ${overlay ? "bg-white/15 backdrop-blur-md" : "border border-[var(--s-border)]"}`} aria-label="Menu">
              <span className="block h-0.5 w-4 bg-current shadow-[0_5px_0_currentColor,0_-5px_0_currentColor]" />
            </summary>
            <div className="absolute right-0 mt-3 w-64 rounded-2xl border border-[var(--s-border)] bg-[var(--s-bg)] p-2 text-[var(--s-text)] shadow-2xl">
              {(onePage ? linkPages : navPages).map((p) => (
                <A ctx={ctx} key={p.id} href={p.slug.startsWith("#") ? p.slug : resolveHref("/" + p.slug, ctx)} className="block rounded-xl px-4 py-3 font-medium hover:bg-[var(--s-surface)]">{p.title}</A>
              ))}
              {doc.nav.showCta && <SiteLink link={doc.nav.cta} ctx={ctx} className="mt-1 block rounded-xl bg-[var(--s-primary)] px-4 py-3 text-center font-semibold text-[var(--s-on-primary)]" />}
            </div>
          </details>
        </div>
      </header>
      <main>{children}</main>
      <footer className="mt-10 bg-[var(--s-dark)] text-[var(--s-on-dark)]">
        <div className="mx-auto grid w-full max-w-[76rem] gap-12 px-5 pb-12 pt-20 @3xl:grid-cols-[2fr_1fr_1fr] @3xl:px-10">
          <div>
            <p className="text-3xl font-semibold tracking-[-0.03em] [font-family:var(--s-heading)] @3xl:text-4xl">{doc.brand.name}</p>
            {doc.brand.tagline && <p className="mt-3 max-w-sm text-[var(--s-on-dark-muted)]">{doc.brand.tagline}</p>}
            {doc.nav.showCta && <SiteLink link={doc.nav.cta} ctx={ctx} className="mt-8 inline-flex rounded-[max(calc(var(--s-radius)*0.75),6px)] bg-[var(--s-primary)] px-5 py-3 font-semibold text-[var(--s-on-primary)] transition hover:brightness-110" />}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--s-on-dark-muted)]">Explore</p>
            <div className="mt-5 space-y-3">
              {(onePage ? linkPages : navPages).map((p) => <A ctx={ctx} key={p.id} href={p.slug.startsWith("#") ? p.slug : resolveHref("/" + p.slug, ctx)} className="block font-medium opacity-90 hover:opacity-100">{p.title}</A>)}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--s-on-dark-muted)]">Contact</p>
            <div className="mt-5 space-y-3 font-medium opacity-90">
              {doc.footer.email && <A ctx={ctx} href={`mailto:${doc.footer.email}`} className="block hover:opacity-100">{doc.footer.email}</A>}
              {doc.footer.phone && <p>{doc.footer.phone}</p>}
              {doc.footer.address && <p className="whitespace-pre-line">{doc.footer.address}</p>}
              {!doc.footer.email && !doc.footer.phone && !doc.footer.address && <A ctx={ctx} href={resolveHref(doc.nav.cta.href, ctx)} className="block">Get in touch</A>}
            </div>
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-[76rem] flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-6 text-sm text-[var(--s-on-dark-muted)] @3xl:px-10">
          <p>{doc.footer.text || `© ${new Date().getFullYear()} ${doc.brand.name}. All rights reserved.`}</p>
          {showBranding && <A ctx={ctx} href="/" className="rounded-full border border-white/15 px-3 py-1 text-xs hover:text-white">Made with Caspa Studio</A>}
        </div>
      </footer>
    </div>
  );
}

export function SiteRenderer({
  doc, page, basePath, mode, siteId = null, showBranding = true, alts,
}: { doc: SiteDoc; page: Page; basePath: string; mode: RenderMode; siteId?: string | null; showBranding?: boolean; alts?: Record<string, string> }) {
  const ctx: Ctx = { basePath, mode, siteId, pagePath: "/" + page.slug, alts };
  return (
    <SiteShell doc={doc} page={page} ctx={ctx} showBranding={showBranding}>
      {page.sections.length === 0 && (
        <div className="mx-auto max-w-2xl px-6 py-32 text-center text-[var(--s-muted)]">This page has no sections yet.</div>
      )}
      {(() => { const anchors = sectionAnchors(page); return page.sections.map((s) => <SectionView key={s.id} section={s} ctx={ctx} anchor={anchors.get(s.id)?.id} />); })()}
    </SiteShell>
  );
}

export type { Ctx as RenderCtx };
