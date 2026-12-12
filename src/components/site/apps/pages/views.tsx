// The app pages on published websites: Shop, Directory, Properties, Pricing, Early access,
// Roadmap, Changelog, Events and Careers. Server-rendered from the published items; filters
// are ordinary links and forms, so every page works (and can be shared) without JavaScript.
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import {
  CHANGELOG_TAGS, JOB_TYPES, PROPERTY_STATUS, PROPERTY_TYPES, ROADMAP_STAGES, WORKPLACES,
  formatMoney, jobOpen, list, n, optionLabel, propertyPrice, sortEvents, t, type Item,
} from "@/lib/apps/collections";
import { dateIn } from "@/lib/apps/bookings";
import type { AppRoute, PublicApps } from "@/lib/apps/site-pages";
import {
  AppHero, BTN_GHOST, BTN_PRIMARY, CARD, Chips, Crumbs, DISPLAY, Empty, Fact, FIELD, Photo, Pill, Prose, RADIUS, SearchBox, Ticks, WRAP, one, qs,
} from "./kit";
import { BlogList, PostPage, blogMeta } from "./blog";
import { AddToCalendar, AddToCart, EnquiryForm, Gallery, IdeaForm, ListingForm, MortgageCalc, Pricing, RsvpForm, ShareButton, VoteButton, WaitlistForm } from "./client";

export type SP = Record<string, string | string[] | undefined>;
type Ctx = { slug: string; base: string; apps: PublicApps; items: Item[]; sp: SP; brand: string; origin: string; /** The time of this request (ms). */ now: number };

const PER_PAGE = 24;
const lc = (s: string) => s.toLowerCase();
const matches = (i: Item, q: string, keys: string[]) => !q || keys.some((k) => lc(t(i, k)).includes(lc(q)) || list(i, k).some((x) => lc(x).includes(lc(q))));
const first = (i: Item, k = "images") => list(i, k)[0] ?? "";

function Section({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`${WRAP} py-12 @3xl:py-16 ${className}`}>{children}</section>;
}

function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-3">
      {page > 1 ? <a href={href(page - 1)} className={BTN_GHOST}>Previous</a> : <span />}
      <span className="text-[14.5px] text-[var(--s-muted)]">Page {page} of {pages}</span>
      {page < pages ? <a href={href(page + 1)} className={BTN_GHOST}>Next</a> : <span />}
    </nav>
  );
}

function paginate<T>(rows: T[], sp: SP) {
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Number(one(sp.page)) || 1));
  return { page, pages, rows: rows.slice((page - 1) * PER_PAGE, page * PER_PAGE) };
}

function categoriesOf(items: Item[], order: string[] = []) {
  const counts = new Map<string, number>();
  for (const i of items) { const c = t(i, "category"); if (c) counts.set(c, (counts.get(c) ?? 0) + 1); }
  const known = order.filter((c) => counts.has(c));
  return [...known, ...[...counts.keys()].filter((c) => !known.includes(c)).sort()].map((c) => ({ name: c, count: counts.get(c)! }));
}

/* ================================================================ shop */

function ShopList({ base, apps, items, sp }: Ctx) {
  const s = apps.store!;
  const q = one(sp.q), cat = one(sp.category), sort = one(sp.sort);
  const cats = categoriesOf(items);
  let rows = items.filter((i) => (!cat || t(i, "category") === cat) && matches(i, q, ["title", "summary", "category", "description"]));
  if (sort === "price-asc") rows = [...rows].sort((a, b) => (n(a, "price") ?? 0) - (n(b, "price") ?? 0));
  if (sort === "price-desc") rows = [...rows].sort((a, b) => (n(b, "price") ?? 0) - (n(a, "price") ?? 0));
  if (sort === "new") rows = [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const pg = paginate(rows, sp);
  const href = (p: Record<string, string | number | undefined>) => `${base}/shop${qs({ q, category: cat, sort, ...p })}`;
  return (
    <>
      <AppHero eyebrow={s.navLabel} title={s.navLabel} intro={s.intro} />
      <Section>
        {items.length === 0 ? <Empty title="New things are on the way" text="There's nothing in the shop just yet. Please check back soon." /> : <>
          <div className="mb-8 flex flex-col gap-4 @3xl:flex-row @3xl:items-center @3xl:justify-between">
            {cats.length > 1 ? <Chips label="Categories" items={[{ label: "All", href: href({ category: undefined, page: undefined }), on: !cat }, ...cats.map((c) => ({ label: c.name, href: href({ category: c.name, page: undefined }), on: cat === c.name, count: c.count }))]} /> : <span />}
            <div className="flex flex-col gap-2 @xl:flex-row">
              <SearchBox action={`${base}/shop`} q={q} placeholder="Search the shop" keep={{ category: cat, sort }} />
              <form action={`${base}/shop`} method="get" className="@xl:shrink-0">
                {q && <input type="hidden" name="q" value={q} />}{cat && <input type="hidden" name="category" value={cat} />}
                <label className="sr-only" htmlFor="shop-sort">Sort</label>
                <select id="shop-sort" name="sort" defaultValue={sort} className={`${FIELD} pr-8`} data-autosubmit>
                  <option value="">Featured</option><option value="new">Newest</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option>
                </select>
                <noscript><button className={`${BTN_GHOST} ml-2`}>Sort</button></noscript>
              </form>
            </div>
          </div>
          {rows.length === 0 ? <Empty title="Nothing matches" text="Try a different search or category." action={<a href={`${base}/shop`} className={BTN_GHOST}>Show everything</a>} /> : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 @3xl:grid-cols-3 @5xl:grid-cols-4 @3xl:gap-x-6">
              {pg.rows.map((i) => {
                const price = n(i, "price"), was = n(i, "compareAt");
                const sold = i.stock !== null && i.stock <= 0;
                return (
                  <a key={i.id} href={`${base}/shop/${i.slug}`} className="group block">
                    <div className={`relative aspect-[4/5] overflow-hidden ${RADIUS} bg-[var(--s-surface)]`}>
                      <Photo src={first(i)} alt={t(i, "title")} className="size-full transition duration-500 group-hover:scale-[1.04]" />
                      {list(i, "images")[1] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={list(i, "images")[1]} alt="" loading="lazy" className="absolute inset-0 size-full object-cover opacity-0 transition duration-500 group-hover:opacity-100" />
                      )}
                      <div className="absolute left-3 top-3 flex gap-1.5">
                        {sold ? <Pill tone="dark">Sold out</Pill> : was ? <Pill tone="solid">Sale</Pill> : i.featured ? <Pill tone="dark">Featured</Pill> : null}
                      </div>
                    </div>
                    <p className="mt-3 font-semibold leading-snug group-hover:underline">{t(i, "title")}</p>
                    {t(i, "summary") && <p className="mt-0.5 line-clamp-1 text-[14px] text-[var(--s-muted)]">{t(i, "summary")}</p>}
                    <p className="mt-1 flex items-baseline gap-2 tabular-nums">
                      <span className="font-semibold">{price !== null ? formatMoney(price, s.currency) : ""}</span>
                      {was && <span className="text-[14px] text-[var(--s-muted)] line-through">{formatMoney(was, s.currency)}</span>}
                    </p>
                  </a>
                );
              })}
            </div>
          )}
          <Pager page={pg.page} pages={pg.pages} href={(p) => href({ page: p })} />
        </>}
      </Section>
    </>
  );
}

