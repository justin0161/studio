import type { ComponentProps, CSSProperties, ReactNode } from "react";
import type {
  BannerProps, CompareProps, PanelsProps, RevealProps, SliderProps, StepsProps,
  ContactProps, CtaProps, DepthProps, FaqProps, FeaturesProps, GalleryProps, HeroProps, Link, MarqueeProps, OrbitProps, Page, PricingProps, Section,
  ShowcaseProps, SiteDoc, SpaceProps, StatsProps, StoryProps, TeamProps, TestimonialsProps, TextImageProps, Tone,
} from "@/lib/site/schema";
import { contrastText, fontHref, mix, themeVars } from "@/lib/site/theme";
import { ScrollStage } from "./ScrollStage";
import { SITE_ICONS } from "./icons";
import { ContactForm } from "./ContactForm";
import { CompareSlider, SnapRail } from "./Interactive";
import { Check, Quote } from "lucide-react";

export type RenderMode = "public" | "preview" | "editor" | "thumb";

export type Ctx = { basePath: string; mode: RenderMode; siteId: string | null; pagePath: string; /** Image descriptions (alt text) keyed by image URL, e.g. from the SEO app. */ alts?: Record<string, string> };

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
    <p className={`s-eyebrow mb-5 inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.16em] ${light ? "text-white/85" : "text-[var(--t-accent)]"}`}>
      <span className={`s-eyebrow-line h-px w-6 ${light ? "bg-white/60" : "bg-[var(--t-accent)]"}`} />{children}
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
  if (p.layout === "zoom") {
    const still = <Hero p={{ ...p, layout: "image-bg" }} s={{ ...s, style: { ...s.style, padding: "lg" } }} ctx={ctx} />;
    return <Animated ctx={ctx} still={still}><ZoomHero p={p} s={s} ctx={ctx} /></Animated>;
  }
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
  if (p.variant === "masonry") return <GalleryMasonry p={p} s={s} ctx={ctx} />;
  if (p.variant === "filmstrip") return <GalleryFilmstrip p={p} s={s} ctx={ctx} />;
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
      {p.heading && <p className="s-eyebrow mb-10 inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.16em] text-[var(--t-accent)]"><span className="s-eyebrow-line h-px w-6 bg-[var(--t-accent)]" />{p.heading}</p>}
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

// ------------------------------------------------------------------ scroll stages
// Pinned, scroll-driven scenes. ScrollStage publishes --p (0 to 1) and --s (the step,
// 0 to n-1); every movement is CSS maths on those (globals.css, "scroll stages").
// The editor, thumbnails and visitors who prefer reduced motion get a still layout instead.

const live = (ctx: Ctx) => ctx.mode === "public" || ctx.mode === "preview";
const alt = (ctx: Ctx, src: string, fallback: string) => ctx.alts?.[src] || fallback;

/** The moving version where it can play, with the still version for reduced motion; just the still one elsewhere. */
function Animated({ ctx, still, children }: { ctx: Ctx; still: ReactNode; children: ReactNode }) {
  if (!live(ctx)) return <>{still}</>;
  return <><div className="motion-reduce:hidden">{children}</div><div className="hidden motion-reduce:block">{still}</div></>;
}

function ZoomHero({ p, ctx }: { p: HeroProps; s: Section; ctx: Ctx }) {
  return (
    <ScrollStage steps={2} length={2.3} label={p.heading} className="s-zoom">
      <div className="s-zoom-title absolute inset-x-0 top-0 z-20 flex flex-col items-center px-5 pt-[calc(var(--vh,100vh)*0.11)] text-center">
        {p.eyebrow && <Eyebrow>{p.eyebrow}</Eyebrow>}
        <h1 className={`${DISPLAY} max-w-5xl text-[2.5rem] leading-[0.98] @3xl:text-[4rem] @5xl:text-[4.8rem]`}><Accented text={p.heading} /></h1>
      </div>
      <div className="s-zoom-frame absolute inset-0">
        <Img src={p.image} alt={alt(ctx, p.image, "")} className="s-zoom-img absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.15),rgba(0,0,0,.1)_40%,rgba(0,0,0,.72))]" />
      </div>
      <div className="s-zoom-end absolute inset-x-0 bottom-0 z-10">
        <div className={`${WRAP} pb-14 text-white @3xl:pb-20`}>
          <p className={`${DISPLAY} max-w-4xl text-[2.4rem] leading-[1] @3xl:text-[3.8rem] @5xl:text-[4.6rem]`}><Accented text={p.heading} light /></p>
          {p.subheading && <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85 text-pretty">{p.subheading}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <SiteLink link={p.primaryCta} ctx={ctx} className={btnPrimary} style={{ background: "var(--s-primary)", color: "var(--s-on-primary)" }} />
            <SiteLink link={p.secondaryCta} ctx={ctx} className={btnGhost + " border-white/35 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"} />
          </div>
        </div>
      </div>
      <p aria-hidden className="s-zoom-hint absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-[12px] font-semibold uppercase tracking-[0.24em] text-[var(--t-muted)]">Scroll</p>
    </ScrollStage>
  );
}

const pad2 = (n: number) => String(n).padStart(2, "0");

function StoryScene({ sc, i, ctx, still }: { sc: StoryProps["scenes"][number]; i: number; ctx: Ctx; still?: boolean }) {
  return (
    <div className={still ? "relative isolate flex min-h-[560px] overflow-hidden @3xl:min-h-[720px]" : "s-scene absolute inset-0 isolate"} style={{ "--i": i } as CSSProperties}>
      <div className="absolute inset-0 -z-10 overflow-hidden"><Img src={sc.image} alt={alt(ctx, sc.image, sc.title)} className="s-scene-img absolute inset-0 size-full" /></div>
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(0,0,0,.42),transparent_28%,transparent_50%,rgba(0,0,0,.74))]" />
      <div className={`s-scene-copy ${still ? "relative mt-auto w-full" : "absolute inset-x-0 bottom-0"}`}>
        <div className={`${WRAP} pb-12 text-white @3xl:pb-16`}>
          {sc.detail && <p className="mb-3 font-mono text-[12.5px] uppercase tracking-[0.22em] text-white/75 @3xl:text-[13.5px]">{sc.detail}</p>}
          <h3 className={`${DISPLAY} text-[4.2rem] leading-[0.86] @3xl:text-[8rem] @5xl:text-[10.5rem]`}>{sc.title}</h3>
          {sc.text && <p className="mt-5 max-w-md text-[1.05rem] leading-relaxed text-white/85 text-pretty @3xl:text-lg">{sc.text}</p>}
        </div>
      </div>
    </div>
  );
}

function Story({ p, ctx }: { p: StoryProps; s: Section; ctx: Ctx }) {
  const n = p.scenes.length;
  if (!n) return null;
  const intro = (p.eyebrow || p.heading) && (
    <div className={`${WRAP} text-white`}>
      {p.eyebrow && <p className="mb-2 text-[12.5px] font-semibold uppercase tracking-[0.2em] text-white/70">{p.eyebrow}</p>}
      {p.heading && <h2 className={`${DISPLAY} max-w-md text-[1.9rem] leading-[1.05] @3xl:text-[2.6rem]`}>{p.heading}</h2>}
    </div>
  );
  const still = (
    <div className="bg-[#0b0b0c]">
      {p.scenes.slice(0, ctx.mode === "thumb" ? 1 : n).map((sc, i) => (
        <div key={i} className="relative">
          <StoryScene sc={sc} i={i} ctx={ctx} still />
          {i === 0 && intro && <div className="absolute inset-x-0 top-0 pt-28 @3xl:pt-32">{intro}</div>}
        </div>
      ))}
    </div>
  );
  return (
    <Animated ctx={ctx} still={still}>
      <ScrollStage steps={n} length={n * 0.85 + 0.6} label={p.heading || p.eyebrow || "Story"} className="s-story bg-[#0b0b0c]">
        {p.scenes.map((sc, i) => <StoryScene key={i} sc={sc} i={i} ctx={ctx} />)}
        {intro && <div className="s-story-intro absolute inset-x-0 top-0 z-10 pt-28 @3xl:pt-32">{intro}</div>}
        <div className="absolute right-5 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-end gap-3 text-white @3xl:right-10 @3xl:flex">
          {p.scenes.map((sc, i) => (
            <button key={i} type="button" data-goto={i} style={{ "--i": i } as CSSProperties} aria-label={`Go to ${sc.title}`}
              className="s-mark flex items-center gap-3 font-mono text-[12px] tracking-[0.16em]">
              <span className="s-mark-label hidden @5xl:inline">{sc.title.replace(/[.!]$/, "")}</span><span>{pad2(i + 1)}</span>
            </button>
          ))}
        </div>
        <div aria-hidden className="absolute bottom-0 left-0 z-10 h-[3px] w-full bg-white/15"><div className="s-story-bar h-full origin-left bg-white" /></div>
      </ScrollStage>
    </Animated>
  );
}

/** A photo turned into a 3D object: a thick disc (or tile) with a front, a back and an edge you see as it turns. */
function Coin({ src, label, edge, shape, ctx }: { src: string; label: string; edge: string; shape: "disc" | "tile"; ctx: Ctx }) {
  const round = shape === "disc" ? "rounded-full" : "rounded-[22%]";
  return (
    <div className="s-coin relative size-full [transform-style:preserve-3d]">
      {Array.from({ length: 12 }, (_, k) => (
        <span key={k} aria-hidden className={`absolute inset-0 ${round}`} style={{ background: k % 3 === 0 ? mix(edge, "#ffffff", 0.12) : edge, transform: `translateZ(${(k - 5.5) * 1.6}px)` }} />
      ))}
      <div className={`absolute inset-0 overflow-hidden ${round} [backface-visibility:hidden] [transform:translateZ(10px)]`}>
        <Img src={src} alt={alt(ctx, src, label)} className="size-full" />
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_80%_at_30%_15%,rgba(255,255,255,.35),transparent_45%)]" />
      </div>
      <div aria-hidden className={`absolute inset-0 overflow-hidden ${round} [backface-visibility:hidden] [transform:translateZ(-10px)_rotateY(180deg)]`}>
        <Img src={src} alt="" className="size-full scale-x-[-1] brightness-75" />
      </div>
    </div>
  );
}

