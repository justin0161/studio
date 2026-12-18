"use client";

// Ace's ads: a Facebook feed preview and a Google search preview, with every line editable and
// counted against each platform's limit, the budget split and links to both ad managers.
// Nothing is published from here: Ace doesn't connect to ad accounts yet.
import { useMemo, useState } from "react";
import { ExternalLink, Globe, Lightbulb, MoreHorizontal, Search, Shuffle, Target, ThumbsUp, Users, MessageCircle, Share2, X } from "lucide-react";
import { Copy, OutCard } from "@/components/employees/Results";
import { LIMITS, META_CTAS, adsText, monthly } from "@/lib/employees/ads";
import type { AdsResult, Employee, MetaAd } from "@/lib/employees/roster";
import { cn } from "@/lib/utils";

const FB_BLUE = "#1877f2";

/** "38 / 40", red when it's over. */
function Count({ n, max }: { n: number; max: number }) {
  return <span className={cn("shrink-0 text-[11.5px] tabular-nums", n > max ? "font-semibold text-red-600" : "text-ink-3")}>{n} / {max}</span>;
}

function Line({ label, value, max, onChange, area, mono }: { label: string; value: string; max: number; onChange: (v: string) => void; area?: boolean; mono?: boolean }) {
  const cls = cn("w-full rounded-lg border bg-panel px-3 py-2 text-[14px] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10", value.length > max ? "border-red-300" : "border-line", mono && "font-mono text-[13px]");
  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between gap-2 text-[12.5px] font-semibold text-ink-2">{label}<Count n={value.length} max={max} /></span>
      {area ? <textarea value={value} onChange={(x) => onChange(x.target.value)} rows={3} className={cls} /> : <input value={value} onChange={(x) => onChange(x.target.value)} className={cls} aria-label={label} />}
    </label>
  );
}