function ProductPage({ slug, base, apps, items }: Ctx, itemSlug: string) {
  const s = apps.store!;
  const i = items.find((x) => x.slug === itemSlug);
  if (!i) notFound();
  const price = n(i, "price") ?? 0, was = n(i, "compareAt");
  const related = items.filter((x) => x.id !== i.id && t(x, "category") && t(x, "category") === t(i, "category")).slice(0, 4);
  return (
    <>
      <Section className="pt-8 @3xl:pt-10">
        <Crumbs items={[{ label: s.navLabel, href: `${base}/shop` }, ...(t(i, "category") ? [{ label: t(i, "category"), href: `${base}/shop${qs({ category: t(i, "category") })}` }] : []), { label: t(i, "title") }]} />
        <div className="grid gap-10 @3xl:grid-cols-[1.15fr_1fr] @3xl:gap-14">
          <Gallery images={list(i, "images")} alt={t(i, "title")} ratio="aspect-square" />
          <div className="@3xl:sticky @3xl:top-28 @3xl:self-start">
            <h1 className={`${DISPLAY} text-[2.1rem] leading-[1.08] @3xl:text-[2.6rem]`}>{t(i, "title")}</h1>
            <p className="mt-4 flex items-baseline gap-3 tabular-nums">
              <span className="text-[1.6rem] font-semibold">{formatMoney(price, s.currency)}</span>
              {was && <><span className="text-[1.1rem] text-[var(--s-muted)] line-through">{formatMoney(was, s.currency)}</span><Pill tone="solid">Save {formatMoney(was - price, s.currency)}</Pill></>}
            </p>
            {t(i, "summary") && <p className="mt-4 text-[17px] leading-relaxed text-[var(--s-muted)]">{t(i, "summary")}</p>}
            <div className="mt-8">
              <AddToCart slug={slug} currency={s.currency} choices={list(i, "choices")} choicesLabel={t(i, "choicesLabel")} stock={i.stock}
                product={{ id: i.id, slug: i.slug, title: t(i, "title"), price, image: first(i) }} />
            </div>
            <ul className="mt-8 space-y-2 border-t border-[var(--s-border)] pt-6 text-[14.5px] text-[var(--s-muted)]">
              {s.shipping.map((x) => <li key={x.name}><strong className="text-[var(--s-text)]">{x.name}</strong>{" · "}{x.price === 0 ? "Free" : formatMoney(x.price, s.currency)}{x.note && ` · ${x.note}`}</li>)}
              {s.freeOver !== null && <li>Free delivery on orders over {formatMoney(s.freeOver, s.currency)}</li>}
            </ul>
            {t(i, "description") && <div className="mt-8 border-t border-[var(--s-border)] pt-6"><Prose text={t(i, "description")} /></div>}
            <div className="mt-6"><ShareButton title={t(i, "title")} /></div>
          </div>
        </div>
      </Section>
      {related.length > 0 && (
        <Section className="border-t border-[var(--s-border)]">
          <h2 className={`${DISPLAY} mb-8 text-[1.8rem]`}>You might also like</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 @3xl:grid-cols-4 @3xl:gap-x-6">
            {related.map((r) => (
              <a key={r.id} href={`${base}/shop/${r.slug}`} className="group block">
                <div className={`aspect-[4/5] overflow-hidden ${RADIUS}`}><Photo src={first(r)} alt={t(r, "title")} className="size-full transition duration-500 group-hover:scale-[1.04]" /></div>
                <p className="mt-3 font-semibold group-hover:underline">{t(r, "title")}</p>
                <p className="tabular-nums text-[var(--s-muted)]">{formatMoney(n(r, "price") ?? 0, s.currency)}</p>
              </a>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}

/* ================================================================ directory */

function DirectoryList({ base, apps, items, sp }: Ctx) {
  const d = apps.directory!;
  const q = one(sp.q), cat = one(sp.category), area = one(sp.area);
  const cats = categoriesOf(items, d.categories);
  const areas = [...new Set(items.map((i) => t(i, "area")).filter(Boolean))].sort();
  const rows = items.filter((i) => (!cat || t(i, "category") === cat) && (!area || t(i, "area") === area) && matches(i, q, ["title", "summary", "category", "area", "tags", "description"]));
  const pg = paginate(rows, sp);
  const href = (p: Record<string, string | number | undefined>) => `${base}/directory${qs({ q, category: cat, area, ...p })}`;
  return (
    <>
      <AppHero eyebrow={d.navLabel} title={d.title} intro={d.intro}>
        <div className="flex flex-col gap-3 @3xl:flex-row @3xl:items-center">
          <SearchBox action={`${base}/directory`} q={q} placeholder="Search by name or what you need" keep={{ category: cat, area }} />
          {d.submissions && <a href={`${base}/directory/add`} className={BTN_GHOST}>Add your business</a>}
        </div>
      </AppHero>
      <Section>
        {items.length === 0 ? <Empty title="The directory is being put together" text="Listings will appear here soon." action={d.submissions ? <a href={`${base}/directory/add`} className={BTN_PRIMARY}>Be the first to be listed</a> : undefined} /> : <>
          <div className="mb-8 space-y-3">
            {cats.length > 1 && <Chips label="Categories" items={[{ label: "All", href: href({ category: undefined, page: undefined }), on: !cat, count: items.length }, ...cats.map((c) => ({ label: c.name, href: href({ category: c.name, page: undefined }), on: cat === c.name, count: c.count }))]} />}
            {areas.length > 1 && (
              <form action={`${base}/directory`} method="get" className="flex items-center gap-2">
                {q && <input type="hidden" name="q" value={q} />}{cat && <input type="hidden" name="category" value={cat} />}
                <label htmlFor="dir-area" className="text-[14px] font-medium text-[var(--s-muted)]">Area</label>
                <select id="dir-area" name="area" defaultValue={area} className={`${FIELD} w-auto py-2`} data-autosubmit>
                  <option value="">Everywhere</option>{areas.map((a) => <option key={a}>{a}</option>)}
                </select>
                <noscript><button className={BTN_GHOST}>Go</button></noscript>
              </form>
            )}
          </div>
          <p className="mb-4 text-[14px] text-[var(--s-muted)]" aria-live="polite">{rows.length} {rows.length === 1 ? "listing" : "listings"}{cat && ` in ${cat}`}{area && ` · ${area}`}{q && ` matching “${q}”`}</p>
          {rows.length === 0 ? <Empty title="No listings match" text="Try another search, area or category." action={<a href={`${base}/directory`} className={BTN_GHOST}>Clear filters</a>} /> : (
            <div className="grid gap-4 @3xl:grid-cols-2 @5xl:grid-cols-3">
              {pg.rows.map((i) => (
                <a key={i.id} href={`${base}/directory/${i.slug}`} className={`${CARD} flex gap-4 p-4`}>
                  <div className="size-20 shrink-0 overflow-hidden rounded-[max(calc(var(--s-radius)*0.6),6px)]">
                    {first(i) ? <Photo src={first(i)} alt="" className="size-full" /> : (
                      <div aria-hidden className={`flex size-full items-center justify-center bg-[var(--s-surface)] ${DISPLAY} text-[1.6rem] text-[var(--s-accent-surface)]`}>{t(i, "title").slice(0, 1).toUpperCase()}</div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-semibold leading-snug group-hover:underline">{t(i, "title")}{i.featured && <Pill tone="solid" className="py-0.5">Featured</Pill>}</p>
                    <p className="mt-0.5 text-[13.5px] text-[var(--s-muted)]">{[t(i, "category"), t(i, "area")].filter(Boolean).join(" · ")}</p>
                    {t(i, "summary") && <p className="mt-1.5 line-clamp-2 text-[14.5px] leading-relaxed">{t(i, "summary")}</p>}
                  </div>
                </a>
              ))}
            </div>
          )}
          <Pager page={pg.page} pages={pg.pages} href={(p) => href({ page: p })} />
        </>}
      </Section>
    </>
  );
}

function ListingPage({ base, apps, items }: Ctx, itemSlug: string) {
  const d = apps.directory!;
  const i = items.find((x) => x.slug === itemSlug);
  if (!i) notFound();
  const website = t(i, "website"), phone = t(i, "phone"), email = t(i, "email"), address = t(i, "address");
  const map = address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : "";
  const more = items.filter((x) => x.id !== i.id && t(x, "category") && t(x, "category") === t(i, "category")).slice(0, 3);
  return (
    <>
      <Section className="pt-8 @3xl:pt-10">
        <Crumbs items={[{ label: d.navLabel, href: `${base}/directory` }, ...(t(i, "category") ? [{ label: t(i, "category"), href: `${base}/directory${qs({ category: t(i, "category") })}` }] : []), { label: t(i, "title") }]} />
        <div className="grid gap-10 @3xl:grid-cols-[1.6fr_1fr]">
          <div>
            <div className="flex flex-wrap gap-2">{t(i, "category") && <Pill>{t(i, "category")}</Pill>}{t(i, "area") && <Pill>{t(i, "area")}</Pill>}</div>
            <h1 className={`${DISPLAY} mt-4 text-[2.3rem] leading-[1.06] @3xl:text-[3rem]`}>{t(i, "title")}</h1>
            {t(i, "summary") && <p className="mt-4 text-[18px] leading-relaxed text-[var(--s-muted)]">{t(i, "summary")}</p>}
            {list(i, "images").length > 0 && <div className="mt-8"><Gallery images={list(i, "images")} alt={t(i, "title")} ratio="aspect-[16/10]" /></div>}
            {t(i, "description") && <div className="mt-8"><Prose text={t(i, "description")} /></div>}
            {list(i, "tags").length > 0 && <div className="mt-8 flex flex-wrap gap-2">{list(i, "tags").map((g) => <a key={g} href={`${base}/directory${qs({ q: g })}`}><Pill>#{g}</Pill></a>)}</div>}
          </div>
          <aside className="@3xl:sticky @3xl:top-28 @3xl:self-start">
            <div className={`${RADIUS} border border-[var(--s-border)] p-5`}>
              <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--s-muted)]">Contact</p>
              <dl className="mt-4 space-y-4 text-[15px]">
                {website && <div><dt className="text-[13px] text-[var(--s-muted)]">Website</dt><dd><a href={website} target="_blank" rel="noopener noreferrer nofollow ugc" className="break-all font-semibold text-[var(--s-accent)] hover:underline">{website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></dd></div>}
                {phone && <div><dt className="text-[13px] text-[var(--s-muted)]">Phone</dt><dd><a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="font-semibold hover:underline">{phone}</a></dd></div>}
                {email && <div><dt className="text-[13px] text-[var(--s-muted)]">Email</dt><dd><a href={`mailto:${email}`} className="break-all font-semibold hover:underline">{email}</a></dd></div>}
                {address && <div><dt className="text-[13px] text-[var(--s-muted)]">Address</dt><dd className="font-semibold">{address}</dd><dd><a href={map} target="_blank" rel="noopener noreferrer" className="text-[14px] text-[var(--s-accent)] hover:underline">Open in Maps</a></dd></div>}
                {t(i, "hours") && <div><dt className="text-[13px] text-[var(--s-muted)]">Opening hours</dt><dd className="whitespace-pre-line font-medium">{t(i, "hours")}</dd></div>}
              </dl>
              {!website && !phone && !email && !address && <p className="mt-3 text-[15px] text-[var(--s-muted)]">No contact details yet.</p>}
              {website && <a href={website} target="_blank" rel="noopener noreferrer nofollow ugc" className={`${BTN_PRIMARY} mt-6 w-full`}>Visit website</a>}
            </div>
            <div className="mt-4"><ShareButton title={t(i, "title")} /></div>
          </aside>
        </div>
      </Section>
      {more.length > 0 && (
        <Section className="border-t border-[var(--s-border)]">
          <h2 className={`${DISPLAY} mb-6 text-[1.6rem]`}>More in {t(i, "category")}</h2>
          <div className="grid gap-4 @3xl:grid-cols-3">
            {more.map((m) => <a key={m.id} href={`${base}/directory/${m.slug}`} className={`${CARD} p-5`}><p className="font-semibold group-hover:underline">{t(m, "title")}</p>{t(m, "summary") && <p className="mt-1 line-clamp-2 text-[14.5px] text-[var(--s-muted)]">{t(m, "summary")}</p>}</a>)}
          </div>
        </Section>
      )}
    </>
  );
}

function DirectoryAdd({ slug, base, apps }: Ctx) {
  const d = apps.directory!;
  return (
    <>
      <AppHero eyebrow={d.navLabel} title="Add your business" intro={d.submitIntro} />
      <Section className="max-w-3xl"><ListingForm slug={slug} categories={d.categories} base={base} /></Section>
    </>
  );
}

/* ================================================================ properties */

function statusPill(i: Item) {
  const st = t(i, "propertyStatus");
  if (!st || st === "available") return null;
  return <Pill tone={st === "sold" || st === "let" ? "dark" : "warn"}>{optionLabel(PROPERTY_STATUS, st)}</Pill>;
}
const area = (v: number | null, unit: "sqft" | "sqm") => (v ? `${v.toLocaleString("en-GB")} ${unit === "sqm" ? "m²" : "sq ft"}` : "");

function PropertyFacts({ i, unit }: { i: Item; unit: "sqft" | "sqm" }) {
  const bits = [
    n(i, "beds") !== null && [`${n(i, "beds")} bed`, "M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 14h18M6 10V7a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"],
    n(i, "baths") !== null && [`${n(i, "baths")} bath`, "M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3ZM6 12V6a2 2 0 0 1 4 0"],
    n(i, "size") && [area(n(i, "size"), unit), "M4 4h16v16H4zM4 9h5V4"],
  ].filter(Boolean) as [string, string][];
  if (!bits.length) return null;
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-[var(--s-muted)]">
      {bits.map(([label, d]) => <span key={label} className="inline-flex items-center gap-1.5"><svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>{label}</span>)}
    </div>
  );
}

function PropertyList({ base, apps, items, sp }: Ctx) {
  const p = apps.properties!;
  const hasSale = items.some((i) => t(i, "listing") === "sale"), hasRent = items.some((i) => t(i, "listing") === "rent");
  const want = one(sp.for), q = one(sp.q), beds = Number(one(sp.beds)) || 0, max = Number(one(sp.max)) || 0, type = one(sp.type), sort = one(sp.sort);
  const showGone = one(sp.all) === "1";
  let rows = items.filter((i) =>
    (!want || t(i, "listing") === want) && (!type || t(i, "type") === type) && (!beds || (n(i, "beds") ?? 0) >= beds) && (!max || (n(i, "price") ?? Infinity) <= max) &&
    (showGone || !["sold", "let"].includes(t(i, "propertyStatus"))) && matches(i, q, ["title", "location", "postcode", "description", "features"]));
  if (sort === "price-asc") rows = [...rows].sort((a, b) => (n(a, "price") ?? 0) - (n(b, "price") ?? 0));
  if (sort === "price-desc") rows = [...rows].sort((a, b) => (n(b, "price") ?? 0) - (n(a, "price") ?? 0));
  if (sort === "new") rows = [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const pg = paginate(rows, sp);
  const types = PROPERTY_TYPES.filter(([k]) => items.some((i) => t(i, "type") === k));
  const keep = { for: want, q, beds: beds || undefined, max: max || undefined, type, sort, all: showGone ? "1" : undefined };
  const href = (x: Record<string, string | number | undefined>) => `${base}/properties${qs({ ...keep, ...x })}`;
  const sel = `${FIELD} py-2.5`;
  return (
    <>
      <AppHero eyebrow={p.navLabel} title={want === "rent" ? "Properties to rent" : want === "sale" ? "Properties for sale" : p.navLabel} intro={p.intro}>
        {items.length > 0 && (
          <form action={`${base}/properties`} method="get" className={`grid gap-2 ${RADIUS} bg-[var(--s-bg)] p-3 shadow-[0_24px_60px_-30px_rgba(0,0,0,.35)] @3xl:grid-cols-[1.6fr_repeat(4,1fr)_auto]`}>
            <input type="search" name="q" defaultValue={q} placeholder="Area, street or postcode" aria-label="Search" maxLength={80} className={sel} />
            {hasSale && hasRent ? (
              <select name="for" defaultValue={want} aria-label="Buy or rent" className={sel}><option value="">Buy or rent</option><option value="sale">Buy</option><option value="rent">Rent</option></select>
            ) : <input type="hidden" name="for" value={want} />}
            <select name="beds" defaultValue={beds ? String(beds) : ""} aria-label="Bedrooms" className={sel}><option value="">Any beds</option>{[1, 2, 3, 4, 5].map((b) => <option key={b} value={b}>{b}+ beds</option>)}</select>
            <input name="max" type="number" min={0} step={1000} inputMode="numeric" defaultValue={max || ""} placeholder="Max price" aria-label="Maximum price" className={sel} />
            {types.length > 1 ? <select name="type" defaultValue={type} aria-label="Type" className={sel}><option value="">Any type</option>{types.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select> : <span className="hidden @3xl:block" />}
            <button className={BTN_PRIMARY}>Search</button>
          </form>
        )}
      </AppHero>
      <Section>
        {items.length === 0 ? <Empty title="New properties coming soon" text="There's nothing listed right now. Please check back, or get in touch to hear about new properties first." /> : <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[15px] text-[var(--s-muted)]" aria-live="polite"><strong className="text-[var(--s-text)]">{rows.length}</strong> {rows.length === 1 ? "property" : "properties"}</p>
            <div className="flex flex-wrap items-center gap-2 text-[14px]">
              <a href={href({ all: showGone ? undefined : "1", page: undefined })} className="text-[var(--s-muted)] underline-offset-4 hover:underline">{showGone ? "Hide sold and let" : "Include sold and let"}</a>
              <span aria-hidden className="text-[var(--s-border)]">|</span>
              {[["", "Featured"], ["new", "Newest"], ["price-asc", "Lowest price"], ["price-desc", "Highest price"]].map(([k, l]) => (
                <a key={k} href={href({ sort: k || undefined, page: undefined })} aria-current={sort === k ? "true" : undefined} className={`rounded-full px-3 py-1 ${sort === k ? "bg-[var(--s-surface)] font-semibold" : "text-[var(--s-muted)] hover:text-[var(--s-text)]"}`}>{l}</a>
              ))}
            </div>
          </div>
          {rows.length === 0 ? <Empty title="No properties match" text="Try widening your search." action={<a href={`${base}/properties`} className={BTN_GHOST}>Clear search</a>} /> : (
            <div className="grid gap-6 @3xl:grid-cols-2 @5xl:grid-cols-3">
              {pg.rows.map((i) => {
                const pr = propertyPrice(i, p.currency);
                return (
                  <a key={i.id} href={`${base}/properties/${i.slug}`} className={CARD}>
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <Photo src={first(i)} alt={t(i, "title")} className="size-full transition duration-500 group-hover:scale-[1.04]" />
                      <div className="absolute left-3 top-3 flex gap-1.5">{statusPill(i)}{i.featured && <Pill tone="solid">Featured</Pill>}</div>
                      {list(i, "images").length > 1 && <span className="absolute bottom-3 right-3"><Pill tone="dark">{list(i, "images").length} photos</Pill></span>}
                    </div>
                    <div className="p-5">
                      {pr.label && <p className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[var(--s-muted)]">{pr.label}</p>}
                      <p className="text-[1.4rem] font-semibold tabular-nums tracking-[-0.02em]">{pr.main}{t(i, "listing") === "rent" && <span className="text-[14px] font-medium text-[var(--s-muted)]"> {t(i, "period") === "pw" ? "pw" : "pcm"}</span>}</p>
                      <p className="mt-1 font-semibold leading-snug group-hover:underline">{t(i, "title")}</p>
                      <p className="mt-0.5 text-[14.5px] text-[var(--s-muted)]">{t(i, "location")}</p>
                      <div className="mt-3"><PropertyFacts i={i} unit={p.areaUnit} /></div>
                    </div>
                  </a>
                );
              })}
            </div>
          )}
          <Pager page={pg.page} pages={pg.pages} href={(x) => href({ page: x })} />
        </>}
      </Section>
    </>
  );
}

function PropertyPage({ slug, base, apps, items }: Ctx, itemSlug: string) {
  const p = apps.properties!;
  const i = items.find((x) => x.slug === itemSlug);
  if (!i) notFound();
  const pr = propertyPrice(i, p.currency);
  const price = n(i, "price");
  const gone = ["sold", "let"].includes(t(i, "propertyStatus"));
  const address = [t(i, "address"), t(i, "location"), t(i, "postcode")].filter(Boolean).join(", ");
  const facts: [string, string][] = ([
    ["Type", optionLabel(PROPERTY_TYPES, t(i, "type"))],
    ["Bedrooms", n(i, "beds") !== null ? String(n(i, "beds")) : ""],
    ["Bathrooms", n(i, "baths") !== null ? String(n(i, "baths")) : ""],
    ["Reception rooms", n(i, "receptions") !== null ? String(n(i, "receptions")) : ""],
    ["Floor area", area(n(i, "size"), p.areaUnit)],
    ["Tenure", { freehold: "Freehold", leasehold: "Leasehold", share: "Share of freehold", commonhold: "Commonhold" }[t(i, "tenure")] ?? ""],
    ["EPC rating", t(i, "epc")],
  ] as [string, string][]).filter(([, v]) => v);
  return (
    <Section className="pt-8 @3xl:pt-10">
      <Crumbs items={[{ label: p.navLabel, href: `${base}/properties` }, { label: t(i, "title") }]} />
      <Gallery images={list(i, "images")} alt={t(i, "title")} ratio="aspect-[4/3] @3xl:aspect-[16/8]" />
      <div className="mt-10 grid gap-10 @3xl:grid-cols-[1.7fr_1fr] @3xl:gap-14">
        <div>
          <div className="flex flex-wrap gap-2">{statusPill(i)}<Pill>{t(i, "listing") === "rent" ? "To rent" : "For sale"}</Pill></div>
          <h1 className={`${DISPLAY} mt-4 text-[2.1rem] leading-[1.08] @3xl:text-[2.7rem]`}>{t(i, "title")}</h1>
          <p className="mt-2 text-[17px] text-[var(--s-muted)]">{address}</p>
          <div className="mt-5">
            {pr.label && t(i, "listing") !== "rent" && <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-[var(--s-muted)]">{pr.label}</p>}
            <p className="text-[2rem] font-semibold tabular-nums tracking-[-0.03em]">{pr.main}{t(i, "listing") === "rent" && <span className="text-[16px] font-medium text-[var(--s-muted)]"> {pr.label}</span>}</p>
          </div>
          {facts.length > 0 && <div className="mt-8 grid grid-cols-2 gap-3 @xl:grid-cols-3">{facts.map(([k, v]) => <Fact key={k} label={k} value={v} />)}</div>}
          {list(i, "features").length > 0 && <div className="mt-10"><h2 className={`${DISPLAY} mb-4 text-[1.5rem]`}>Key features</h2><Ticks items={list(i, "features")} /></div>}
          {t(i, "description") && <div className="mt-10"><h2 className={`${DISPLAY} mb-4 text-[1.5rem]`}>Description</h2><Prose text={t(i, "description")} /></div>}
          {list(i, "floorplans").length > 0 && <div className="mt-10"><h2 className={`${DISPLAY} mb-4 text-[1.5rem]`}>Floor plan</h2><Gallery images={list(i, "floorplans")} alt={`Floor plan of ${t(i, "title")}`} ratio="aspect-[4/3]" /></div>}
          {(t(i, "video") || address) && (
            <div className="mt-10 flex flex-wrap gap-2">
              {t(i, "video") && <a href={t(i, "video")} target="_blank" rel="noopener noreferrer" className={BTN_GHOST}>Video tour</a>}
              {address && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noopener noreferrer" className={BTN_GHOST}>View on map</a>}
              <ShareButton title={t(i, "title")} />
            </div>
          )}
        </div>
        <aside className="space-y-5 @3xl:sticky @3xl:top-28 @3xl:self-start">
          <div className={`${RADIUS} border border-[var(--s-border)] p-5 shadow-[0_30px_60px_-45px_rgba(0,0,0,.45)]`}>
            <p className={`${DISPLAY} mb-4 text-[1.3rem]`}>{gone ? "Ask about similar homes" : "Interested?"}</p>
            <EnquiryForm slug={slug} app="properties" item={i.id} title={t(i, "title")} />
          </div>
          {p.mortgage && t(i, "listing") === "sale" && price && !gone && <MortgageCalc price={price} currency={p.currency} rate={p.rate} deposit={p.deposit} term={p.term} />}
        </aside>
      </div>
    </Section>
  );
}

/* ================================================================ SaaS */

function PricingPage({ base, apps }: Ctx) {
  const s = apps.saas!;
  return (
    <>
      <section className={`${WRAP} pb-6 pt-16 text-center @3xl:pt-24`}>
        <h1 className={`${DISPLAY} mx-auto max-w-3xl text-[2.6rem] leading-[1.04] @3xl:text-[3.6rem]`}>{s.pricingTitle}</h1>
        {s.pricingIntro && <p className="mx-auto mt-4 max-w-2xl text-[18px] leading-relaxed text-[var(--s-muted)]">{s.pricingIntro}</p>}
      </section>
      <Section className="pt-6 @3xl:pt-8"><Pricing plans={s.plans} currency={s.currency} yearlyNote={s.yearlyNote} base={base} /></Section>
      {s.waitlist.on && (
        <Section className="pt-0 text-center">
          <p className="text-[15px] text-[var(--s-muted)]">Not ready yet? <a href={`${base}/early-access`} className="font-semibold text-[var(--s-accent)] underline underline-offset-4">Join the waitlist</a> and we&apos;ll keep you posted.</p>
        </Section>
      )}
    </>
  );
}

function WaitlistPage({ slug, base, apps, brand }: Ctx) {
  const s = apps.saas!;
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-40 mx-auto size-[720px] rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--s-primary)_26%,transparent),transparent)]" />
      <div className={`${WRAP} relative py-20 text-center @3xl:py-28`}>
        <Pill tone="soft" className="mb-6">{brand}</Pill>
        <h1 className={`${DISPLAY} mx-auto max-w-3xl text-[2.7rem] leading-[1.02] @3xl:text-[4rem]`}>{s.waitlist.headline}</h1>
        <p className="mx-auto mt-5 max-w-xl text-[18px] leading-relaxed text-[var(--s-muted)]">{s.waitlist.text}</p>
        <div className="mx-auto mt-10 max-w-lg text-left"><WaitlistForm slug={slug} button={s.waitlist.button} base={base} /></div>
      </div>
    </section>
  );
}

function RoadmapPage({ slug, base, apps, items }: Ctx) {
  const s = apps.saas!;
  const ideas = items.filter((i) => i.kind === "roadmap");
  const cols = ROADMAP_STAGES.map(([k, l]) => ({ k, l, rows: ideas.filter((i) => (t(i, "stage") || "idea") === k).sort((a, b) => b.votes - a.votes) }));
  return (
    <>
      <AppHero eyebrow="Roadmap" title="What we're building" intro="Vote for what you'd like most. It helps us decide what comes next.">
        <div className="flex flex-wrap gap-3">
          {s.roadmap.ideas && <IdeaForm slug={slug} />}
          {s.changelog.on && <a href={`${base}/changelog`} className={BTN_GHOST}>See what&apos;s new</a>}
        </div>
      </AppHero>
      <Section>
        {ideas.length === 0 ? <Empty title="The roadmap is coming soon" text="We're writing up our plans. Check back soon." /> : (
          <div className="grid gap-5 @3xl:grid-cols-2 @5xl:grid-cols-4">
            {cols.map((c) => (
              <div key={c.k} className={`${RADIUS} bg-[var(--s-surface)] p-4`}>
                <h2 className="mb-3 flex items-center justify-between px-1 text-[15px] font-semibold">{c.l}<span className="text-[var(--s-muted)]">{c.rows.length}</span></h2>
                <ul className="space-y-3">
                  {c.rows.map((i) => (
                    <li key={i.id} className={`flex gap-3 ${RADIUS} border border-[var(--s-border)] bg-[var(--s-bg)] p-4`}>
                      <VoteButton slug={slug} item={i.id} votes={i.votes} />
                      <div className="min-w-0"><p className="font-semibold leading-snug">{t(i, "title")}</p>{t(i, "description") && <p className="mt-1 text-[14px] leading-relaxed text-[var(--s-muted)]">{t(i, "description")}</p>}</div>
                    </li>
                  ))}
                  {c.rows.length === 0 && <li className="px-1 py-3 text-[14px] text-[var(--s-muted)]">Nothing here yet.</li>}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}

const fmtDay = (d: string) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "");
const tagTone = (tag: string) => (tag === "new" ? "solid" : tag === "fixed" ? "warn" : "good") as "solid" | "warn" | "good";

function ChangelogPage({ base, items }: Ctx) {
  const posts = items.filter((i) => i.kind === "changelog").sort((a, b) => t(b, "date").localeCompare(t(a, "date")));
  return (
    <>
      <AppHero eyebrow="Changelog" title="What's new" intro="New features, improvements and fixes." />
      <Section className="max-w-4xl">
        {posts.length === 0 ? <Empty title="No updates yet" text="Our first update will appear here." /> : (
          <ol className="relative space-y-12 border-l border-[var(--s-border)] pl-6 @3xl:space-y-16 @3xl:pl-10">
            {posts.map((i) => (
              <li key={i.id} className="relative">
                <span aria-hidden className="absolute -left-[31px] top-1.5 size-3 rounded-full bg-[var(--s-primary)] ring-4 ring-[var(--s-bg)] @3xl:-left-[47px]" />
                <div className="flex flex-wrap items-center gap-2 text-[14px] text-[var(--s-muted)]"><time dateTime={t(i, "date")}>{fmtDay(t(i, "date"))}</time>{t(i, "tag") && <Pill tone={tagTone(t(i, "tag"))}>{optionLabel(CHANGELOG_TAGS, t(i, "tag"))}</Pill>}</div>
                <h2 className={`${DISPLAY} mt-2 text-[1.7rem]`}><a href={`${base}/changelog/${i.slug}`} className="hover:underline">{t(i, "title")}</a></h2>
                {first(i) && <a href={`${base}/changelog/${i.slug}`} className={`mt-4 block overflow-hidden ${RADIUS} border border-[var(--s-border)]`}><Photo src={first(i)} alt="" className="w-full" /></a>}
                <Prose text={t(i, "body").split(/\n{2,}/).slice(0, 2).join("\n\n")} className="mt-4" />
                {t(i, "body").split(/\n{2,}/).length > 2 && <a href={`${base}/changelog/${i.slug}`} className="mt-3 inline-block font-semibold text-[var(--s-accent)] underline underline-offset-4">Read more</a>}
              </li>
            ))}
          </ol>
        )}
      </Section>
    </>
  );
}

function UpdatePage({ base, items }: Ctx, itemSlug: string) {
  const i = items.find((x) => x.kind === "changelog" && x.slug === itemSlug);
  if (!i) notFound();
  return (
    <Section className="max-w-3xl pt-8 @3xl:pt-10">
      <Crumbs items={[{ label: "Changelog", href: `${base}/changelog` }, { label: t(i, "title") }]} />
      <div className="flex flex-wrap items-center gap-2 text-[14px] text-[var(--s-muted)]"><time dateTime={t(i, "date")}>{fmtDay(t(i, "date"))}</time>{t(i, "tag") && <Pill tone={tagTone(t(i, "tag"))}>{optionLabel(CHANGELOG_TAGS, t(i, "tag"))}</Pill>}</div>
      <h1 className={`${DISPLAY} mt-3 text-[2.4rem] leading-[1.06] @3xl:text-[3rem]`}>{t(i, "title")}</h1>
      {list(i, "images").map((src) => <div key={src} className={`mt-8 overflow-hidden ${RADIUS} border border-[var(--s-border)]`}><Photo src={src} alt="" className="w-full" /></div>)}
      <Prose text={t(i, "body")} className="mt-8" />
      <div className="mt-10 flex gap-2"><a href={`${base}/changelog`} className={BTN_GHOST}>All updates</a><ShareButton title={t(i, "title")} /></div>
    </Section>
  );
}

/* ================================================================ events */

function when(i: Item, tz: string) {
  const at = Date.parse(t(i, "starts"));
  if (!at) return { day: "", mon: "", full: "", time: "" };
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, ...o }).format(at);
  const endAt = Date.parse(t(i, "ends"));
  const sameDay = endAt && dateIn(endAt, tz) === dateIn(at, tz);
  const time = f({ hour: "numeric", minute: "2-digit", hour12: true }).replace(":00", "") + (endAt ? ` – ${new Intl.DateTimeFormat("en-GB", { timeZone: tz, ...(sameDay ? {} : { weekday: "short", day: "numeric", month: "short" }), hour: "numeric", minute: "2-digit", hour12: true }).format(endAt).replace(":00", "")}` : "");
  return { day: f({ day: "numeric" }), mon: f({ month: "short" }), full: f({ weekday: "long", day: "numeric", month: "long", year: "numeric" }), time };
}
const placesLeft = (i: Item) => (i.capacity === null ? null : Math.max(0, i.capacity - i.taken));

function EventCard({ i, base, tz, past }: { i: Item; base: string; tz: string; past?: boolean }) {
  const w = when(i, tz);
  const left = placesLeft(i);
  return (
    <a href={`${base}/events/${i.slug}`} className={`${CARD} flex flex-col @3xl:flex-row ${past ? "opacity-75" : ""}`}>
      <div className="relative aspect-[16/9] @3xl:aspect-auto @3xl:w-72 @3xl:shrink-0">
        <Photo src={first(i)} alt={t(i, "title")} className="absolute inset-0 size-full" />
        <div className="absolute left-3 top-3 flex flex-col items-center rounded-[max(calc(var(--s-radius)*0.6),8px)] bg-[var(--s-bg)] px-3 py-1.5 text-center shadow-md">
          <span className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[var(--s-accent)]">{w.mon}</span>
          <span className="text-[1.5rem] font-semibold leading-none tabular-nums">{w.day}</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5 @3xl:p-6">
        <p className="text-[14px] font-medium text-[var(--s-muted)]">{w.full} · {w.time}</p>
        <p className={`${DISPLAY} mt-1 text-[1.45rem] group-hover:underline`}>{t(i, "title")}</p>
        {t(i, "summary") && <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-[var(--s-muted)]">{t(i, "summary")}</p>}
        <div className="mt-auto flex flex-wrap gap-2 pt-4">
          {(t(i, "venue") || t(i, "address")) && <Pill>{t(i, "venue") || t(i, "address")}</Pill>}
          {!t(i, "venue") && !t(i, "address") && <Pill>Online</Pill>}
          {t(i, "price") && <Pill>{t(i, "price")}</Pill>}
          {!past && left !== null && (left === 0 ? <Pill tone="dark">Full</Pill> : left <= 10 ? <Pill tone="warn">{left} {left === 1 ? "place" : "places"} left</Pill> : null)}
        </div>
      </div>
    </a>
  );
}

function EventsList({ base, apps, items, sp, now }: Ctx) {
  const e = apps.events!;
  const { upcoming, past } = sortEvents(items, now);
  const showPast = one(sp.past) === "1";
  const rows = showPast ? past : upcoming;
  return (
    <>
      <AppHero eyebrow={e.navLabel} title={showPast ? "Past events" : "Upcoming events"} intro={e.intro}>
        {past.length > 0 && <Chips label="Events" items={[{ label: "Upcoming", href: `${base}/events`, on: !showPast, count: upcoming.length }, { label: "Past", href: `${base}/events?past=1`, on: showPast, count: past.length }]} />}
      </AppHero>
      <Section className="max-w-5xl">
        {rows.length === 0 ? <Empty title={showPast ? "No past events" : "No events coming up"} text={showPast ? "Past events will show here." : "New dates will be announced here. Check back soon."} /> : (
          <div className="space-y-5">{rows.slice(0, 60).map((i) => <EventCard key={i.id} i={i} base={base} tz={e.timezone} past={showPast} />)}</div>
        )}
      </Section>
    </>
  );
}

function EventPage({ slug, base, apps, items, origin, now }: Ctx, itemSlug: string) {
  const e = apps.events!;
  const i = items.find((x) => x.slug === itemSlug);
  if (!i) notFound();
  const w = when(i, e.timezone);
  const left = placesLeft(i);
  const ended = (Date.parse(t(i, "ends")) || Date.parse(t(i, "starts")) + 2 * 3600_000) < now;
  const started = Date.parse(t(i, "starts")) < now;
  const rsvp = i.data.rsvp !== false;
  const location = [t(i, "venue"), t(i, "address")].filter(Boolean).join(", ");
  const ics = { title: t(i, "title"), starts: t(i, "starts"), ends: t(i, "ends"), location, description: t(i, "summary"), url: `${origin}${base}/events/${i.slug}` };
  const tzName = new Intl.DateTimeFormat("en-GB", { timeZone: e.timezone, timeZoneName: "short" }).formatToParts(Date.parse(t(i, "starts")) || now).find((p) => p.type === "timeZoneName")?.value ?? "";
  return (
    <Section className="pt-8 @3xl:pt-10">
      <Crumbs items={[{ label: e.navLabel, href: `${base}/events` }, { label: t(i, "title") }]} />
      <div className="grid gap-10 @3xl:grid-cols-[1.6fr_1fr] @3xl:gap-14">
        <div>
          {first(i) && <div className={`mb-8 overflow-hidden ${RADIUS}`}><Photo src={first(i)} alt={t(i, "title")} className="aspect-[16/9] w-full" /></div>}
          <h1 className={`${DISPLAY} text-[2.3rem] leading-[1.06] @3xl:text-[3rem]`}>{t(i, "title")}</h1>
          {t(i, "summary") && <p className="mt-4 text-[18px] leading-relaxed text-[var(--s-muted)]">{t(i, "summary")}</p>}
          <div className="mt-8 grid gap-3 @xl:grid-cols-2">
            <Fact label="When" value={<>{w.full}<br /><span className="font-medium text-[var(--s-muted)]">{w.time}{tzName && ` (${tzName})`}</span></>} />
            <Fact label="Where" value={location ? <>{t(i, "venue") || t(i, "address")}{t(i, "venue") && t(i, "address") && <><br /><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`} target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--s-accent)] hover:underline">{t(i, "address")}</a></>}</> : "Online"} />
            {t(i, "price") && <Fact label="Price" value={t(i, "price")} />}
            {left !== null && !ended && <Fact label="Places" value={left === 0 ? "Full" : `${left} left`} />}
          </div>
          {t(i, "description") && <div className="mt-10"><Prose text={t(i, "description")} /></div>}
          <div className="mt-8"><ShareButton title={t(i, "title")} /></div>
        </div>
        <aside className="@3xl:sticky @3xl:top-28 @3xl:self-start">
          <div className={`${RADIUS} border border-[var(--s-border)] p-5 shadow-[0_30px_60px_-45px_rgba(0,0,0,.45)]`}>
            {ended ? <><p className={`${DISPLAY} text-[1.3rem]`}>This event has ended</p><a href={`${base}/events`} className={`${BTN_PRIMARY} mt-5 w-full`}>See upcoming events</a></>
              : started ? <><p className={`${DISPLAY} text-[1.3rem]`}>Happening now</p><p className="mt-2 text-[15px] text-[var(--s-muted)]">RSVPs have closed.</p></>
              : !rsvp ? <><p className={`${DISPLAY} text-[1.3rem]`}>Save the date</p><p className="mt-2 mb-4 text-[15px] text-[var(--s-muted)]">No need to RSVP.</p><AddToCalendar ev={ics} /></>
              : left === 0 ? <><p className={`${DISPLAY} text-[1.3rem]`}>This event is full</p><p className="mt-2 text-[15px] text-[var(--s-muted)]">Sorry, all the places have gone.</p></>
              : <><p className={`${DISPLAY} mb-4 text-[1.3rem]`}>Join us</p><RsvpForm slug={slug} item={i.id} left={left} ev={ics} /></>}
          </div>
        </aside>
      </div>
    </Section>
  );
}

/* ================================================================ careers */

function JobsList({ base, apps, items, sp, now }: Ctx) {
  const j = apps.jobs!;
  const today = new Date(now).toISOString().slice(0, 10);
  const open = items.filter((i) => jobOpen(i, today));
  const team = one(sp.team);
  const teams = [...new Set(open.map((i) => t(i, "team")).filter(Boolean))].sort();
  const rows = open.filter((i) => !team || t(i, "team") === team);
  return (
    <>
      <AppHero eyebrow={j.navLabel} title="Join the team" intro={j.intro}>
        {open.length > 0 && <a href="#roles" className={BTN_PRIMARY}>See {open.length} open {open.length === 1 ? "role" : "roles"}</a>}
      </AppHero>
      {j.why.length > 0 && (
        <Section className="pb-0">
          <h2 className={`${DISPLAY} mb-6 text-[1.8rem]`}>Why work with us</h2>
          <div className="grid gap-4 @3xl:grid-cols-2 @5xl:grid-cols-3">
            {j.why.map((w) => <div key={w} className={`${RADIUS} bg-[var(--s-surface)] p-5 text-[15.5px] font-medium leading-relaxed`}>{w}</div>)}
          </div>
        </Section>
      )}
      <Section className="max-w-5xl">
        <div id="roles" className="scroll-mt-28" />
        <h2 className={`${DISPLAY} mb-6 text-[1.8rem]`}>Open roles</h2>
        {teams.length > 1 && <div className="mb-6"><Chips label="Teams" items={[{ label: "All teams", href: `${base}/careers#roles`, on: !team }, ...teams.map((x) => ({ label: x, href: `${base}/careers${qs({ team: x })}#roles`, on: team === x }))]} /></div>}
        {rows.length === 0 ? <Empty title="No open roles right now" text="We're not hiring at the moment, but things change. Check back soon." /> : (
          <ul className={`divide-y divide-[var(--s-border)] ${RADIUS} border border-[var(--s-border)]`}>
            {rows.map((i) => (
              <li key={i.id}>
                <a href={`${base}/careers/${i.slug}`} className="group flex flex-col gap-2 p-5 transition hover:bg-[var(--s-surface)] @3xl:flex-row @3xl:items-center @3xl:justify-between">
                  <div>
                    <p className="text-[17px] font-semibold group-hover:underline">{t(i, "title")}</p>
                    <p className="mt-0.5 text-[14.5px] text-[var(--s-muted)]">{[t(i, "team"), t(i, "location"), optionLabel(WORKPLACES, t(i, "workplace"))].filter(Boolean).join(" · ")}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">{t(i, "type") && <Pill>{optionLabel(JOB_TYPES, t(i, "type"))}</Pill>}{t(i, "salary") && <Pill>{t(i, "salary")}</Pill>}</div>
                </a>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}

function JobPage({ slug, base, apps, items, now }: Ctx, itemSlug: string) {
  const j = apps.jobs!;
  const i = items.find((x) => x.slug === itemSlug);
  if (!i) notFound();
  const open = jobOpen(i, new Date(now).toISOString().slice(0, 10));
  return (
    <Section className="pt-8 @3xl:pt-10">
      <Crumbs items={[{ label: j.navLabel, href: `${base}/careers` }, { label: t(i, "title") }]} />
      <div className="grid gap-10 @3xl:grid-cols-[1.6fr_1fr] @3xl:gap-14">
        <div>
          <h1 className={`${DISPLAY} text-[2.3rem] leading-[1.06] @3xl:text-[3rem]`}>{t(i, "title")}</h1>
          <div className="mt-5 flex flex-wrap gap-2">
            {[t(i, "team"), t(i, "location"), optionLabel(WORKPLACES, t(i, "workplace")), optionLabel(JOB_TYPES, t(i, "type")), t(i, "salary")].filter(Boolean).map((x) => <Pill key={x}>{x}</Pill>)}
          </div>
          {t(i, "closes") && <p className="mt-4 text-[14.5px] text-[var(--s-muted)]">{open ? "Applications close" : "Applications closed"} {fmtDay(t(i, "closes"))}</p>}
          {t(i, "summary") && <p className="mt-6 text-[18px] leading-relaxed">{t(i, "summary")}</p>}
          {t(i, "description") && <div className="mt-8"><Prose text={t(i, "description")} /></div>}
          {list(i, "requirements").length > 0 && <div className="mt-10"><h2 className={`${DISPLAY} mb-4 text-[1.5rem]`}>What you&apos;ll need</h2><Ticks items={list(i, "requirements")} /></div>}
          {list(i, "benefits").length > 0 && <div className="mt-10"><h2 className={`${DISPLAY} mb-4 text-[1.5rem]`}>What you&apos;ll get</h2><Ticks items={list(i, "benefits")} /></div>}
          <div className="mt-8"><ShareButton title={t(i, "title")} /></div>
        </div>
        <aside className="@3xl:sticky @3xl:top-28 @3xl:self-start">
          <div id="apply" className={`${RADIUS} border border-[var(--s-border)] p-5 shadow-[0_30px_60px_-45px_rgba(0,0,0,.45)]`}>
            {open ? <><p className={`${DISPLAY} mb-4 text-[1.3rem]`}>Apply for this role</p><EnquiryForm slug={slug} app="jobs" item={i.id} title={t(i, "title")} /></>
              : <><p className={`${DISPLAY} text-[1.3rem]`}>This role has closed</p><a href={`${base}/careers`} className={`${BTN_PRIMARY} mt-5 w-full`}>See open roles</a></>}
          </div>
        </aside>
      </div>
    </Section>
  );
}

/* ================================================================ routing */

export function AppView({ route, ctx }: { route: AppRoute; ctx: Ctx }) {
  switch (route.app) {
    case "store": return route.view === "item" ? ProductPage(ctx, route.slug) : ShopList(ctx);
    case "directory": return route.view === "item" ? ListingPage(ctx, route.slug) : route.view === "add" ? DirectoryAdd(ctx) : DirectoryList(ctx);
    case "properties": return route.view === "item" ? PropertyPage(ctx, route.slug) : PropertyList(ctx);
    case "saas":
      if (route.view === "pricing") return PricingPage(ctx);
      if (route.view === "waitlist") return WaitlistPage(ctx);
      if (route.view === "roadmap") return RoadmapPage(ctx);
      if (route.view === "update") return UpdatePage(ctx, route.slug);
      return ChangelogPage(ctx);
    case "events": return route.view === "item" ? EventPage(ctx, route.slug) : EventsList(ctx);
    case "jobs": return route.view === "item" ? JobPage(ctx, route.slug) : JobsList(ctx);
    case "blog": return route.view === "item" ? PostPage(ctx, route.slug) : BlogList(ctx);
  }
}

/** Title and description for an app page, for search results and link previews. */
export type AppMeta = {
  title: string; description: string; image?: string; found: boolean;
  /** For a blog post: shared as an article. */
  article?: { published: string; modified: string; author: string; tags: string[]; section: string };
};
export function appMeta(route: AppRoute, apps: PublicApps, items: Item[], brand: string): AppMeta {
  if (route.app === "blog") return blogMeta(route, apps, items, brand);
  const pick = (s: string) => items.find((i) => i.slug === s && (route.app !== "saas" || i.kind === "changelog"));
  if ("slug" in route) {
    const i = pick(route.slug);
    if (!i) return { title: "Not found", description: "", found: false };
    const desc = t(i, "summary") || t(i, "description").slice(0, 160) || t(i, "body").slice(0, 160);
    let title = t(i, "title");
    if (route.app === "properties") title = `${title}, ${t(i, "location")} · ${propertyPrice(i, apps.properties!.currency).main}`;
    if (route.app === "jobs") title = `${title} · Careers`;
    return { title: `${title} | ${brand}`, description: desc, image: first(i) || undefined, found: true };
  }
  const label: Record<string, string> = {
    "store:list": apps.store?.navLabel ?? "Shop", "directory:list": apps.directory?.title ?? "Directory", "directory:add": "Add your business",
    "properties:list": apps.properties?.navLabel ?? "Properties", "saas:pricing": "Pricing", "saas:waitlist": apps.saas?.waitlist.headline ?? "Early access",
    "saas:roadmap": "Roadmap", "saas:changelog": "Changelog", "events:list": apps.events?.navLabel ?? "Events", "jobs:list": apps.jobs?.navLabel ?? "Careers",
  };
  const intro: Record<string, string | undefined> = {
    "store:list": apps.store?.intro, "directory:list": apps.directory?.intro, "properties:list": apps.properties?.intro, "saas:pricing": apps.saas?.pricingIntro,
    "saas:waitlist": apps.saas?.waitlist.text, "events:list": apps.events?.intro, "jobs:list": apps.jobs?.intro,
  };
  const k = `${route.app}:${route.view}`;
  return { title: `${label[k] ?? brand} | ${brand}`, description: intro[k] || "", found: true };
}