function ShowcaseItem({ it, i, p, ctx, still }: { it: ShowcaseProps["items"][number]; i: number; p: ShowcaseProps; ctx: Ctx; still?: boolean }) {
  const fg = contrastText(it.color);
  const muted = fg === "#ffffff" ? "rgba(255,255,255,.78)" : "rgba(0,0,0,.66)";
  const word = p.variant === "word";
  return (
    <div className={still ? "relative isolate flex min-h-[620px] flex-col overflow-hidden @3xl:min-h-[700px]" : "s-item absolute inset-0 isolate"} style={{ "--i": i, background: it.color, color: fg } as CSSProperties}>
      {word ? (
        <p aria-hidden className={`s-word pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 whitespace-nowrap text-center ${DISPLAY} text-[clamp(4.5rem,19cqw,17rem)] leading-none`}>{it.title}</p>
      ) : (
        <div className={`s-copy ${WRAP} relative pt-28 @3xl:pt-32`}>
          <p className="font-mono text-[clamp(3.6rem,11cqw,9.5rem)] font-medium leading-none tracking-[-0.06em] tabular-nums">{it.value || pad2(i + 1)}</p>
        </div>
      )}
      <div className={`s-obj ${word ? "absolute left-1/2 top-1/2 size-[min(62cqw,340px)] -translate-x-1/2 -translate-y-1/2 @3xl:size-[min(34cqw,400px)]" : "absolute left-1/2 top-[54%] size-[min(58cqw,300px)] -translate-x-1/2 -translate-y-1/2 @3xl:left-[58%] @3xl:size-[min(30cqw,380px)]"}`}>
        <div className="s-float size-full [perspective:1100px]">
          <Coin src={it.image} label={it.title} edge={mix(it.color, fg === "#ffffff" ? "#000000" : "#000000", 0.35)} shape={word ? "disc" : "tile"} ctx={ctx} />
        </div>
        <span aria-hidden className="absolute -bottom-[16%] left-[12%] h-[10%] w-[76%] rounded-[50%] bg-black/35 blur-xl" />
      </div>
      <div className={`s-copy ${still ? "relative mt-auto" : "absolute inset-x-0 bottom-0"}`}>
        <div className={`${WRAP} flex flex-col gap-3 pb-24 @3xl:flex-row @3xl:items-end @3xl:justify-between @3xl:pb-28`}>
          <div className="max-w-sm">
            {!word && <p className={`${DISPLAY} text-[1.9rem] leading-tight @3xl:text-[2.4rem]`}>{it.title}</p>}
            {it.text && <p className="mt-2 text-[15px] leading-relaxed text-pretty" style={{ color: muted }}>{it.text}</p>}
          </div>
          {word && it.value && <p className="font-mono text-[13px] uppercase tracking-[0.2em]" style={{ color: muted }}>{it.value}</p>}
        </div>
      </div>
    </div>
  );
}