export function AdsOut({ e, data }: { e: Employee; data: AdsResult }) {
  const [meta, setMeta] = useState<MetaAd[]>(data.meta?.ads ?? []);
  const [pick, setPick] = useState(0);
  const [heads, setHeads] = useState(data.google?.headlines ?? []);
  const [descs, setDescs] = useState(data.google?.descriptions ?? []);
  const [combo, setCombo] = useState(0);
  const channels = [data.meta && "meta", data.google && "google"].filter(Boolean) as ("meta" | "google")[];
  const [tab, setTab] = useState(channels[0] ?? "meta");

  const edited: AdsResult = useMemo(() => ({
    ...data,
    meta: data.meta ? { ...data.meta, ads: meta } : null,
    google: data.google ? { ...data.google, headlines: heads.filter(Boolean), descriptions: descs.filter(Boolean) } : null,
  }), [data, meta, heads, descs]);
  const b = data.budget;
  const money = (n: number) => `${b.currency}${n % 1 ? n.toFixed(2) : n}`;

  return (
    <div className="space-y-3">
      {channels.length > 1 && (
        <div className="inline-flex gap-1 rounded-full bg-soft p-1" role="tablist" aria-label="Which ads">
          {channels.map((c) => (
            <button key={c} role="tab" aria-selected={tab === c} onClick={() => setTab(c)}
              className={cn("inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13.5px] transition", tab === c ? "bg-panel font-semibold shadow-sm" : "text-ink-2 hover:text-ink")}
              style={tab === c ? { color: e.colors.face } : undefined}>
              {c === "meta" ? <><FbMark />Facebook and Instagram</> : <><GoogleMark />Google search</>}
            </button>
          ))}
        </div>
      )}

      {tab === "meta" && data.meta && meta[pick] && (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
          <OutCard className="space-y-3">
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Ad version">
              {meta.map((a, i) => (
                <button key={i} role="radio" aria-checked={pick === i} onClick={() => setPick(i)}
                  className={cn("rounded-full px-3 py-1 text-[13px] ring-1 transition", pick === i ? "font-semibold ring-transparent" : "text-ink-2 ring-line hover:bg-soft")}
                  style={pick === i ? { background: e.colors.soft, color: e.colors.face } : undefined}>
                  {a.angle ? (i === 0 ? `Ad 1: ${a.angle}` : i === 1 ? `Ad 2: ${a.angle}` : `Ad 3: ${a.angle}`) : i === 0 ? "Ad 1" : i === 1 ? "Ad 2" : "Ad 3"}
                </button>
              ))}
            </div>
            {(() => {
              const a = meta[pick];
              const set = (k: keyof MetaAd, v: string) => setMeta((xs) => xs.map((x, i) => (i === pick ? { ...x, [k]: v } : x)));
              return (
                <>
                  <Line label="Primary text" value={a.primary} max={LIMITS.metaPrimary} onChange={(v) => set("primary", v)} area />
                  <Line label="Headline" value={a.headline} max={LIMITS.metaHeadline} onChange={(v) => set("headline", v)} />
                  <Line label="Description" value={a.description} max={LIMITS.metaDescription} onChange={(v) => set("description", v)} />
                  <label className="block">
                    <span className="mb-1 block text-[12.5px] font-semibold text-ink-2">Button</span>
                    <select value={a.cta} onChange={(x) => set("cta", x.target.value)} className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[14px]">
                      {META_CTAS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <p className="text-[12px] text-ink-3">{`Going over is allowed on Facebook, but anything past ${LIMITS.metaPrimary} characters hides behind "See more".`}</p>
                  <Copy text={`${a.primary}\n\nHeadline: ${a.headline}\nDescription: ${a.description}\nButton: ${a.cta}`} label="Copy this ad" e={e} />
                </>
              );
            })()}
          </OutCard>
          <div className="space-y-3">
            <FacebookPreview ad={meta[pick]} brand={data.brand} image={data.meta.image} e={e} />
            <OutCard className="!p-4">
              <p className="flex items-center gap-1.5 text-[13.5px] font-semibold" style={{ color: e.colors.face }}><Users className="size-4" />Who sees it</p>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13.5px]">
                <dt className="text-ink-3">Where</dt><dd>{data.meta.audience.radius || data.meta.audience.area}</dd>
                <dt className="text-ink-3">Ages</dt><dd>{data.meta.audience.ages}</dd>
              </dl>
              {data.meta.audience.interests.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">{data.meta.audience.interests.map((x) => <span key={x} className="rounded-full bg-soft px-2.5 py-0.5 text-[12.5px]">{x}</span>)}</div>
              )}
            </OutCard>
          </div>
        </div>
      )}

      {tab === "google" && data.google && (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
          <OutCard className="space-y-4">
            <div>
              <p className="flex items-center justify-between text-[13.5px] font-semibold">Headlines<span className="text-[12px] font-normal text-ink-3">{`${heads.length} of up to ${LIMITS.googleHeadlines.max}, up to ${LIMITS.googleHeadline} characters each`}</span></p>
              <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {heads.map((h, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <input value={h} onChange={(x) => setHeads((xs) => xs.map((y, j) => (j === i ? x.target.value : y)))} aria-label={`Headline ${i + 1}`}
                      className={cn("min-w-0 flex-1 rounded-lg border bg-panel px-2.5 py-1.5 text-[13.5px] outline-none focus:border-accent", h.length > LIMITS.googleHeadline ? "border-red-300" : "border-line")} />
                    <Count n={h.length} max={LIMITS.googleHeadline} />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="flex items-center justify-between text-[13.5px] font-semibold">Descriptions<span className="text-[12px] font-normal text-ink-3">{`Up to ${LIMITS.googleDescription} characters each`}</span></p>
              <div className="mt-2 space-y-1.5">
                {descs.map((d, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <textarea value={d} onChange={(x) => setDescs((xs) => xs.map((y, j) => (j === i ? x.target.value : y)))} rows={2} aria-label={`Description ${i + 1}`}
                      className={cn("min-w-0 flex-1 rounded-lg border bg-panel px-2.5 py-1.5 text-[13.5px] outline-none focus:border-accent", d.length > LIMITS.googleDescription ? "border-red-300" : "border-line")} />
                    <span className="pt-2"><Count n={d.length} max={LIMITS.googleDescription} /></span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Copy text={heads.filter(Boolean).join("\n")} label="Copy headlines" e={e} />
              <Copy text={descs.filter(Boolean).join("\n")} label="Copy descriptions" e={e} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="flex items-center gap-1.5 text-[13.5px] font-semibold" style={{ color: e.colors.face }}><Target className="size-4" />Keywords to bid on</p>
                <ul className="mt-1.5 space-y-0.5">{data.google.keywords.map((k) => <li key={k} className="font-mono text-[12.5px] text-ink-2" translate="no">{k}</li>)}</ul>
                <p className="mt-1 text-[11.5px] text-ink-3">&quot;Quotes&quot; is phrase match, [brackets] is exact match.</p>
                <div className="mt-2"><Copy text={data.google.keywords.join("\n")} label="Copy keywords" e={e} /></div>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-2"><X className="size-4" />Negative keywords</p>
                <div className="mt-1.5 flex flex-wrap gap-1">{data.google.negatives.map((k) => <span key={k} className="rounded-md bg-soft px-2 py-0.5 font-mono text-[12px] text-ink-2" translate="no">{k}</span>)}</div>
                <p className="mt-1 text-[11.5px] text-ink-3">Stops your ad showing for searches that won&apos;t bring customers.</p>
                <div className="mt-2"><Copy text={data.google.negatives.join("\n")} label="Copy negatives" e={e} /></div>
              </div>
            </div>
          </OutCard>
          <div className="space-y-2">
            <GooglePreview heads={heads.filter((h) => h && h.length <= LIMITS.googleHeadline)} descs={descs.filter((d) => d && d.length <= LIMITS.googleDescription)} paths={data.google.paths} brand={data.brand} combo={combo} query={(data.google.keywords[0] ?? "").replace(/["\[\]]/g, "")} />
            <button type="button" onClick={() => setCombo((n) => n + 1)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold text-ink-2 ring-1 ring-line transition hover:bg-soft">
              <Shuffle className="size-3.5" />Show another mix
            </button>
            <p className="text-[12px] leading-snug text-ink-3">Google mixes your headlines and descriptions to find what works best, so every line has to make sense on its own.</p>
          </div>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        <OutCard>
          <p className="text-[13.5px] font-semibold" style={{ color: e.colors.face }}>Your budget</p>
          <p className="mt-1 text-[26px] font-semibold tracking-tight">{`${money(b.daily)} a day`}</p>
          <p className="text-[13px] text-ink-3">{`About ${money(monthly(b.daily))} a month. You can pause or change it any time in your ad accounts.`}</p>
          {b.meta > 0 && b.google > 0 && (
            <>
              <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-soft" aria-hidden>
                <div style={{ width: `${(b.meta / b.daily) * 100}%`, background: FB_BLUE }} />
                <div className="ms-0.5" style={{ width: `${(b.google / b.daily) * 100}%`, background: "#34a853" }} />
              </div>
              <div className="mt-2 flex flex-wrap justify-between gap-2 text-[13px]">
                <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: FB_BLUE }} />{`Facebook and Instagram: ${money(b.meta)} a day`}</span>
                <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#34a853]" />{`Google: ${money(b.google)} a day`}</span>
              </div>
            </>
          )}
        </OutCard>
        {data.tips.length > 0 && (
          <OutCard>
            <p className="flex items-center gap-1.5 text-[13.5px] font-semibold" style={{ color: e.colors.face }}><Lightbulb className="size-4" />Ace&apos;s tips</p>
            <ul className="mt-2 space-y-1.5">{data.tips.map((t) => <li key={t} className="flex gap-2 text-[13.5px] leading-snug text-ink-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full" style={{ background: e.colors.rim }} />{t}</li>)}</ul>
          </OutCard>
        )}
      </div>

      <OutCard className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <p className="flex-1 text-[13px] leading-snug text-ink-3">Ace doesn&apos;t connect to your ad accounts yet. Copy the ads in, and you stay in charge of what you spend.</p>
        <div className="flex flex-wrap gap-2">
          <Copy text={adsText(edited)} label="Copy everything" e={e} />
          {data.meta && <a href="https://adsmanager.facebook.com/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-panel px-3.5 py-1.5 text-[13px] font-semibold ring-1 ring-line transition hover:bg-soft">Meta Ads Manager<ExternalLink className="size-3.5" /></a>}
          {data.google && <a href="https://ads.google.com/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-panel px-3.5 py-1.5 text-[13px] font-semibold ring-1 ring-line transition hover:bg-soft">Google Ads<ExternalLink className="size-3.5" /></a>}
        </div>
      </OutCard>
    </div>
  );
}

/* ------------------------------------------------------------ previews (always light, like the real thing) */

function FacebookPreview({ ad, brand, image, e }: { ad: MetaAd; brand: AdsResult["brand"]; image: string; e: Employee }) {
  const [more, setMore] = useState(false);
  const long = ad.primary.length > LIMITS.metaPrimary;
  const text = long && !more ? ad.primary.slice(0, LIMITS.metaPrimary).replace(/\s+\S*$/, "") : ad.primary;
  return (
    <figure className="theme-light overflow-hidden rounded-2xl bg-white text-[#050505] shadow-card ring-1 ring-black/10" aria-label="Facebook ad preview">
      <div className="flex items-center gap-2 px-3 pt-3">
        <span className="flex size-9 items-center justify-center rounded-full text-[15px] font-bold text-white" style={{ background: `linear-gradient(135deg, ${e.colors.from}, ${e.colors.to})` }}>{brand.name.charAt(0).toUpperCase()}</span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[14px] font-semibold">{brand.name}</p>
          <p className="flex items-center gap-1 text-[12px] text-[#65676b]">Sponsored<span aria-hidden>·</span><Globe className="size-3" /></p>
        </div>
        <MoreHorizontal className="size-5 text-[#65676b]" />
      </div>
      <p className="whitespace-pre-line px-3 py-2 text-[14px] leading-snug">
        {text}{long && !more && <>… <button type="button" onClick={() => setMore(true)} className="font-semibold text-[#65676b] hover:underline">See more</button></>}
      </p>
      <div className="relative flex aspect-[1.91/1] items-end bg-[linear-gradient(135deg,#e7f9fc,#c9eef6_50%,#a5e3f0)] p-4">
        <p className="max-w-[85%] rounded-lg bg-white/80 px-2.5 py-1.5 text-[12px] leading-snug text-[#312e81] backdrop-blur">{image || "Your photo goes here."}</p>
      </div>
      <div className="flex items-center gap-3 bg-[#f0f2f5] px-3 py-2.5">
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[11.5px] uppercase text-[#65676b]">{brand.domain || "Your website"}</p>
          <p className="truncate text-[15px] font-semibold">{ad.headline}</p>
          {ad.description && <p className="truncate text-[13px] text-[#65676b]">{ad.description}</p>}
        </div>
        <span className="shrink-0 rounded-md bg-[#e4e6eb] px-3 py-1.5 text-[14px] font-semibold">{ad.cta}</span>
      </div>
      <div className="flex justify-around border-t border-black/10 py-1.5 text-[13px] font-semibold text-[#65676b]" aria-hidden>
        <span className="inline-flex items-center gap-1.5"><ThumbsUp className="size-4" />Like</span>
        <span className="inline-flex items-center gap-1.5"><MessageCircle className="size-4" />Comment</span>
        <span className="inline-flex items-center gap-1.5"><Share2 className="size-4" />Share</span>
      </div>
    </figure>
  );
}

function GooglePreview({ heads, descs, paths, brand, combo, query }: { heads: string[]; descs: string[]; paths: string[]; brand: AdsResult["brand"]; combo: number; query: string }) {
  // Google shows up to 3 headlines and 2 descriptions at a time, in different mixes.
  const pickH = heads.length ? [0, 1, 2].map((k) => heads[(combo * 2 + k) % heads.length]).filter((h, i, xs) => xs.indexOf(h) === i) : [];
  const pickD = descs.length ? [0, 1].map((k) => descs[(combo + k) % descs.length]).filter((d, i, xs) => xs.indexOf(d) === i) : [];
  const site = brand.domain || "yourwebsite";
  return (
    <figure className="theme-light rounded-2xl bg-white p-4 text-[#202124] shadow-card ring-1 ring-black/10" aria-label="Google ad preview">
      <div className="mb-3 flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] text-[#5f6368] ring-1 ring-black/10" aria-hidden><Search className="size-3.5" /><span translate="no">{query || pickH[0]?.toLowerCase()}</span></div>
      <p className="text-[12px] font-semibold">Sponsored</p>
      <div className="mt-1 flex items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-full bg-[#f1f3f4] text-[12px] font-bold text-[#5f6368]">{brand.name.charAt(0).toUpperCase()}</span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[14px]">{brand.name}</p>
          <p className="truncate text-[12px] text-[#4d5156]">{brand.domain ? <span translate="no">{`https://${site}`}</span> : "Your website"}{paths.length > 0 && <span translate="no">{` › ${paths.join(" › ")}`}</span>}</p>
        </div>
      </div>
      <p className="mt-1.5 text-[19px] leading-snug text-[#1a0dab]">{pickH.join(" | ")}</p>
      <p className="mt-1 text-[14px] leading-snug text-[#4d5156]">{pickD.join(" ")}</p>
    </figure>
  );
}

function FbMark() {
  return <svg viewBox="0 0 24 24" className="size-4" aria-hidden><circle cx="12" cy="12" r="12" fill={FB_BLUE} /><path fill="#fff" d="M13.5 19.5v-6h2l.3-2.4h-2.3V9.6c0-.7.2-1.2 1.2-1.2h1.2V6.3a16 16 0 0 0-1.8-.1c-1.8 0-3 1.1-3 3.1v1.8H9.1v2.4h2v6h2.4Z" /></svg>;
}
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#4285f4" d="M22.5 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8Z" />
      <path fill="#34a853" d="M12 23c3 0 5.5-1 7.2-2.7l-3.5-2.7c-1 .6-2.2 1-3.7 1-2.8 0-5.2-1.9-6.1-4.5H2.3v2.8A11 11 0 0 0 12 23Z" />
      <path fill="#fbbc05" d="M5.9 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.3a11 11 0 0 0 0 9.8l3.6-2.8Z" />
      <path fill="#ea4335" d="M12 5.4c1.6 0 3 .5 4.1 1.6l3.1-3.1A11 11 0 0 0 2.3 7.1l3.6 2.8C6.8 7.3 9.2 5.4 12 5.4Z" />
    </svg>
  );
}
