// Building blocks for app pages on published websites (Shop, Directory, Properties, Pricing,
// Events, Careers). Everything is styled from the website's own theme variables, so each app
// page looks like it was designed with the rest of the site.
import type { ReactNode } from "react";

export const WRAP = "mx-auto w-full max-w-[76rem] px-5 @3xl:px-10";
export const RADIUS = "rounded-[var(--s-radius)]";
export const BTN = "inline-flex items-center justify-center gap-2 rounded-[max(calc(var(--s-radius)*0.75),6px)] px-5 py-3 text-[15px] font-semibold tracking-[-0.01em] transition duration-200 disabled:opacity-50";
export const BTN_PRIMARY = `${BTN} bg-[var(--s-primary)] text-[var(--s-on-primary)] shadow-[0_8px_24px_-10px_color-mix(in_srgb,var(--s-primary)_70%,transparent)] hover:brightness-110 hover:-translate-y-px`;
export const BTN_GHOST = `${BTN} border border-[var(--s-border)] hover:bg-[var(--s-surface)]`;
export const FIELD = "w-full rounded-[max(calc(var(--s-radius)*0.6),6px)] border border-[var(--s-border)] bg-[var(--s-bg)] px-3.5 py-2.5 text-[15px] text-[var(--s-text)] outline-none transition placeholder:text-[var(--s-muted)] focus:border-[var(--s-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--s-primary)_22%,transparent)]";
export const LABEL = "mb-1.5 block text-[13.5px] font-semibold";
export const DISPLAY = "[font-family:var(--s-heading)] font-semibold tracking-[-0.03em] text-balance";
export const CARD = `group block overflow-hidden ${RADIUS} border border-[var(--s-border)] bg-[var(--s-bg)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-28px_rgba(0,0,0,.35)]`;

/** The banner at the top of every app page. */
export function AppHero({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-[var(--s-border)] bg-[var(--s-surface)]">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--s-primary)_22%,transparent),transparent)]" />
      <div className={`${WRAP} relative py-14 @3xl:py-20`}>
        {eyebrow && eyebrow.trim().toLowerCase() !== title.trim().toLowerCase() && <p className="mb-3 text-[13px] font-semibold uppercase tracking-[0.16em] text-[var(--s-accent-surface)]">{eyebrow}</p>}
        <h1 className={`${DISPLAY} max-w-3xl text-[2.4rem] leading-[1.04] @3xl:text-[3.4rem]`}>{title}</h1>
        {intro && <p className="mt-4 max-w-2xl whitespace-pre-line text-[17px] leading-relaxed text-[var(--s-muted)]">{intro}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </section>
  );
}

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-[13.5px] text-[var(--s-muted)]">
      {items.map((c, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {i > 0 && <span aria-hidden>/</span>}
          {c.href ? <a href={c.href} className="hover:text-[var(--s-text)] hover:underline">{c.label}</a> : <span className="text-[var(--s-text)]">{c.label}</span>}
        </span>
      ))}
    </nav>
  );
}

export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className={`${RADIUS} border border-dashed border-[var(--s-border)] px-6 py-16 text-center`}>
      <p className={`${DISPLAY} text-[1.5rem]`}>{title}</p>
      <p className="mx-auto mt-2 max-w-md text-[15.5px] leading-relaxed text-[var(--s-muted)]">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Pill({ children, tone = "soft", className = "" }: { children: ReactNode; tone?: "soft" | "solid" | "dark" | "good" | "warn"; className?: string }) {
  const tones = {
    soft: "bg-[var(--s-surface)] text-[var(--s-text)] ring-1 ring-inset ring-[var(--s-border)]",
    solid: "bg-[var(--s-primary)] text-[var(--s-on-primary)]",
    dark: "bg-black/75 text-white backdrop-blur",
    good: "bg-[#dcfce7] text-[#166534]",
    warn: "bg-[#fef3c7] text-[#92400e]",
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12.5px] font-semibold ${tones[tone]} ${className}`}>{children}</span>;
}

/** A photo, or the theme's soft gradient when there isn't one. */
export function Photo({ src, alt, className = "" }: { src?: string; alt: string; className?: string }) {
  if (!src) return <div aria-hidden className={`${className} bg-[linear-gradient(135deg,var(--s-surface),color-mix(in_srgb,var(--s-primary)_22%,var(--s-surface)))]`} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" decoding="async" className={`${className} object-cover`} />;
}

/** Plain text with paragraphs and line breaks, never HTML. */
export function Prose({ text, className = "" }: { text: string; className?: string }) {
  const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return <div className={`space-y-4 text-[16.5px] leading-[1.75] text-[var(--s-text)]/90 ${className}`}>{paras.map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}</div>;
}

export function Ticks({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((x) => (
        <li key={x} className="flex gap-3 text-[15.5px] leading-relaxed">
          <svg viewBox="0 0 20 20" className="mt-1 size-[18px] shrink-0 text-[var(--s-accent)]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 10.5 3.2 3.2L15 7" /></svg>
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

/** Filter chips that are plain links, so filtering works without JavaScript and can be shared. */
export function Chips({ items, label }: { items: { label: string; href: string; on: boolean; count?: number }[]; label: string }) {
  return (
    <nav aria-label={label} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 @3xl:mx-0 @3xl:flex-wrap @3xl:px-0">
      {items.map((c) => (
        <a key={c.href} href={c.href} aria-current={c.on ? "true" : undefined}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-medium transition ${c.on ? "bg-[var(--s-text)] text-[var(--s-bg)]" : "border border-[var(--s-border)] hover:bg-[var(--s-surface)]"}`}>
          {c.label}{c.count !== undefined && <span className={c.on ? "opacity-70" : "text-[var(--s-muted)]"}>{c.count}</span>}
        </a>
      ))}
    </nav>
  );
}

/** A search box that submits as a normal form (works without JavaScript), keeping other filters. */
export function SearchBox({ action, q, placeholder, keep = {} }: { action: string; q: string; placeholder: string; keep?: Record<string, string> }) {
  return (
    <form action={action} method="get" role="search" className="relative w-full @3xl:max-w-sm">
      {Object.entries(keep).filter(([, v]) => v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-[var(--s-muted)]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input type="search" name="q" defaultValue={q} placeholder={placeholder} aria-label={placeholder} maxLength={80} className={`${FIELD} pl-10`} />
    </form>
  );
}

export function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className={`${RADIUS} bg-[var(--s-surface)] px-4 py-3.5`}>
      <p className="text-[12.5px] font-medium text-[var(--s-muted)]">{label}</p>
      <p className="mt-0.5 text-[16px] font-semibold">{value}</p>
    </div>
  );
}

/** Builds a query string from the filters that are set. */
export function qs(params: Record<string, string | number | undefined | null>) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : "";
}

export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v ?? "").slice(0, 80);
