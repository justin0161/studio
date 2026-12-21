import { Fragment, type ReactNode } from "react";
import { ArrowRight, Lightbulb } from "lucide-react";
import { JsonLd, StartCta } from "@/components/marketing/Chrome";
import { appHref, marketingHref, pressHref } from "@/lib/domains";
import { pressDate } from "@/lib/press";
import type { Article, Block } from "@/lib/content/types";
import { pageInfo, readMinutes } from "@/lib/content/registry";
import { slugify } from "@/lib/utils";

/** Where an href written in content points: marketing pages, app pages or another website. */
export function contentHref(href: string): string {
  if (href.startsWith("app:")) return appHref(href.slice(4));
  if (href.startsWith("/")) return pageHref(href);
  return href;
}

/** A marketing path as a full link; press pages may live on their own address. */
export function pageHref(path: string): string {
  if (path === "/press" || path.startsWith("/press/")) return pressHref(path.slice(7));
  return marketingHref(path);
}

/** Text with [links](href) and **bold**. */
export function Rich({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1] && m[2].startsWith("/") && !pageInfo(m[2])) {
      parts.push(m[1]); // a page that isn't live yet
    } else if (m[1]) {
      const href = m[2];
      const external = /^https?:/.test(href);
      parts.push(
        <a key={i++} href={contentHref(href)} className="font-medium text-[#3a2fb4] underline decoration-[#3a2fb4]/30 underline-offset-[3px] hover:decoration-[#3a2fb4]" {...(external ? { rel: "noopener" } : {})}>
          {m[1]}
        </a>,
      );
    } else parts.push(<strong key={i++} className="font-semibold text-[#151420]">{m[3]}</strong>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

/** Plain text for search engines and summaries (links and bold removed). */
export function plain(text: string) {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1");
}

const P = "mt-4 text-[17px] leading-[1.75] text-[#2b2938]";

function BlockView({ b, ctaHref }: { b: Block; ctaHref: string }) {
  if ("p" in b) return <p className={P}><Rich text={b.p} /></p>;
  if ("h2" in b) return <h2 id={slugify(b.h2, 60)} className="mt-12 scroll-mt-24 text-[1.5rem] font-semibold leading-snug tracking-[-0.02em]">{b.h2}</h2>;
  if ("h3" in b) return <h3 className="mt-8 text-[1.18rem] font-semibold leading-snug tracking-[-0.01em]">{b.h3}</h3>;
  if ("list" in b) return <ul className="mt-4 list-disc space-y-2 ps-6 text-[17px] leading-[1.65] text-[#2b2938] marker:text-[#77748a]">{b.list.map((t) => <li key={t}><Rich text={t} /></li>)}</ul>;
  if ("steps" in b) return (
    <ol className="mt-5 space-y-3">
      {b.steps.map((t, n) => (
        <li key={t} className="flex gap-3.5 text-[17px] leading-[1.65] text-[#2b2938]">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-[#efedff] text-[13px] font-semibold text-[#3a2fb4]">{n + 1}</span>
          <span><Rich text={t} /></span>
        </li>
      ))}
    </ol>
  );
  if ("tip" in b) return (
    <aside className="mt-6 flex gap-3 rounded-2xl bg-[#f7f5f0] p-5 text-[16px] leading-[1.65] text-[#2b2938]">
      <Lightbulb className="mt-1 size-5 shrink-0 text-[#b7791f]" aria-hidden />
      <p><Rich text={b.tip} /></p>
    </aside>
  );
  if ("table" in b) return (
    <div className="mt-6 overflow-x-auto rounded-2xl border border-black/[.08]">
      <table className="w-full min-w-[520px] text-start text-[15px]">
        <thead className="bg-[#f7f5f0]"><tr>{b.table.head.map((h) => <th key={h} scope="col" className="px-4 py-3 text-start font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-black/[.06]">
          {b.table.rows.map((r) => <tr key={r.join("|")}>{r.map((c, n) => n === 0 ? <th key={n} scope="row" className="px-4 py-3 text-start align-top font-medium">{c}</th> : <td key={n} className="px-4 py-3 align-top text-[#4a4658]"><Rich text={c} /></td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
  return (
    <aside className="mt-8 rounded-2xl bg-[#100e0b] p-6 text-white">
      <p className="text-[16.5px] leading-relaxed text-white/80"><Rich text={b.cta} /></p>
      <a href={ctaHref} className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14.5px] font-semibold text-[#151420] hover:bg-white/90">Try it free<ArrowRight className="size-4" /></a>
    </aside>
  );
}

export type Crumb = { label: string; href: string };

/** One long-form page: breadcrumbs, title, "In short", contents, body, FAQs, related pages and a free sign-up prompt. */
export function ArticleView({ a, path, crumbs, eyebrow, ctaTitle, ctaText, ctaLabel, ctaHref, schemaType = "Article", secondary, children }: {
  a: Article;
  path: string;
  crumbs: Crumb[];
  eyebrow?: string;
  ctaTitle: string;
  ctaText: string;
  ctaLabel?: string;
  ctaHref?: string;
  schemaType?: "Article" | "BlogPosting" | "NewsArticle" | "DefinedTerm";
  /** The page already has its own h1 above (a tool): show this as a section heading instead. */
  secondary?: string;
  children?: ReactNode;
}) {
  const startHref = ctaHref ?? appHref("/app/create");
  const toc = a.body.flatMap((b) => ("h2" in b ? [b.h2] : []));
  const related = [...new Set(a.related ?? [])].map((p) => ({ path: p, info: pageInfo(p) })).filter((r) => r.info);
  const url = pageHref(path);
  const updated = a.updated ?? a.published;
  const ld: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [...crumbs, { label: a.title, href: path }].map((c, n) => ({ "@type": "ListItem", position: n + 1, name: c.label, item: pageHref(c.href) })),
    },
    schemaType === "DefinedTerm"
      ? { "@context": "https://schema.org", "@type": "DefinedTerm", name: a.title.replace(/^What (is|are) (an? )?/i, "").replace(/\?$/, ""), description: a.description, url, inDefinedTermSet: marketingHref("/glossary") }
      : { "@context": "https://schema.org", "@type": schemaType, headline: a.title, description: a.description, datePublished: a.published, dateModified: updated, author: { "@type": "Organization", name: "Work Office App", url: marketingHref("/about") }, publisher: { "@type": "Organization", name: "Work Office App", url: marketingHref("/") }, mainEntityOfPage: url, inLanguage: "en-GB" },
  ];
  if (a.faq?.length) ld.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: a.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: plain(f.a) } })) });

  return (
    <>
      {ld.map((d, n) => <JsonLd key={n} data={d} />)}
      <article className="mx-auto max-w-[740px] px-5 pb-16 pt-10 sm:px-8 sm:pt-14">
        {!secondary && (
          <nav aria-label="Breadcrumb" className="text-[13px] text-[#77748a]">
            <ol className="flex flex-wrap items-center gap-1.5">
              {crumbs.map((c) => <Fragment key={c.href}><li><a href={pageHref(c.href)} className="hover:text-[#151420]">{c.label}</a></li><li aria-hidden>/</li></Fragment>)}
              <li aria-current="page" className="truncate text-[#4a4658]">{a.title}</li>
            </ol>
          </nav>
        )}
        {eyebrow && <p className="mt-6 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#3a2fb4]">{eyebrow}</p>}
        {secondary
          ? <h2 className="text-[1.9rem] font-semibold leading-[1.1] tracking-[-0.03em] text-balance">{secondary}</h2>
          : <h1 className="mt-3 text-[2.2rem] font-semibold leading-[1.07] tracking-[-0.04em] text-balance sm:text-[2.9rem]">{a.title}</h1>}
        <p className="mt-4 text-[14px] text-[#77748a]">{`${a.updated ? "Updated" : "Published"} ${pressDate(updated)} · ${readMinutes(a)} minute read · By the Work Office App team`}</p>

        {a.summary && (
          <section aria-label="In short" className="mt-8 rounded-2xl border border-[#3a2fb4]/15 bg-[#f6f5ff] p-5 sm:p-6">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#3a2fb4]">In short</h2>
            <ul className="mt-3 space-y-2 text-[16.5px] leading-[1.6] text-[#2b2938]">
              {a.summary.map((s) => <li key={s} className="flex gap-2.5"><span className="mt-[11px] size-1.5 shrink-0 rounded-full bg-[#3a2fb4]" /><span><Rich text={s} /></span></li>)}
            </ul>
          </section>
        )}

        {toc.length >= 4 && (
          <nav aria-label="On this page" className="mt-8 border-s-2 border-black/[.08] ps-5">
            <p className="text-[13px] font-semibold text-[#77748a]">On this page</p>
            <ol className="mt-2 space-y-1.5 text-[15px]">
              {toc.map((h) => <li key={h}><a href={`#${slugify(h, 60)}`} className="text-[#4a4658] hover:text-[#151420] hover:underline">{h}</a></li>)}
            </ol>
          </nav>
        )}

        <div className="mt-4">{a.body.map((b, n) => <BlockView key={n} b={b} ctaHref={startHref} />)}</div>
        {children}

        {!!a.faq?.length && (
          <section className="mt-14">
            <h2 id="questions" className="text-[1.5rem] font-semibold tracking-[-0.02em]">Common questions</h2>
            <div className="mt-4 divide-y divide-black/[.08] border-y border-black/[.08]">
              {a.faq.map((f) => (
                <details key={f.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-[17px] font-semibold">
                    <h3>{f.q}</h3><span aria-hidden className="mt-1 text-[#77748a] transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-[16.5px] leading-[1.7] text-[#2b2938]"><Rich text={f.a} /></p>
                </details>
              ))}
            </div>
          </section>
        )}

        {!!related.length && (
          <section className="mt-14">
            <h2 className="text-[1.25rem] font-semibold tracking-[-0.02em]">Read next</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {related.map(({ path: p, info }) => (
                <li key={p}>
                  <a href={pageHref(p)} className="group block h-full rounded-2xl border border-black/[.08] p-5 transition hover:border-black/20 hover:bg-[#faf9f6]">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#77748a]">{info!.kind}</p>
                    <p className="mt-1.5 text-[16px] font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{info!.title}</p>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
      <StartCta title={ctaTitle} text={ctaText} label={ctaLabel} href={startHref} />
    </>
  );
}