function Showcase({ p, ctx }: { p: ShowcaseProps; s: Section; ctx: Ctx }) {
  const n = p.items.length;
  if (!n) return null;
  const head = (p.eyebrow || p.heading) && (
    <div className={`${WRAP} pointer-events-none flex items-start gap-6 ${p.variant === "stage" ? "justify-end" : ""}`}>
      <div className={`max-w-xs rounded-2xl bg-black/25 px-4 py-3 text-white backdrop-blur-md ${p.variant === "stage" ? "hidden @3xl:block" : ""}`}>
        {p.eyebrow && <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-white/75">{p.eyebrow}</p>}
        {p.heading && <h2 className={`${DISPLAY} mt-0.5 text-[1.3rem] leading-tight @3xl:text-[1.6rem]`}>{p.heading}</h2>}
      </div>
    </div>
  );
  const still = (
    <div>
      {p.items.slice(0, ctx.mode === "thumb" ? 1 : n).map((it, i) => (
        <div key={i} className="relative">
          <ShowcaseItem it={it} i={i} p={p} ctx={ctx} still />
          {i === 0 && head && <div className={`absolute inset-x-0 ${p.variant === "word" ? "top-8" : "top-6"}`}>{head}</div>}
        </div>
      ))}
    </div>
  );
  return (
    <Animated ctx={ctx} still={still}>
      <ScrollStage steps={n} length={n * 0.9 + 0.5} label={p.heading || p.eyebrow || "Showcase"} className={`s-show s-show-${p.variant}`}>
        <div className="absolute inset-0 [perspective:1400px]">
          {p.items.map((it, i) => <ShowcaseItem key={i} it={it} i={i} p={p} ctx={ctx} />)}
        </div>
        {head && <div className="absolute inset-x-0 top-24 z-10 @3xl:top-28">{head}</div>}
        {p.variant === "stage" && (
          <svg aria-hidden viewBox="0 0 1000 300" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-[18%] z-10 h-[30%] w-full text-white mix-blend-difference">
            <path d="M0 290 C 220 280, 380 250, 520 170 S 820 20, 1000 10" fill="none" stroke="currentColor" strokeOpacity=".22" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            <path className="s-curve" d="M0 290 C 220 280, 380 250, 520 170 S 820 20, 1000 10" pathLength={1} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
        <div className="absolute inset-x-0 bottom-6 z-10 flex justify-center px-5">
          <div className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-black/30 p-1 text-white backdrop-blur-md [scrollbar-width:none]">
            {p.items.map((it, i) => (
              <button key={i} type="button" data-goto={i} style={{ "--i": i } as CSSProperties}
                className="s-tab shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium">{it.title}</button>
            ))}
          </div>
        </div>
      </ScrollStage>
    </Animated>
  );
}

function OrbitCard({ im, ctx }: { im: OrbitProps["images"][number]; ctx: Ctx }) {
  return (
    <>
      <Img src={im.src} alt={alt(ctx, im.src, im.caption)} className="size-full" />
      {im.caption && <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-8 text-[13px] font-medium text-white">{im.caption}</figcaption>}
    </>
  );
}

function Orbit({ p, s, ctx }: { p: OrbitProps; s: Section; ctx: Ctx }) {
  const n = p.images.length;
  if (!n) return null;
  const head = (
    <div className="mx-auto max-w-3xl px-5 text-center">
      {p.eyebrow && <Eyebrow>{p.eyebrow}</Eyebrow>}
      {p.heading && <h2 className={H2}>{p.heading}</h2>}
      {p.text && <p className="mt-4 text-lg leading-relaxed text-[var(--t-muted)] text-pretty">{p.text}</p>}
    </div>
  );
  const still = (
    <div className={PAD[s.style.padding]}>
      {head}
      <div className={`${WRAP} mt-12 flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none]`}>
        {p.images.map((im, i) => <figure key={i} className="relative aspect-[3/4] w-56 shrink-0 overflow-hidden rounded-[calc(var(--s-radius)*1.1)] @3xl:w-64"><OrbitCard im={im} ctx={ctx} /></figure>)}
      </div>
    </div>
  );
  // Radius that fits n cards of width --cw side by side around the ring, with a little air.
  const fit = (0.5 / Math.tan(Math.PI / Math.max(n, 3))) * 1.16;
  return (
    <Animated ctx={ctx} still={still}>
      <ScrollStage steps={n} length={2.6} label={p.heading || "Gallery"} className="s-orbit">
        <div className="absolute inset-x-0 top-[9%] z-10">{head}</div>
        <div className="absolute inset-x-0 bottom-[4%] top-[34%] [perspective:1600px]">
          <div className="s-ring absolute left-1/2 top-1/2 [transform-style:preserve-3d]" style={{ "--n": n, "--fit": fit } as CSSProperties}>
            {p.images.map((im, i) => (
              <figure key={i} className="s-ring-card absolute overflow-hidden rounded-[calc(var(--s-radius)*1.1)] shadow-[0_30px_60px_-30px_rgba(0,0,0,.6)]" style={{ "--k": i } as CSSProperties}>
                <OrbitCard im={im} ctx={ctx} />
              </figure>
            ))}
          </div>
        </div>
      </ScrollStage>
    </Animated>
  );
}

// Where each photo flies past: off-centre, alternating sides, so the message in the middle stays readable.
const DEPTH_SPOTS = [[24, 30], [76, 66], [70, 26], [28, 72], [16, 52], [84, 44], [40, 18], [60, 82], [12, 22], [88, 78]];

function Depth({ p, s, ctx }: { p: DepthProps; s: Section; ctx: Ctx }) {
  const n = p.images.length;
  const copy = (
    <div className="mx-auto max-w-3xl px-5 text-center">
      {p.eyebrow && <Eyebrow>{p.eyebrow}</Eyebrow>}
      <h2 className={`${DISPLAY} text-[2.6rem] leading-[1] @3xl:text-[4.2rem] @5xl:text-[5.2rem]`}><Accented text={p.heading} /></h2>
      {p.text && <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-[var(--t-muted)] text-pretty">{p.text}</p>}
      {p.cta.label && <div className="mt-8"><SiteLink link={p.cta} ctx={ctx} className={btnPrimary} style={primaryBtnStyle(s.style.tone)} /></div>}
    </div>
  );
  const still = (
    <div className={`${PAD[s.style.padding]}`}>
      {copy}
      {n > 0 && <div className={`${WRAP} mt-14 grid grid-cols-2 gap-3 @3xl:grid-cols-3 @3xl:gap-4`}>
        {p.images.slice(0, 6).map((im, i) => <Img key={i} src={im.src} alt={alt(ctx, im.src, im.caption)} className="aspect-[4/3] w-full rounded-[calc(var(--s-radius)*1.1)]" />)}
      </div>}
    </div>
  );
  if (!n) return still;
  const gap = 520;
  return (
    <Animated ctx={ctx} still={still}>
      <ScrollStage steps={2} length={Math.max(2.4, n * 0.55)} label={p.heading} className="s-depth">
        <div className="s-depth-copy absolute inset-0 z-0 flex items-center justify-center">{copy}</div>
        <div className="pointer-events-none absolute inset-0 z-10 [perspective:900px]">
          <div className="absolute inset-0 [transform-style:preserve-3d]" style={{ "--travel": n * gap + 900 } as CSSProperties}>
            {p.images.map((im, i) => {
              const [x, y] = DEPTH_SPOTS[i % DEPTH_SPOTS.length];
              return (
                <figure key={i} className="s-fly absolute w-[38cqw] overflow-hidden rounded-[calc(var(--s-radius)*1.1)] shadow-[0_40px_80px_-30px_rgba(0,0,0,.6)] @3xl:w-[24cqw]"
                  style={{ left: `${x}%`, top: `${y}%`, "--z0": (i + 1) * gap } as CSSProperties}>
                  <Img src={im.src} alt={alt(ctx, im.src, im.caption)} className="aspect-[4/3] w-full" />
                  {im.caption && <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-8 text-[13px] font-medium text-white">{im.caption}</figcaption>}
                </figure>
              );
            })}
          </div>
        </div>
      </ScrollStage>
    </Animated>
  );
}

// ------------------------------------------------------------------ 3D scenes
// Photos built into real 3D objects with CSS transforms (globals.css, "3D scenes"):
// a turning prism, a climbing spiral, a dealt deck of cards and a tilted wall.
// Still versions are the same objects held at a flattering angle, so thumbnails,
// the editor and reduced motion still look three-dimensional, just without moving.

type SpaceItem = SpaceProps["items"][number];
/** Where each still version is held: a step for the stepped shapes, a progress for the wall. */
const SPACE_STILL: Record<SpaceProps["variant"], { s: number; p: number }> = { cube: { s: 0.4, p: 0.1 }, helix: { s: 1.5, p: 0.3 }, stack: { s: 0, p: 0 }, wall: { s: 0, p: 0.45 } };

function SpaceHead({ p, s, ctx, center }: { p: SpaceProps; s: Section; ctx: Ctx; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-3xl text-center" : "max-w-md"}>
      {p.eyebrow && <Eyebrow>{p.eyebrow}</Eyebrow>}
      {p.heading && <h2 className={H2}><Accented text={p.heading} /></h2>}
      {p.text && <p className={`mt-4 text-[1.05rem] leading-relaxed text-[var(--t-muted)] text-pretty ${center ? "mx-auto max-w-xl" : ""}`}>{p.text}</p>}
      {p.cta.label && <div className="mt-7"><SiteLink link={p.cta} ctx={ctx} className={btnPrimary} style={primaryBtnStyle(s.style.tone)} /></div>}
    </div>
  );
}

function SpaceCard({ it, ctx, label = true, dup }: { it: SpaceItem; ctx: Ctx; label?: boolean; dup?: boolean }) {
  return (
    <>
      <Img src={it.image} alt={dup ? "" : alt(ctx, it.image, it.title)} className="absolute inset-0 size-full" />
      {label && it.title && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-3.5 pt-10 text-[14px] font-semibold text-white">{it.title}</span>}
    </>
  );
}

/** The words for each photo, crossfading as each one takes centre stage. */
function SpaceCaptions({ items }: { items: SpaceItem[] }) {
  return (
    <div className="relative min-h-[7.5rem] @3xl:min-h-[9rem]">
      {items.map((it, i) => (
        <div key={i} className="s-sp-copy absolute inset-x-0 top-0" style={{ "--i": i } as CSSProperties}>
          <p className="font-mono text-[12.5px] uppercase tracking-[0.2em] text-[var(--t-muted)]">{pad2(i + 1)} / {pad2(items.length)}</p>
          <h3 className={`${DISPLAY} mt-2 text-[1.7rem] leading-tight @3xl:text-[2.1rem]`}>{it.title}</h3>
          {it.text && <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-[var(--t-muted)] text-pretty">{it.text}</p>}
        </div>
      ))}
    </div>
  );
}

/** Every photo's words laid out in full, under the still versions. */
function SpaceList({ items }: { items: SpaceItem[] }) {
  if (!items.some((it) => it.title || it.text)) return null;
  return (
    <ol className={`${WRAP} mt-12 grid gap-x-8 gap-y-6 @3xl:grid-cols-2 @5xl:grid-cols-3`}>
      {items.map((it, i) => (
        <li key={i} className="border-t border-[var(--t-border)] pt-4">
          <p className="font-mono text-[12px] tracking-[0.2em] text-[var(--t-muted)]">{pad2(i + 1)}</p>
          {it.title && <h3 className="mt-1 text-[1.15rem] font-semibold">{it.title}</h3>}
          {it.text && <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--t-muted)] text-pretty">{it.text}</p>}
        </li>
      ))}
    </ol>
  );
}

function SpaceTabs({ items }: { items: SpaceItem[] }) {
  return (
    <div className="absolute inset-x-0 bottom-6 z-10 flex justify-center px-5">
      <div className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-black/35 p-1 text-white backdrop-blur-md [scrollbar-width:none]">
        {items.map((it, i) => (
          <button key={i} type="button" data-goto={i} style={{ "--i": i } as CSSProperties} className="s-tab shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium">{it.title || pad2(i + 1)}</button>
        ))}
      </div>
    </div>
  );
}

/** A prism with one photo per side (four sides make a cube), turning a side at a time. */
function SpaceCube({ items, ctx }: { items: SpaceItem[]; ctx: Ctx }) {
  const n = Math.max(items.length, 3);
  const ap = 1 / (2 * Math.tan(Math.PI / n)), rc = 1 / (2 * Math.sin(Math.PI / n));
  // The lid: the prism's outline seen from above, as a polygon.
  const lid = Array.from({ length: n }, (_, k) => { const a = ((k + 0.5) * 2 * Math.PI) / n; return `${(50 + 50 * Math.sin(a)).toFixed(2)}% ${(50 + 50 * Math.cos(a)).toFixed(2)}%`; }).join(",");
  return (
    <div className="s-cube absolute left-1/2 top-1/2 [transform-style:preserve-3d]" style={{ "--n": n, "--ap": ap, "--rc": rc, "--sn": Math.sin(Math.PI / n) } as CSSProperties}>
      {items.map((it, i) => (
        <figure key={i} className="s-cube-face absolute overflow-hidden" style={{ "--k": i } as CSSProperties}><SpaceCard it={it} ctx={ctx} /></figure>
      ))}
      <span aria-hidden className="s-cube-lid absolute" style={{ clipPath: `polygon(${lid})` }} />
      <span aria-hidden className="s-cube-lid s-cube-base absolute" style={{ clipPath: `polygon(${lid})` }} />
    </div>
  );
}

/** Photos climbing a spiral staircase that turns as visitors scroll. */
function SpaceHelix({ items, ctx }: { items: SpaceItem[]; ctx: Ctx }) {
  return (
    <div className="s-helix absolute left-1/2 top-1/2 [transform-style:preserve-3d]">
      <span aria-hidden className="s-helix-spine absolute" />
      {items.map((it, i) => (
        <figure key={i} className="s-helix-card absolute overflow-hidden shadow-[0_30px_60px_-28px_rgba(0,0,0,.55)]" style={{ "--i": i } as CSSProperties}><SpaceCard it={it} ctx={ctx} /></figure>
      ))}
    </div>
  );
}

/** A deck of photo cards: the top card lifts away to reveal the next. */
function SpaceStack({ items, ctx }: { items: SpaceItem[]; ctx: Ctx }) {
  return (
    <div className="s-deck absolute left-1/2 top-1/2 [transform-style:preserve-3d]">
      {items.map((it, i) => (
        <figure key={i} className="s-deck-card absolute overflow-hidden shadow-[0_40px_70px_-30px_rgba(0,0,0,.6)]" style={{ "--i": i, "--tilt": `${i % 2 ? -2.6 : 2.2}deg`, zIndex: items.length - i } as CSSProperties}>
          <SpaceCard it={it} ctx={ctx} label={false} />
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5 pt-16 text-white">
            <span className="font-mono text-[11.5px] tracking-[0.2em] text-white/70">{pad2(i + 1)}</span>
            <span className={`${DISPLAY} mt-1 block text-[1.5rem] leading-tight`}>{it.title}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** A tilted, isometric wall of photos whose columns slide past each other. */
function SpaceWall({ items, ctx }: { items: SpaceItem[]; ctx: Ctx }) {
  const cols = 5, per = 5;
  return (
    <div aria-hidden className="s-wall absolute left-1/2 top-1/2 flex gap-[var(--wg)] [transform-style:preserve-3d]">
      {Array.from({ length: cols }, (_, c) => (
        <div key={c} className={`s-wall-col flex shrink-0 flex-col gap-[var(--wg)] ${c % 2 ? "s-wall-up" : "s-wall-down"}`}>
          {Array.from({ length: per }, (_, r) => {
            const it = items[(c * 2 + r) % items.length];
            return <figure key={r} className="s-wall-tile relative shrink-0 overflow-hidden"><SpaceCard it={it} ctx={ctx} dup /></figure>;
          })}
        </div>
      ))}
    </div>
  );
}

function SpaceScene({ p, ctx }: { p: SpaceProps; ctx: Ctx }) {
  if (p.variant === "helix") return <SpaceHelix items={p.items} ctx={ctx} />;
  if (p.variant === "stack") return <SpaceStack items={p.items} ctx={ctx} />;
  if (p.variant === "wall") return <SpaceWall items={p.items} ctx={ctx} />;
  return <SpaceCube items={p.items} ctx={ctx} />;
}

function Space({ p, s, ctx }: { p: SpaceProps; s: Section; ctx: Ctx }) {
  const n = p.items.length;
  if (!n) return null;
  const v = p.variant;
  const label = p.heading || p.eyebrow || "3D scene";

  if (v === "wall") {
    const layer = (
      <>
        <div className="absolute inset-0 [perspective:1800px]"><SpaceScene p={p} ctx={ctx} /></div>
        <div aria-hidden className="s-wall-fade pointer-events-none absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 z-10"><div className={`${WRAP} pb-16 @3xl:pb-24`}><SpaceHead p={p} s={s} ctx={ctx} /></div></div>
        <ul className="sr-only">{p.items.map((it, i) => <li key={i}>{it.title}{it.text ? `: ${it.text}` : ""}</li>)}</ul>
      </>
    );
    const still = (
      <div className="s-space s-space-wall relative h-[640px] overflow-hidden @3xl:h-[760px]" style={{ "--p": SPACE_STILL.wall.p, "--s": 0 } as CSSProperties}>{layer}</div>
    );
    return (
      <Animated ctx={ctx} still={still}>
        <ScrollStage steps={2} length={2.4} label={label} className="s-space s-space-wall">{layer}</ScrollStage>
      </Animated>
    );
  }

  const object = (
    <div className={`absolute inset-x-0 bottom-[4%] top-[40%] @3xl:inset-y-0 @3xl:left-[40%] @3xl:right-0 ${v === "helix" ? "[perspective:1500px]" : "[perspective:1300px]"}`}>
      <SpaceScene p={p} ctx={ctx} />
    </div>
  );
  const still = (
    <div className={PAD[s.style.padding]}>
      <div className={`${WRAP}`}><SpaceHead p={p} s={s} ctx={ctx} center /></div>
      <div className={`s-space s-space-${v} relative mt-4 h-[460px] @3xl:h-[560px]`} style={{ "--s": SPACE_STILL[v].s, "--p": SPACE_STILL[v].p } as CSSProperties}>
        <div className={`absolute inset-0 ${v === "helix" ? "[perspective:1500px]" : "[perspective:1300px]"}`}><SpaceScene p={p} ctx={ctx} /></div>
      </div>
      <SpaceList items={p.items} />
    </div>
  );
  const steps = v === "stack" ? n * 0.75 + 0.6 : v === "helix" ? n * 0.6 + 0.8 : n * 0.8 + 0.6;
  return (
    <Animated ctx={ctx} still={still}>
      <ScrollStage steps={n} length={steps} label={label} className={`s-space s-space-${v}`}>
        <div className="absolute inset-x-0 top-0 z-10 @3xl:inset-y-0 @3xl:right-auto @3xl:w-[44%]">
          <div className="flex h-full flex-col px-5 pt-24 @3xl:justify-center @3xl:ps-10 @3xl:pt-0 @5xl:ps-[max(2.5rem,calc((100cqw-76rem)/2+2.5rem))]">
            <SpaceHead p={p} s={s} ctx={ctx} />
            <div className="mt-8 hidden @3xl:block"><SpaceCaptions items={p.items} /></div>
          </div>
        </div>
        {object}
        <SpaceTabs items={p.items} />
      </ScrollStage>
    </Animated>
  );
}

// ------------------------------------------------------------------ modern photo sections

function Banner({ p, s, ctx }: { p: BannerProps; s: Section; ctx: Ctx }) {
  const btn = p.cta.label ? <SiteLink link={p.cta} ctx={ctx} className={btnPrimary} style={{ background: "#fff", color: "#111" }} /> : null;
  if (p.variant === "cutout") {
    // A giant word filled with the photo, which drifts slowly behind the letters.
    return (
      <div className={`${WRAP} ${PAD[s.style.padding]} ${s.style.align === "center" ? "text-center" : ""}`}>
        {p.eyebrow && <Eyebrow>{p.eyebrow}</Eyebrow>}
        <h2 className="s-cutout [font-family:var(--s-heading)] font-extrabold uppercase leading-[0.86] tracking-[-0.05em] text-[var(--t-fg)]"
          style={{ fontSize: `clamp(3.2rem, ${Math.max(9, Math.min(22, 150 / Math.max(4, p.heading.length)))}cqw, 17rem)`, backgroundImage: p.image ? `url("${p.image}")` : undefined }}>
          {p.heading}
        </h2>
        {(p.text || p.cta.label) && (
          <div className={`mt-10 flex flex-col gap-6 @3xl:flex-row @3xl:items-end @3xl:justify-between ${s.style.align === "center" ? "items-center @3xl:justify-center" : "items-start"}`}>
            {p.text && <p className="max-w-xl text-lg leading-relaxed text-[var(--t-muted)] @3xl:text-xl">{p.text}</p>}
            {p.cta.label && <SiteLink link={p.cta} ctx={ctx} className={btnPrimary} style={primaryBtnStyle(s.style.tone)} />}
          </div>
        )}
      </div>
    );
  }
  if (p.variant === "framed") {
    return (
      <div className={`${WRAP} ${PAD[s.style.padding]}`}>
        <div className="relative overflow-hidden rounded-[calc(var(--s-radius)*1.8)]">
          <Img src={p.image} alt={alt(ctx, p.image, p.heading)} className="s-banner-img aspect-[4/5] w-full @3xl:aspect-[21/9]" />
          <div className="absolute inset-x-3 bottom-3 rounded-[calc(var(--s-radius)*1.2)] bg-white/80 p-6 text-[#111] shadow-[0_30px_70px_-30px_rgba(0,0,0,.6)] backdrop-blur-xl @3xl:inset-x-auto @3xl:bottom-8 @3xl:start-8 @3xl:max-w-md @3xl:p-8">
            {p.eyebrow && <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.16em] text-black/60">{p.eyebrow}</p>}
            <h2 className={`${DISPLAY} text-[1.9rem] leading-[1.05] @3xl:text-[2.4rem]`}>{p.heading}</h2>
            {p.text && <p className="mt-3 text-[15px] leading-relaxed text-black/70">{p.text}</p>}
            {p.cta.label && <div className="mt-6"><SiteLink link={p.cta} ctx={ctx} className={btnPrimary} style={{ background: "var(--s-primary)", color: "var(--s-on-primary)" }} /></div>}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="relative isolate flex min-h-[520px] items-center overflow-hidden @3xl:min-h-[680px]">
      <Img src={p.image} alt={alt(ctx, p.image, p.heading)} className="s-banner-img absolute inset-0 -z-10 h-full w-full" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(0,0,0,.55),rgba(0,0,0,.15)_70%),linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,.5))]" />
      <div className={`${WRAP} py-24 text-white ${s.style.align === "center" ? "text-center" : ""}`}>
        <div className={s.style.align === "center" ? "mx-auto max-w-4xl" : "max-w-3xl"}>
          {p.eyebrow && <Eyebrow light>{p.eyebrow}</Eyebrow>}
          <h2 className={`${DISPLAY} text-[2.6rem] leading-[1.02] @3xl:text-[4.6rem] @5xl:text-[5.4rem]`}><Accented text={p.heading} light /></h2>
          {p.text && <p className="mt-6 text-lg leading-relaxed text-white/85 @3xl:text-xl">{p.text}</p>}
          {btn && <div className="mt-9">{btn}</div>}
        </div>
      </div>
    </div>
  );
}

function Slider({ p, s, ctx }: { p: SliderProps; s: Section; ctx: Ctx }) {
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} sub={p.subheading} align={s.style.align} eyebrow={p.eyebrow} />
      <SnapRail still={!live(ctx)}>
        {p.items.map((it, i) => (
          <article key={i} className="s-card group relative w-[78%] shrink-0 snap-start overflow-hidden rounded-[calc(var(--s-radius)*1.4)] @2xl:w-[46%] @4xl:w-[31%]">
            <Img src={it.image} alt={alt(ctx, it.image, it.title)} className="aspect-[4/5] w-full transition duration-700 group-hover:scale-[1.06]" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgba(0,0,0,.72))]" />
            {it.tag && <span className="absolute start-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[13px] font-semibold text-black backdrop-blur">{it.tag}</span>}
            <div className="absolute inset-x-0 bottom-0 p-6 text-white">
              <h3 className="[font-family:var(--s-heading)] text-2xl font-semibold tracking-[-0.02em]">{it.title}</h3>
              {it.text && <p className="mt-1.5 text-[15px] leading-snug text-white/80">{it.text}</p>}
            </div>
          </article>
        ))}
      </SnapRail>
    </div>
  );
}

function Compare({ p, s, ctx }: { p: CompareProps; s: Section; ctx: Ctx }) {
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} sub={p.text} align={s.style.align} eyebrow={p.eyebrow} />
      <div className={`grid gap-8 ${p.items.length > 1 ? "@3xl:grid-cols-2" : "mx-auto max-w-5xl"}`}>
        {p.items.map((it, i) => (
          <figure key={i}>
            <CompareSlider still={!live(ctx)} beforeLabel={p.beforeLabel || "Before"} afterLabel={p.afterLabel || "After"}
              after={<Img src={it.after} alt={alt(ctx, it.after, `${p.afterLabel}: ${it.caption}`)} className="h-full w-full" />}
              // The starter content uses one photo for both, so "before" is shown faded until real photos are added.
              before={<Img src={it.before} alt={alt(ctx, it.before, `${p.beforeLabel}: ${it.caption}`)} className={`h-full w-full ${it.before === it.after ? "grayscale contrast-75 brightness-90" : ""}`} />} />
            {it.caption && <figcaption className="mt-3 text-[15px] text-[var(--t-muted)]">{it.caption}</figcaption>}
          </figure>
        ))}
      </div>
    </div>
  );
}

function Steps({ p, s, ctx }: { p: StepsProps; s: Section; ctx: Ctx }) {
  if (p.variant === "row") {
    return (
      <div className={`${WRAP} ${PAD[s.style.padding]}`}>
        <Heading title={p.heading} sub={p.subheading} align={s.style.align} eyebrow={p.eyebrow} />
        <ol className={`s-stagger relative grid gap-10 ${p.items.length >= 4 ? "@3xl:grid-cols-4" : p.items.length === 2 ? "@3xl:grid-cols-2" : "@3xl:grid-cols-3"}`}>
          {p.items.map((it, i) => (
            <li key={i} className="relative">
              {i < p.items.length - 1 && <span aria-hidden className="absolute -end-6 start-[4.5rem] top-7 hidden h-px bg-[var(--t-border)] @3xl:block" />}
              <span className="relative grid size-14 place-items-center rounded-full bg-[var(--t-accent)] [font-family:var(--s-heading)] text-xl font-semibold text-[var(--t-bg)] shadow-[0_0_0_8px_var(--t-bg)]">{i + 1}</span>
              <h3 className="mt-6 [font-family:var(--s-heading)] text-xl font-semibold tracking-[-0.02em]">{it.title}</h3>
              {it.text && <p className="mt-2 leading-relaxed text-[var(--t-muted)]">{it.text}</p>}
            </li>
          ))}
        </ol>
      </div>
    );
  }
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} sub={p.subheading} align={s.style.align} eyebrow={p.eyebrow} />
      <ol className="relative space-y-14 @3xl:space-y-24">
        <span aria-hidden className="absolute bottom-6 start-7 top-6 w-px bg-[var(--t-border)] @3xl:start-1/2" />
        {p.items.map((it, i) => (
          <li key={i} className="relative grid items-center gap-8 ps-20 @3xl:grid-cols-2 @3xl:gap-24 @3xl:ps-0">
            <span className="absolute start-0 top-0 grid size-14 place-items-center rounded-full bg-[var(--t-accent)] [font-family:var(--s-heading)] text-xl font-semibold text-[var(--t-bg)] shadow-[0_0_0_8px_var(--t-bg)] @3xl:start-1/2 @3xl:top-1/2 @3xl:-translate-x-1/2 @3xl:-translate-y-1/2">{pad2(i + 1)}</span>
            <div className={i % 2 ? "@3xl:order-2" : "@3xl:text-end"}>
              <h3 className={`${DISPLAY} text-[1.8rem] leading-tight @3xl:text-[2.3rem]`}>{it.title}</h3>
              {it.text && <p className="mt-3 text-lg leading-relaxed text-[var(--t-muted)]">{it.text}</p>}
            </div>
            {it.image ? (
              <div className="s-frame overflow-hidden rounded-[calc(var(--s-radius)*1.4)] shadow-[0_30px_70px_-35px_rgba(0,0,0,.45)]">
                <Img src={it.image} alt={alt(ctx, it.image, it.title)} className="s-parallax aspect-[4/3] w-full" />
              </div>
            ) : <div className="hidden @3xl:block" />}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Panels({ p, s, ctx }: { p: PanelsProps; s: Section; ctx: Ctx }) {
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} align={s.style.align} eyebrow={p.eyebrow} />
      <div className="s-panels flex flex-col gap-3 @3xl:h-[600px] @3xl:flex-row">
        {p.items.map((it, i) => (
          <figure key={i} tabIndex={live(ctx) ? 0 : undefined} className="s-panel group relative h-72 overflow-hidden rounded-[calc(var(--s-radius)*1.4)] @3xl:h-auto @3xl:min-w-0">
            <Img src={it.image} alt={alt(ctx, it.image, it.title)} className="absolute inset-0 h-full w-full transition duration-700 group-hover:scale-[1.04]" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,rgba(0,0,0,.7))]" />
            <figcaption className="absolute inset-x-0 bottom-0 p-6 text-white">
              <h3 className="s-panel-title [font-family:var(--s-heading)] text-2xl font-semibold tracking-[-0.02em] @3xl:text-3xl">{it.title}</h3>
              {it.text && <p className="s-panel-text mt-2 max-w-sm text-[15px] leading-snug text-white/85">{it.text}</p>}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

function Reveal({ p, s, ctx }: { p: RevealProps; s: Section; ctx: Ctx }) {
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} align={s.style.align} eyebrow={p.eyebrow} />
      <ul className="border-t border-[var(--t-border)]">
        {p.items.map((it, i) => (
          <li key={i} className="s-reveal-row group relative flex items-center gap-5 border-b border-[var(--t-border)] py-6 @3xl:py-9">
            <Img src={it.image} alt={alt(ctx, it.image, it.title)} className="size-16 shrink-0 rounded-[calc(var(--s-radius)*0.8)] @3xl:hidden" />
            <span className="hidden w-14 shrink-0 text-[14px] font-medium tabular-nums text-[var(--t-muted)] @3xl:block">{pad2(i + 1)}</span>
            <div className="min-w-0 flex-1">
              <h3 className={`${DISPLAY} text-[1.7rem] leading-tight transition duration-500 group-hover:translate-x-3 @3xl:text-[3.2rem]`}>{it.title}</h3>
              {it.text && <p className="mt-1 text-[15px] text-[var(--t-muted)] @3xl:text-base">{it.text}</p>}
            </div>
            {it.tag ? <span className="shrink-0 text-[15px] font-semibold @3xl:text-lg">{it.tag}</span>
              : <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full border border-[var(--t-border)] transition duration-500 group-hover:rotate-45 group-hover:bg-[var(--t-accent)] group-hover:text-[var(--t-bg)] @3xl:size-12"><svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M8 7h9v9" /></svg></span>}
            {/* The photo pops up beside the line under the pointer. */}
            {it.image && (
              <span aria-hidden className="s-reveal-img pointer-events-none absolute end-[18%] top-1/2 z-10 hidden w-56 -translate-y-1/2 overflow-hidden rounded-[calc(var(--s-radius)*1.2)] shadow-[0_40px_80px_-30px_rgba(0,0,0,.6)] @3xl:block">
                <Img src={it.image} alt="" className="aspect-[4/5] w-full" />
              </span>
            )}
          </li>
        ))}
      </ul>
      {p.cta.label && <div className="mt-12"><SiteLink link={p.cta} ctx={ctx} className={btnPrimary} style={primaryBtnStyle(s.style.tone)} /></div>}
    </div>
  );
}

function GalleryMasonry({ p, s, ctx }: { p: GalleryProps; s: Section; ctx: Ctx }) {
  // Photos are dealt into columns that always end level, each photo taking a different share of the height.
  const weights = [1.25, 0.9, 1.1, 0.8, 1.2, 1];
  const columns = (n: number) => Array.from({ length: n }, (_, c) => p.images.map((im, i) => ({ im, i })).filter(({ i }) => i % n === c));
  const layout = (n: number, cls: string) => (
    <div className={`gap-3 @3xl:gap-5 ${cls}`} style={{ height: `${Math.max(2, Math.ceil(p.images.length / n)) * (n === 2 ? 15 : 16)}rem` }}>
      {columns(n).map((col, c) => (
        <div key={c} className="flex min-h-0 flex-1 flex-col gap-3 @3xl:gap-5">
          {col.map(({ im, i }) => (
            <figure key={i} className="group relative min-h-0 overflow-hidden rounded-[calc(var(--s-radius)*1.1)]" style={{ flexGrow: weights[(i + c) % weights.length], flexBasis: 0 }}>
              <Img src={im.src} alt={alt(ctx, im.src, im.caption)} className="absolute inset-0 h-full w-full transition duration-700 group-hover:scale-[1.05]" />
              {im.caption && <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-10 text-sm font-medium text-white">{im.caption}</figcaption>}
            </figure>
          ))}
        </div>
      ))}
    </div>
  );
  return (
    <div className={`${WRAP} ${PAD[s.style.padding]}`}>
      <Heading title={p.heading} sub={p.subheading} align={s.style.align} />
      {layout(2, "flex @3xl:hidden")}
      {layout(3, "hidden @3xl:flex")}
    </div>
  );
}

function GalleryFilmstrip({ p, s, ctx }: { p: GalleryProps; s: Section; ctx: Ctx }) {
  const half = Math.ceil(p.images.length / 2);
  const rows = p.images.length >= 6 ? [p.images.slice(0, half), p.images.slice(half)] : [p.images];
  return (
    <div className={PAD[s.style.padding]}>
      <div className={WRAP}><Heading title={p.heading} sub={p.subheading} align={s.style.align} /></div>
      <div className="space-y-4 overflow-hidden">
        {rows.map((row, r) => (
          <div key={r} className={`flex w-max gap-4 ${live(ctx) ? `s-film ${r % 2 ? "s-film-rev" : ""}` : ""}`}>
            {[...row, ...(live(ctx) ? row : [])].map((im, i) => (
              <figure key={i} aria-hidden={i >= row.length || undefined} className="relative h-56 w-80 shrink-0 overflow-hidden rounded-[calc(var(--s-radius)*1.1)] @3xl:h-80 @3xl:w-[30rem]">
                <Img src={im.src} alt={i >= row.length ? "" : alt(ctx, im.src, im.caption)} className="h-full w-full" />
                {im.caption && <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-10 text-sm font-medium text-white">{im.caption}</figcaption>}
              </figure>
            ))}
          </div>
        ))}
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
    case "story": body = <Story p={s.props as StoryProps} s={s} ctx={ctx} />; break;
    case "showcase": body = <Showcase p={s.props as ShowcaseProps} s={s} ctx={ctx} />; break;
    case "orbit": body = <Orbit p={s.props as OrbitProps} s={s} ctx={ctx} />; break;
    case "depth": body = <Depth p={s.props as DepthProps} s={s} ctx={ctx} />; break;
    case "space": body = <Space p={s.props as SpaceProps} s={s} ctx={ctx} />; break;
    case "banner": body = <Banner p={s.props as BannerProps} s={s} ctx={ctx} />; break;
    case "slider": body = <Slider p={s.props as SliderProps} s={s} ctx={ctx} />; break;
    case "compare": body = <Compare p={s.props as CompareProps} s={s} ctx={ctx} />; break;
    case "steps": body = <Steps p={s.props as StepsProps} s={s} ctx={ctx} />; break;
    case "panels": body = <Panels p={s.props as PanelsProps} s={s} ctx={ctx} />; break;
    case "reveal": body = <Reveal p={s.props as RevealProps} s={s} ctx={ctx} />; break;
  }
  // Sections ease into view as visitors scroll (CSS only; off in thumbnails and for reduced motion).
  const pinned = ["story", "showcase", "orbit", "depth", "space"].includes(s.type);
  const effect = s.style.effect && s.style.effect !== "none" && !pinned ? s.style.effect : null;
  const reveal = live(ctx) && !effect && !pinned && !["hero", "marquee"].includes(s.type);
  // A chosen entrance effect plays as visitors scroll to it; in the editor it plays once so the owner can see it.
  const fx = effect ? (live(ctx) ? `s-fx s-fx-${effect}` : ctx.mode === "editor" ? `s-fx-play s-fx-${effect}` : "") : "";
  const bg = s.style.bg && s.style.bg !== "none" ? s.style.bg : null;
  return (
    <section id={anchor} data-type={s.type} data-tone={s.style.tone} className={`s-sec relative scroll-mt-24 ${reveal ? "s-reveal" : ""} ${fx} ${bg ? "isolate overflow-clip" : ""}`} style={{ ...TONE_VARS[s.style.tone], background: bannerCta ? "var(--s-bg)" : "var(--t-bg)", color: "var(--t-fg)" } as CSSProperties}>
      {bg && <div aria-hidden className={`s-bgfx s-bg-${bg} pointer-events-none absolute inset-0 -z-10`} />}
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

export type ShellLink = { id: string; slug: string; title: string; nav?: boolean };

/* ------------------------------------------------------------------ the top bar, in each theme's own style */

type Bp = (typeof NAV_BP)[keyof typeof NAV_BP];
const hrefOf = (p: ShellLink, ctx: Ctx) => (p.slug.startsWith("#") ? p.slug : resolveHref("/" + p.slug, ctx));
const CTA_BTN = "s-btn rounded-[max(calc(var(--s-radius)*0.75),6px)] bg-[var(--s-primary)] font-semibold text-[var(--s-on-primary)] transition hover:brightness-110";

function Brand({ doc, ctx, className = "" }: { doc: SiteDoc; ctx: Ctx; className?: string }) {
  return (
    <A ctx={ctx} href={resolveHref("/", ctx)} className={`flex min-w-0 items-center gap-2.5 font-semibold tracking-[-0.03em] [font-family:var(--s-heading)] ${className}`}>
      {doc.brand.logoUrl
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={doc.brand.logoUrl} alt={doc.brand.name} className="h-9 w-auto" />
        : <span className="truncate">{doc.brand.name}</span>}
    </A>
  );
}

function Burger({ doc, ctx, list, overlay, className = "", label }: { doc: SiteDoc; ctx: Ctx; list: ShellLink[]; overlay: boolean; className?: string; label?: boolean }) {
  return (
    <details className={`relative ${className}`}>
      <summary className={`flex h-11 min-w-11 cursor-pointer list-none items-center justify-center gap-2.5 rounded-full px-3 ${overlay ? "bg-white/15 backdrop-blur-md" : "border border-[var(--s-border)]"}`} aria-label="Menu">
        {label && <span className="text-[13px] font-semibold uppercase tracking-[0.14em]">Menu</span>}
        <span className="block h-0.5 w-4 bg-current shadow-[0_5px_0_currentColor,0_-5px_0_currentColor]" />
      </summary>
      <div className="absolute right-0 z-40 mt-3 w-72 rounded-2xl border border-[var(--s-border)] bg-[var(--s-bg)] p-2 text-[var(--s-text)] shadow-2xl">
        {list.map((p) => <A ctx={ctx} key={p.id} href={hrefOf(p, ctx)} className={`block rounded-xl px-4 py-3 hover:bg-[var(--s-surface)] ${label ? "text-xl font-semibold tracking-[-0.02em] [font-family:var(--s-heading)]" : "font-medium"}`}>{p.title}</A>)}
        {doc.nav.showCta && <SiteLink link={doc.nav.cta} ctx={ctx} className={`${CTA_BTN} mt-1 block px-4 py-3 text-center`} />}
      </div>
    </details>
  );
}

function NavLinks({ links, page, ctx, tone, pill = true, className = "" }: { links: ShellLink[]; page: Page; ctx: Ctx; tone: "overlay" | "dark" | "normal"; pill?: boolean; className?: string }) {
  const idle = tone === "overlay" ? "text-white/80 hover:text-white" : tone === "dark" ? "text-[var(--s-on-dark-muted)] hover:text-[var(--s-on-dark)]" : "text-[var(--s-muted)] hover:text-[var(--s-text)]";
  const on = tone === "overlay" ? "bg-white/15 text-white" : tone === "dark" ? "text-[var(--s-on-dark)]" : "bg-[var(--s-surface)] text-[var(--s-text)]";
  return (
    <>{links.map((p) => (
      <A ctx={ctx} key={p.id} href={hrefOf(p, ctx)}
        className={`${pill ? "rounded-full px-4 py-2" : "px-3 py-2"} transition ${p.id === page.id ? (pill ? on : `${on} underline decoration-2 underline-offset-[10px]`) : idle} ${className}`}>{p.title}</A>
    ))}</>
  );
}

function SiteHeader({ doc, page, ctx, links, list, bp, overlay }: { doc: SiteDoc; page: Page; ctx: Ctx; links: ShellLink[]; list: ShellLink[]; bp: Bp; overlay: boolean }) {
  const kind = doc.theme.kit.header;
  const tone = overlay ? "overlay" : "normal";
  const wrap = overlay ? "absolute inset-x-0 top-0 z-30 text-white" : "sticky top-0 z-30 border-b border-[var(--s-border)] bg-[color-mix(in_srgb,var(--s-bg)_85%,transparent)] backdrop-blur-xl";
  const row = "mx-auto flex w-full max-w-[76rem] items-center justify-between gap-6 px-5 @3xl:px-10";
  const cta = (extra = "") => doc.nav.showCta && <SiteLink link={doc.nav.cta} ctx={ctx} className={`${CTA_BTN} px-5 py-2.5 ${extra}`} />;

  if (kind === "centered") return (
    <header className={wrap}>
      <div className={`${row} h-[72px] @3xl:h-24 @3xl:justify-center`}>
        <Brand doc={doc} ctx={ctx} className="text-xl @3xl:text-[1.9rem]" />
        <Burger doc={doc} ctx={ctx} list={list} overlay={overlay} className={bp.hide} />
      </div>
      <nav className={`hidden items-center justify-center gap-1 pb-4 text-[14px] font-medium uppercase tracking-[0.12em] ${bp.show}`}>
        <NavLinks links={links} page={page} ctx={ctx} tone={tone} pill={false} />
        {doc.nav.showCta && <span className="ms-4">{cta("py-2 text-[13px]")}</span>}
      </nav>
    </header>
  );

  if (kind === "split") return (
    <header className={wrap}>
      <div className="mx-auto grid h-[72px] w-full max-w-[76rem] grid-cols-[1fr_auto_1fr] items-center gap-6 px-5 @3xl:h-20 @3xl:px-10">
        <nav className={`hidden items-center gap-1 text-[15px] font-medium ${bp.show}`}><NavLinks links={links} page={page} ctx={ctx} tone={tone} pill={false} /></nav>
        <span className={bp.hide} />
        <Brand doc={doc} ctx={ctx} className="justify-center text-xl @3xl:text-2xl" />
        <div className="flex items-center justify-end gap-3">
          <span className={`hidden ${bp.show}`}>{cta()}</span>
          <Burger doc={doc} ctx={ctx} list={list} overlay={overlay} className={bp.hide} />
        </div>
      </div>
    </header>
  );

  if (kind === "floating") return (
    <header className={overlay ? "absolute inset-x-0 top-0 z-30 px-3 pt-3 @3xl:px-6 @3xl:pt-5" : "sticky top-0 z-30 px-3 pt-3 @3xl:px-6 @3xl:pt-5"}>
      <div className={`mx-auto flex h-16 w-full max-w-[72rem] items-center justify-between gap-4 rounded-full ps-6 pe-2.5 shadow-[0_18px_50px_-20px_rgba(0,0,0,.35)] backdrop-blur-xl ${overlay ? "bg-white/12 text-white ring-1 ring-white/20" : "bg-[color-mix(in_srgb,var(--s-bg)_88%,transparent)] ring-1 ring-[var(--s-border)]"}`}>
        <Brand doc={doc} ctx={ctx} className="text-lg" />
        <nav className={`hidden items-center gap-0.5 text-[14.5px] font-medium ${bp.show}`}>
          <NavLinks links={links} page={page} ctx={ctx} tone={tone} />
          {doc.nav.showCta && <span className="ms-2">{cta("rounded-full")}</span>}
        </nav>
        <Burger doc={doc} ctx={ctx} list={list} overlay={overlay} className={bp.hide} />
      </div>
    </header>
  );

  if (kind === "minimal") return (
    <header className={overlay ? "absolute inset-x-0 top-0 z-30 text-white" : "sticky top-0 z-30 bg-[color-mix(in_srgb,var(--s-bg)_90%,transparent)] backdrop-blur-xl"}>
      <div className={`${row} h-[72px] @3xl:h-24`}>
        <Brand doc={doc} ctx={ctx} className="text-lg @3xl:text-xl" />
        <div className="flex items-center gap-3">
          <span className="hidden @3xl:inline">{doc.nav.showCta && <SiteLink link={doc.nav.cta} ctx={ctx} className="text-[14px] font-semibold underline decoration-[var(--s-primary)] decoration-2 underline-offset-[6px]" />}</span>
          <Burger doc={doc} ctx={ctx} list={list} overlay={overlay} label />
        </div>
      </div>
    </header>
  );

  if (kind === "utility") {
    const bits = [doc.footer.phone, doc.footer.email, doc.footer.address.split("\n")[0]].filter(Boolean);
    return (
      <header className="sticky top-0 z-30">
        <div className="bg-[var(--s-primary)] text-[var(--s-on-primary)]">
          <div className="mx-auto flex min-h-9 w-full max-w-[76rem] items-center justify-between gap-4 px-5 py-1.5 text-[12.5px] font-medium @3xl:px-10">
            <span className="flex min-w-0 items-center gap-5 truncate">{bits.length ? bits.map((b, i) => <span key={i} className={i > 0 ? "hidden @3xl:inline" : ""}>{b}</span>) : <span className="truncate">{doc.brand.tagline}</span>}</span>
            {doc.nav.showCta && <SiteLink link={doc.nav.cta} ctx={ctx} className="shrink-0 font-semibold underline underline-offset-4" />}
          </div>
        </div>
        <div className="border-b border-[var(--s-border)] bg-[var(--s-bg)]">
          <div className={`${row} h-[72px] @3xl:h-20`}>
            <Brand doc={doc} ctx={ctx} className="text-xl" />
            <nav className={`hidden items-center gap-1 text-[15px] font-semibold ${bp.show}`}>
              <NavLinks links={links} page={page} ctx={ctx} tone="normal" pill={false} />
              {doc.nav.showCta && <span className="ms-3">{cta("py-3")}</span>}
            </nav>
            <Burger doc={doc} ctx={ctx} list={list} overlay={false} className={bp.hide} />
          </div>
        </div>
      </header>
    );
  }

  if (kind === "solid") return (
    <header className="sticky top-0 z-30 bg-[var(--s-dark)] text-[var(--s-on-dark)]">
      <div className={`${row} h-[68px] @3xl:h-[76px]`}>
        <Brand doc={doc} ctx={ctx} className="text-xl uppercase tracking-[0.02em]" />
        <nav className={`hidden items-center gap-1 text-[13px] font-bold uppercase tracking-[0.14em] ${bp.show}`}>
          <NavLinks links={links} page={page} ctx={ctx} tone="dark" pill={false} />
          {doc.nav.showCta && <span className="ms-4">{cta("py-3 text-[13px] uppercase tracking-[0.1em]")}</span>}
        </nav>
        <Burger doc={doc} ctx={ctx} list={list} overlay className={bp.hide} />
      </div>
    </header>
  );

  return (
    <header className={wrap}>
      <div className={`${row} h-[72px] @3xl:h-20`}>
        <Brand doc={doc} ctx={ctx} className="text-xl" />
        <nav className={`hidden items-center gap-1 text-[15px] font-medium ${bp.show}`}>
          <NavLinks links={links} page={page} ctx={ctx} tone={tone} />
          {doc.nav.showCta && <span className="ms-3">{cta()}</span>}
        </nav>
        <Burger doc={doc} ctx={ctx} list={list} overlay={overlay} className={bp.hide} />
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ the footer, in each theme's own style */

function Made({ ctx, show, dark = true }: { ctx: Ctx; show: boolean; dark?: boolean }) {
  return show ? <A ctx={ctx} href="/" className={`rounded-full border px-3 py-1 text-xs ${dark ? "border-white/15 hover:text-white" : "border-[var(--s-border)] hover:text-[var(--s-text)]"}`}>Made with Maxxe</A> : null;
}
const copyright = (doc: SiteDoc) => doc.footer.text || `© ${new Date().getFullYear()} ${doc.brand.name}. All rights reserved.`;

function Contacts({ doc, ctx, inline }: { doc: SiteDoc; ctx: Ctx; inline?: boolean }) {
  const any = doc.footer.email || doc.footer.phone || doc.footer.address;
  return (
    <div className={inline ? "flex flex-wrap justify-center gap-x-6 gap-y-2" : "space-y-3"}>
      {doc.footer.email && <A ctx={ctx} href={`mailto:${doc.footer.email}`} className="block hover:opacity-100">{doc.footer.email}</A>}
      {doc.footer.phone && <p>{doc.footer.phone}</p>}
      {doc.footer.address && <p className={inline ? "" : "whitespace-pre-line"}>{inline ? doc.footer.address.replace(/\n/g, ", ") : doc.footer.address}</p>}
      {!any && <A ctx={ctx} href={resolveHref(doc.nav.cta.href, ctx)} className="block">Get in touch</A>}
    </div>
  );
}

function SiteFooter({ doc, ctx, list, showBranding }: { doc: SiteDoc; ctx: Ctx; list: ShellLink[]; showBranding: boolean }) {
  const kind = doc.theme.kit.footer;
  const W = "mx-auto w-full max-w-[76rem] px-5 @3xl:px-10";
  const linksRow = <div className="flex flex-wrap justify-center gap-x-7 gap-y-3 font-medium">{list.map((p) => <A ctx={ctx} key={p.id} href={hrefOf(p, ctx)} className="opacity-90 hover:opacity-100">{p.title}</A>)}</div>;
  const label = "text-xs font-semibold uppercase tracking-[0.16em]";

  if (kind === "centered") return (
    <footer className="mt-10 bg-[var(--s-dark)] text-center text-[var(--s-on-dark)]">
      <div className={`${W} pb-12 pt-20`}>
        <p className="text-3xl font-semibold tracking-[-0.03em] [font-family:var(--s-heading)] @3xl:text-5xl">{doc.brand.name}</p>
        {doc.brand.tagline && <p className="mx-auto mt-4 max-w-md text-[var(--s-on-dark-muted)]">{doc.brand.tagline}</p>}
        <div className="mt-10">{linksRow}</div>
        <div className="mt-8 text-[var(--s-on-dark-muted)]"><Contacts doc={doc} ctx={ctx} inline /></div>
      </div>
      <div className={`${W} flex flex-col items-center gap-3 border-t border-white/10 py-6 text-sm text-[var(--s-on-dark-muted)]`}><p>{copyright(doc)}</p><Made ctx={ctx} show={showBranding} /></div>
    </footer>
  );

  if (kind === "giant") return (
    <footer className="mt-10 overflow-hidden bg-[var(--s-dark)] text-[var(--s-on-dark)]">
      <div className={`${W} grid gap-10 pt-20 @3xl:grid-cols-[1.4fr_1fr_1fr]`}>
        <div>
          {doc.brand.tagline && <p className="max-w-sm text-xl leading-snug [font-family:var(--s-heading)] @3xl:text-2xl">{doc.brand.tagline}</p>}
          {doc.nav.showCta && <SiteLink link={doc.nav.cta} ctx={ctx} className={`${CTA_BTN} mt-7 inline-flex px-5 py-3`} />}
        </div>
        <div><p className={`${label} text-[var(--s-on-dark-muted)]`}>Pages</p><div className="mt-5 space-y-3">{list.map((p) => <A ctx={ctx} key={p.id} href={hrefOf(p, ctx)} className="block font-medium opacity-90 hover:opacity-100">{p.title}</A>)}</div></div>
        <div><p className={`${label} text-[var(--s-on-dark-muted)]`}>Say hello</p><div className="mt-5 font-medium opacity-90"><Contacts doc={doc} ctx={ctx} /></div></div>
      </div>
      <p aria-hidden style={{ fontSize: `clamp(2.25rem, ${Math.min(15, 150 / Math.max(doc.brand.name.length, 1)).toFixed(2)}cqw, 13rem)` }} className="mt-14 select-none whitespace-nowrap px-3 text-center font-semibold leading-[0.85] tracking-[-0.05em] opacity-[.92] [font-family:var(--s-heading)]">{doc.brand.name}</p>
      <div className={`${W} flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-6 text-sm text-[var(--s-on-dark-muted)]`}><p>{copyright(doc)}</p><Made ctx={ctx} show={showBranding} /></div>
    </footer>
  );

  if (kind === "minimal") return (
    <footer className="mt-10 border-t border-[var(--s-border)]">
      <div className={`${W} flex flex-col items-center justify-between gap-5 py-10 text-[14.5px] @3xl:flex-row`}>
        <p className="text-lg font-semibold tracking-[-0.02em] [font-family:var(--s-heading)]">{doc.brand.name}</p>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-[var(--s-muted)]">{list.map((p) => <A ctx={ctx} key={p.id} href={hrefOf(p, ctx)} className="hover:text-[var(--s-text)]">{p.title}</A>)}</div>
        <div className="flex items-center gap-3 text-[13px] text-[var(--s-muted)]"><p>{copyright(doc)}</p><Made ctx={ctx} show={showBranding} dark={false} /></div>
      </div>
    </footer>
  );

  if (kind === "band") return (
    <footer className="mt-10">
      <div className="bg-[var(--s-primary)] text-[var(--s-on-primary)]">
        <div className={`${W} flex flex-col items-start justify-between gap-8 py-16 @3xl:flex-row @3xl:items-center @3xl:py-20`}>
          <p className="max-w-2xl text-[2rem] font-semibold leading-[1.05] tracking-[-0.03em] [font-family:var(--s-heading)] @3xl:text-[3.2rem]">{doc.brand.tagline || doc.brand.name}</p>
          {doc.nav.showCta && <SiteLink link={doc.nav.cta} ctx={ctx} className="s-btn shrink-0 rounded-[max(calc(var(--s-radius)*0.75),6px)] bg-[var(--s-on-primary)] px-7 py-4 text-base font-semibold text-[var(--s-primary)] transition hover:opacity-90" />}
        </div>
      </div>
      <div className="bg-[var(--s-dark)] text-[var(--s-on-dark)]">
        <div className={`${W} grid gap-8 py-12 text-[14.5px] @3xl:grid-cols-3`}>
          <p className="text-xl font-semibold [font-family:var(--s-heading)]">{doc.brand.name}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-[var(--s-on-dark-muted)]">{list.map((p) => <A ctx={ctx} key={p.id} href={hrefOf(p, ctx)} className="hover:text-[var(--s-on-dark)]">{p.title}</A>)}</div>
          <div className="text-[var(--s-on-dark-muted)]"><Contacts doc={doc} ctx={ctx} /></div>
        </div>
        <div className={`${W} flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-5 text-sm text-[var(--s-on-dark-muted)]`}><p>{copyright(doc)}</p><Made ctx={ctx} show={showBranding} /></div>
      </div>
    </footer>
  );

  if (kind === "light") return (
    <footer className="mt-10 bg-[var(--s-surface)]">
      <div className={`${W} grid gap-12 pb-12 pt-16 @3xl:grid-cols-[2fr_1fr_1fr]`}>
        <div>
          <p className="text-2xl font-semibold tracking-[-0.03em] [font-family:var(--s-heading)]">{doc.brand.name}</p>
          {doc.brand.tagline && <p className="mt-3 max-w-sm text-[var(--s-muted)]">{doc.brand.tagline}</p>}
        </div>
        <div><p className={`${label} text-[var(--s-muted)]`}>Explore</p><div className="mt-5 space-y-3">{list.map((p) => <A ctx={ctx} key={p.id} href={hrefOf(p, ctx)} className="block font-medium hover:text-[var(--s-primary)]">{p.title}</A>)}</div></div>
        <div><p className={`${label} text-[var(--s-muted)]`}>Contact</p><div className="mt-5 font-medium"><Contacts doc={doc} ctx={ctx} /></div></div>
      </div>
      <div className={`${W} flex flex-wrap items-center justify-between gap-3 border-t border-[var(--s-border)] py-6 text-sm text-[var(--s-muted)]`}><p>{copyright(doc)}</p><Made ctx={ctx} show={showBranding} dark={false} /></div>
    </footer>
  );

  return (
    <footer className="mt-10 bg-[var(--s-dark)] text-[var(--s-on-dark)]">
      <div className={`${W} grid gap-12 pb-12 pt-20 @3xl:grid-cols-[2fr_1fr_1fr]`}>
        <div>
          <p className="text-3xl font-semibold tracking-[-0.03em] [font-family:var(--s-heading)] @3xl:text-4xl">{doc.brand.name}</p>
          {doc.brand.tagline && <p className="mt-3 max-w-sm text-[var(--s-on-dark-muted)]">{doc.brand.tagline}</p>}
          {doc.nav.showCta && <SiteLink link={doc.nav.cta} ctx={ctx} className={`${CTA_BTN} mt-8 inline-flex px-5 py-3`} />}
        </div>
        <div><p className={`${label} text-[var(--s-on-dark-muted)]`}>Explore</p><div className="mt-5 space-y-3">{list.map((p) => <A ctx={ctx} key={p.id} href={hrefOf(p, ctx)} className="block font-medium opacity-90 hover:opacity-100">{p.title}</A>)}</div></div>
        <div><p className={`${label} text-[var(--s-on-dark-muted)]`}>Contact</p><div className="mt-5 font-medium opacity-90"><Contacts doc={doc} ctx={ctx} /></div></div>
      </div>
      <div className={`${W} flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-6 text-sm text-[var(--s-on-dark-muted)]`}><p>{copyright(doc)}</p><Made ctx={ctx} show={showBranding} /></div>
    </footer>
  );
}

export function SiteShell({
  doc, page, ctx, showBranding, children, extraLinks = [], after,
}: { doc: SiteDoc; page: Page; ctx: Ctx; showBranding: boolean; children: ReactNode; /** Pages added by apps, like Shop or Events. */ extraLinks?: ShellLink[]; /** Drawn inside the themed site after the footer (e.g. the shop basket). */ after?: ReactNode }) {
  // When an app page (e.g. the real Shop) has the same name as a page the owner made, the menu shows the app page once.
  const appTitles = new Set(extraLinks.map((l) => l.title.trim().toLowerCase()));
  const ownPages = doc.pages.filter((p) => p.slug === "" || !appTitles.has(p.title.trim().toLowerCase()));
  const navPages: ShellLink[] = [...ownPages, ...extraLinks];
  // The logo already links home, so the desktop nav leaves "Home" out.
  // A single-page site links to its own sections instead of other pages.
  const onePage = doc.pages.length === 1;
  const linkPages: ShellLink[] = [
    ...(onePage
      ? [...sectionAnchors(doc.pages[0]).values()].filter((a) => a.id !== "reviews").map((a) => ({ id: "#" + a.id, slug: "#" + a.id, title: a.label }))
      : ownPages.filter((p) => p.slug !== "")),
    ...extraLinks.filter((l) => l.nav !== false),
  ];
  // A one-page site's menu and footer list its sections, plus any app pages.
  const listPages = onePage ? [...linkPages, ...extraLinks.filter((l) => l.nav === false)] : navPages;
  // Estimate the desktop nav's width and only show it once there's room; otherwise keep the menu button.
  const navPx = linkPages.reduce((w, p) => w + 34 + p.title.length * 8.6, 0) + (doc.nav.showCta ? 52 + doc.nav.cta.label.length * 8.8 : 0);
  const brandPx = doc.brand.logoUrl ? 140 : Math.min(320, 24 + doc.brand.name.length * 12);
  const need = navPx + brandPx + 110;
  const bp = need <= 760 ? NAV_BP.md : need <= 1010 ? NAV_BP.lg : NAV_BP.xl;
  const first = page.sections[0];
  // Over a full-bleed photo hero the header floats transparently on top of it.
  const overlay = first?.type === "hero" && ["image-bg", "gradient"].includes((first.props as HeroProps).layout) && doc.theme.kit.header !== "utility" && doc.theme.kit.header !== "solid";
  // Animation only runs on the live site and previews; the editor and thumbnails stay still.
  const motion = ctx.mode === "public" || ctx.mode === "preview" ? doc.theme.motion : "off";
  const kit = doc.theme.kit;
  return (
    <div data-no-translate dir="auto"
      className="s-site @container relative min-h-full w-full antialiased [font-family:var(--s-body)]"
      data-motion={motion} data-mood={kit.mood} data-btn={kit.buttons} data-cards={kit.cards} data-head={kit.headings}
      style={{ ...themeVars(doc.theme), background: "var(--s-bg)", color: "var(--s-text)" } as CSSProperties}
    >
      <link rel="stylesheet" href={fontHref(doc.theme)} precedence="default" />
      <SiteHeader doc={doc} page={page} ctx={ctx} links={linkPages} list={listPages} bp={bp} overlay={overlay} />
      <main>{children}</main>
      <SiteFooter doc={doc} ctx={ctx} list={listPages} showBranding={showBranding} />
      {after}
    </div>
  );
}

/** A website's colours, fonts and design kit without its top bar or footer, for previews of single sections. */
export function SiteFrame({ doc, children }: { doc: SiteDoc; children: ReactNode }) {
  const kit = doc.theme.kit;
  return (
    <div className="s-site @container relative w-full antialiased [font-family:var(--s-body)]" data-motion="off" data-mood={kit.mood} data-btn={kit.buttons} data-cards={kit.cards} data-head={kit.headings}
      style={{ ...themeVars(doc.theme), background: "var(--s-bg)", color: "var(--s-text)" } as CSSProperties}>
      <link rel="stylesheet" href={fontHref(doc.theme)} precedence="default" />
      {children}
    </div>
  );
}

export function SiteRenderer({
  doc, page, basePath, mode, siteId = null, showBranding = true, alts, extraLinks, after,
}: { doc: SiteDoc; page: Page; basePath: string; mode: RenderMode; siteId?: string | null; showBranding?: boolean; alts?: Record<string, string>; extraLinks?: ShellLink[]; after?: ReactNode }) {
  const ctx: Ctx = { basePath, mode, siteId, pagePath: "/" + page.slug, alts };
  return (
    <SiteShell doc={doc} page={page} ctx={ctx} showBranding={showBranding} extraLinks={extraLinks} after={after}>
      {page.sections.length === 0 && (
        <div className="mx-auto max-w-2xl px-6 py-32 text-center text-[var(--s-muted)]">This page has no sections yet.</div>
      )}
      {(() => { const anchors = sectionAnchors(page); return page.sections.map((s) => <SectionView key={s.id} section={s} ctx={ctx} anchor={anchors.get(s.id)?.id} />); })()}
    </SiteShell>
  );
}

export type { Ctx as RenderCtx };
