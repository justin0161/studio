// The Blog on published websites: a list of posts (with categories, search and pages) and a
// page for every post, with a contents list, related posts and BlogPosting structured data.
import { notFound } from "next/navigation";
import { list, t, type Item } from "@/lib/apps/collections";
import { postDate, postSummary, sortPosts } from "@/lib/apps/blog";
import { readingMinutes, richHeadings, richText } from "@/lib/apps/rich";
import type { PublicApps } from "@/lib/apps/site-pages";
import { jsonLdScript } from "@/lib/apps/seo";
import { AppHero, BTN_GHOST, Chips, Crumbs, DISPLAY, Empty, Photo, Pill, RADIUS, SearchBox, WRAP, one, qs } from "./kit";

/** A comfortable reading width for the article itself. */
const NARROW = "mx-auto w-full max-w-3xl px-5 @3xl:px-10";
import { ShareButton } from "./client";
import { RichContent } from "./RichContent";

type SP = Record<string, string | string[] | undefined>;
type Ctx = { slug: string; base: string; apps: PublicApps; items: Item[]; sp: SP; brand: string; origin: string; now: number };

const PER_PAGE = 12;
const fmtDay = (d: string) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "");
const cover = (i: Item) => list(i, "images")[0] ?? "";
function Meta({ i, author }: { i: Item; author?: string }) {
  const dot = <span aria-hidden>·</span>;
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-[14px] text-[var(--s-muted)]">
      {author && <><span className="font-medium text-[var(--s-text)]">{author}</span>{dot}</>}
      <time dateTime={postDate(i)}>{fmtDay(postDate(i))}</time>{dot}
      <span>{readingMinutes(i.data.body)} min read</span>
    </p>
  );
}

function PostCard({ i, base, lead = false }: { i: Item; base: string; lead?: boolean }) {
  const href = `${base}/blog/${i.slug}`;
  return (
    <article className={`group relative flex flex-col ${lead ? "@3xl:grid @3xl:grid-cols-[1.25fr_1fr] @3xl:items-center @3xl:gap-10" : ""}`}>
      <a href={href} tabIndex={-1} aria-hidden className={`block overflow-hidden ${RADIUS} border border-[var(--s-border)]`}>
        <Photo src={cover(i)} alt="" className="aspect-[16/10] w-full transition duration-500 group-hover:scale-[1.02]" />
      </a>
      <div className={lead ? "mt-5 @3xl:mt-0" : "mt-4"}>
        {t(i, "category") && <p className="mb-2 text-[12.5px] font-semibold uppercase tracking-[0.12em] text-[var(--s-accent-surface)]">{t(i, "category")}</p>}
        <h2 className={`${DISPLAY} ${lead ? "text-[1.9rem] leading-[1.1] @3xl:text-[2.4rem]" : "text-[1.3rem] leading-snug"}`}>
          <a href={href} className="hover:underline decoration-2 underline-offset-4">{t(i, "title")}</a>
        </h2>
        <p className={`mt-2.5 leading-relaxed text-[var(--s-text)]/80 ${lead ? "text-[16.5px]" : "line-clamp-3 text-[15px]"}`}>{postSummary(i, lead ? 240 : 160)}</p>
        <div className="mt-3"><Meta i={i} /></div>
      </div>
    </article>
  );
}

export function BlogList({ base, apps, items, sp }: Ctx) {
  const b = apps.blog!;
  const all = sortPosts(items);
  const category = one(sp.category);
  const q = one(sp.q).trim();
  const cats = [...new Map(all.map((i) => [t(i, "category"), 0])).keys()].filter(Boolean).sort();
  const lc = q.toLowerCase();
  const rows = all.filter((i) => (!category || t(i, "category") === category) && (!q || `${t(i, "title")} ${t(i, "summary")} ${list(i, "tags").join(" ")} ${richText(i.data.body)}`.toLowerCase().includes(lc)));
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(one(sp.page)) || 1));
  const shown = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const lead = page === 1 && !category && !q ? shown[0] : undefined;
  const rest = lead ? shown.slice(1) : shown;
  const href = (p: number) => `${base}/blog${qs({ category, q, page: p > 1 ? p : undefined })}`;
  return (
    <>
      <AppHero eyebrow={b.navLabel} title={b.title} intro={b.intro} />
      <section className={`${WRAP} py-12 @3xl:py-16`}>
        {(cats.length > 1 || all.length > 6) && (
          <div className="mb-10 flex flex-col gap-4 @3xl:flex-row @3xl:items-center @3xl:justify-between">
            {cats.length > 1 ? <Chips label="Categories" items={[{ label: "All posts", href: `${base}/blog${qs({ q })}`, on: !category }, ...cats.map((c) => ({ label: c, href: `${base}/blog${qs({ category: c, q })}`, on: category === c }))]} /> : <span />}
            {all.length > 6 && <SearchBox action={`${base}/blog`} q={q} placeholder="Search posts" keep={{ category }} />}
          </div>
        )}
        {all.length === 0 ? <Empty title="No posts yet" text="The first post will appear here soon." />
          : rows.length === 0 ? <Empty title="No posts found" text="Try another word or category." action={<a href={`${base}/blog`} className={BTN_GHOST}>See all posts</a>} /> : (
            <>
              {lead && <div className={rest.length ? "mb-14 border-b border-[var(--s-border)] pb-14" : ""}><PostCard i={lead} base={base} lead /></div>}
              {rest.length > 0 && <div className="grid gap-x-8 gap-y-12 @2xl:grid-cols-2 @5xl:grid-cols-3">{rest.map((i) => <PostCard key={i.id} i={i} base={base} />)}</div>}
              {pages > 1 && (
                <nav aria-label="Pages" className="mt-14 flex items-center justify-center gap-3">
                  {page > 1 ? <a href={href(page - 1)} className={BTN_GHOST}>Newer posts</a> : <span />}
                  <span className="text-[14.5px] text-[var(--s-muted)]">Page {page} of {pages}</span>
                  {page < pages ? <a href={href(page + 1)} className={BTN_GHOST}>Older posts</a> : <span />}
                </nav>
              )}
            </>
          )}
      </section>
    </>
  );
}

export function PostPage({ base, apps, items, brand, origin }: Ctx, itemSlug: string) {
  const b = apps.blog!;
  const posts = sortPosts(items);
  const i = posts.find((x) => x.slug === itemSlug);
  if (!i) notFound();
  const author = b.showAuthor ? t(i, "author") || b.author : "";
  const headings = richHeadings(i.data.body);
  const url = `${origin}${base}/blog/${i.slug}`;
  const sameCat = posts.filter((x) => x.id !== i.id && t(i, "category") && t(x, "category") === t(i, "category"));
  const related = [...sameCat, ...posts.filter((x) => x.id !== i.id && !sameCat.includes(x))].slice(0, 3);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "BlogPosting", headline: t(i, "title").slice(0, 110), description: postSummary(i),
    datePublished: postDate(i), dateModified: (i.updated_at || i.created_at).slice(0, 10), mainEntityOfPage: url, url,
    ...(cover(i) ? { image: [cover(i)] } : {}),
    author: author ? { "@type": "Person", name: author } : { "@type": "Organization", name: brand },
    publisher: { "@type": "Organization", name: brand },
    ...(t(i, "category") ? { articleSection: t(i, "category") } : {}),
    ...(list(i, "tags").length ? { keywords: list(i, "tags").join(", ") } : {}),
    wordCount: richText(i.data.body).split(/\s+/).filter(Boolean).length,
  };
  return (
    <>
      {/* Structured data from the cleaned post, escaped for a <script> tag. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />
      <article>
        <header className={`${NARROW} pt-8 @3xl:pt-12`}>
          <Crumbs items={[{ label: b.navLabel, href: `${base}/blog` }, { label: t(i, "title") }]} />
          {t(i, "category") && <a href={`${base}/blog${qs({ category: t(i, "category") })}`} className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--s-accent-surface)] hover:underline">{t(i, "category")}</a>}
          <h1 className={`${DISPLAY} mt-3 text-[2.3rem] leading-[1.06] @3xl:text-[3.2rem]`}>{t(i, "title")}</h1>
          {t(i, "summary") && <p className="mt-5 text-[19px] leading-relaxed text-[var(--s-text)]/75">{t(i, "summary")}</p>}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-y border-[var(--s-border)] py-4">
            <Meta i={i} author={author} />
            <ShareButton title={t(i, "title")} />
          </div>
        </header>
        {cover(i) && (
          <div className="mx-auto mt-8 w-full max-w-5xl px-5 @3xl:px-10">
            <div className={`overflow-hidden ${RADIUS} border border-[var(--s-border)]`}><Photo src={cover(i)} alt={t(i, "imageAlt")} className="aspect-[16/9] w-full" /></div>
          </div>
        )}
        <div className={`${NARROW} py-10 @3xl:py-14`}>
          {headings.length >= 3 && (
            <details className={`mb-10 ${RADIUS} border border-[var(--s-border)] bg-[var(--s-surface)] px-5 py-4`} open>
              <summary className="cursor-pointer select-none text-[15px] font-semibold">In this post</summary>
              <ol className="mt-3 space-y-1.5 text-[15px]">
                {headings.map((h) => <li key={h.id} className={h.level === 3 ? "pl-4" : ""}><a href={`#${h.id}`} className="text-[var(--s-text)]/80 hover:text-[var(--s-text)] hover:underline">{h.text}</a></li>)}
              </ol>
            </details>
          )}
          <RichContent doc={i.data.body} />
          {list(i, "tags").length > 0 && <div className="mt-10 flex flex-wrap gap-2">{list(i, "tags").map((tag) => <Pill key={tag}>#{tag}</Pill>)}</div>}
          <div className="mt-10 flex flex-wrap gap-2 border-t border-[var(--s-border)] pt-8"><a href={`${base}/blog`} className={BTN_GHOST}>All posts</a><ShareButton title={t(i, "title")} /></div>
        </div>
      </article>
      {related.length > 0 && (
        <section className="border-t border-[var(--s-border)] bg-[var(--s-surface)]">
          <div className={`${WRAP} py-14 @3xl:py-16`}>
            <h2 className={`${DISPLAY} mb-8 text-[1.8rem]`}>Keep reading</h2>
            <div className="grid gap-x-8 gap-y-12 @2xl:grid-cols-2 @5xl:grid-cols-3">{related.map((x) => <PostCard key={x.id} i={x} base={base} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}

/** Title, description and sharing details for a blog page. */
export function blogMeta(route: { view: "list" } | { view: "item"; slug: string }, apps: PublicApps, items: Item[], brand: string) {
  const b = apps.blog!;
  if (route.view === "list") return { title: `${b.title} | ${brand}`, description: b.intro, found: true as const };
  const i = items.find((x) => x.kind === "post" && x.slug === route.slug);
  if (!i) return { title: "Not found", description: "", found: false as const };
  return {
    title: t(i, "seoTitle") || `${t(i, "title")} | ${brand}`,
    description: t(i, "seoDescription") || postSummary(i),
    image: cover(i) || undefined, found: true as const,
    article: { published: postDate(i), modified: (i.updated_at || i.created_at).slice(0, 10), author: (b.showAuthor && (t(i, "author") || b.author)) || "", tags: list(i, "tags"), section: t(i, "category") },
  };
}
