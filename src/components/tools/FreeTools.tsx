"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { ToolKind } from "@/lib/content/tools";
import { Check, Copy, Download } from "lucide-react";
import { SCHEMA_TYPE } from "@/lib/tools/launch";
import { useQueryParam } from "./business/ui";

const field = "h-11 w-full rounded-xl border border-black/[.12] bg-white px-3.5 text-[15px] outline-none transition focus:border-[#151420] focus:ring-4 focus:ring-black/[.06]";
const label = "text-[13.5px] font-semibold text-[#2b2938]";
const card = "rounded-[24px] border border-black/[.08] bg-[#faf9f6] p-5 sm:p-7";

function CopyButton({ text, what = "Copy" }: { text: string; what?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1800); } catch { setDone(false); } }}
      className="inline-flex h-10 items-center gap-2 rounded-full bg-[#151420] px-4 text-[14px] font-semibold text-white hover:bg-[#2b2938]">
      {done ? <Check className="size-4" /> : <Copy className="size-4" />}{done ? "Copied" : what}
    </button>
  );
}

/** Saves the result as a file, so it can be kept or shared. */
function DownloadButton({ name, text, type = "text/plain;charset=utf-8" }: { name: string; text: string; type?: string }) {
  return (
    <button type="button" onClick={() => {
      const url = URL.createObjectURL(new Blob([text], { type }));
      const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }} className="inline-flex h-10 items-center gap-2 rounded-full border border-black/[.12] bg-white px-4 text-[14px] font-semibold text-[#151420] hover:border-black/30">
      <Download className="size-4" />Download
    </button>
  );
}

function Meter({ n, good, max }: { n: number; good: number; max: number }) {
  const tone = n === 0 ? "bg-black/10" : n <= good ? "bg-[#16a34a]" : n <= max ? "bg-[#d97706]" : "bg-[#dc2626]";
  const msg = n === 0 ? "" : n <= good ? "Good length" : n <= max ? "May be cut off" : "Likely to be cut off";
  return (
    <div className="mt-1.5 flex items-center gap-3 text-[12.5px] text-[#77748a]">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[.06]"><div className={`h-full ${tone}`} style={{ width: `${Math.min(100, (n / max) * 100)}%` }} /></div>
      <span className="w-40 text-end">{`${n} characters${msg ? " · " + msg : ""}`}</span>
    </div>
  );
}

/* ------------------------------------------------------------ Google search preview */
function SerpPreview() {
  const [url, setUrl] = useState("https://brightclean.caspa.website/end-of-tenancy-cleaning");
  const [title, setTitle] = useState("End of Tenancy Cleaning in Manchester | Bright Clean");
  const [desc, setDesc] = useState("Deposit-back end of tenancy cleans across Manchester. Ovens, carpets and windows included. Fixed prices by property size. Get a free quote today.");
  const cut = (s: string, n: number) => (s.length > n ? s.slice(0, s.lastIndexOf(" ", n) > 0 ? s.lastIndexOf(" ", n) : n) + " …" : s);
  let host = "", path = "";
  try { const u = new URL(url); host = u.hostname; path = u.pathname.split("/").filter(Boolean).join(" › "); } catch { host = url; }
  return (
    <div className={card}>
      <div className="grid gap-4">
        <label className="grid gap-1.5"><span className={label}>Page address</span><input className={field} value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" /></label>
        <label className="grid gap-1.5"><span className={label}>Title</span><input className={field} value={title} onChange={(e) => setTitle(e.target.value)} /><Meter n={title.length} good={60} max={70} /></label>
        <label className="grid gap-1.5"><span className={label}>Description</span><textarea className={`${field} h-24 py-2.5`} value={desc} onChange={(e) => setDesc(e.target.value)} /><Meter n={desc.length} good={160} max={180} /></label>
      </div>
      <p className="mt-6 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[#77748a]">Preview</p>
      <div className="mt-2 rounded-2xl bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,.08)]" style={{ fontFamily: "Arial, sans-serif" }}>
        <div className="flex items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-full bg-[#f1f3f4] text-[12px] font-bold text-[#4d5156]">{(host[0] ?? "?").toUpperCase()}</span>
          <div className="min-w-0 leading-tight"><p className="truncate text-[14px] text-[#202124]">{host}</p><p className="truncate text-[12px] text-[#4d5156]">{`${host}${path ? " › " + path : ""}`}</p></div>
        </div>
        <p className="mt-2 text-[20px] leading-snug text-[#1a0dab]">{cut(title || "Your page title", 60)}</p>
        <p className="mt-1 text-[14px] leading-[1.58] text-[#4d5156]">{cut(desc || "Your page description appears here.", 158)}</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2"><CopyButton text={`${title}\n${desc}`} what="Copy title and description" /><DownloadButton name="search-result.txt" text={`Page: ${url}\nTitle (${title.length} characters): ${title}\nDescription (${desc.length} characters): ${desc}\n`} /></div>
      <p className="mt-3 text-[12.5px] text-[#77748a]">An approximation. Google chooses what to show and may rewrite titles and descriptions.</p>
    </div>
  );
}

/* ------------------------------------------------------------ contrast */
function hexToRgb(h: string): [number, number, number] | null {
  const m = h.trim().replace(/^#/, "");
  const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}
function luminance([r, g, b]: [number, number, number]) {
  const c = [r, g, b].map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contrastRatio(a: string, b: string): number | null {
  const x = hexToRgb(a), y = hexToRgb(b);
  if (!x || !y) return null;
  const [l1, l2] = [luminance(x), luminance(y)].sort((p, q) => q - p);
  return (l1 + 0.05) / (l2 + 0.05);
}

function Pick({ v, set, name }: { v: string; set: (s: string) => void; name: string }) {
  return (
    <label className="grid gap-1.5"><span className={label}>{name}</span>
      <span className="flex gap-2"><input type="color" value={hexToRgb(v) ? (v.length === 4 ? "#" + v.slice(1).split("").map((c) => c + c).join("") : v) : "#000000"} onChange={(e) => set(e.target.value)} className="h-11 w-14 cursor-pointer rounded-xl border border-black/[.12] bg-white p-1" aria-label={`${name} picker`} />
        <input className={field} value={v} onChange={(e) => set(e.target.value)} aria-label={`${name} hex code`} spellCheck={false} /></span>
    </label>
  );
}

function Contrast() {
  const [fg, setFg] = useState("#6b6b7b");
  const [bg, setBg] = useState("#ffffff");
  const ratio = contrastRatio(fg, bg);
  const rows: [string, number][] = [["Normal text, AA", 4.5], ["Large text, AA", 3], ["Normal text, AAA", 7], ["Large text, AAA", 4.5]];
  return (
    <div className={card}>
      <div className="grid gap-4 sm:grid-cols-2"><Pick v={fg} set={setFg} name="Text colour" /><Pick v={bg} set={setBg} name="Background colour" /></div>
      <div className="mt-6 rounded-2xl p-6" style={{ background: hexToRgb(bg) ? bg : "#fff", color: hexToRgb(fg) ? fg : "#000" }}>
        <p className="text-[26px] font-semibold leading-tight">Large text preview</p>
        <p className="mt-2 text-[16px] leading-relaxed">Normal text preview. Can you read this comfortably on your phone, outside, in bright light?</p>
      </div>
      <p className="mt-6 text-[15px]">Contrast ratio: <strong className="text-[22px]">{ratio ? `${ratio.toFixed(2)}:1` : "Enter two hex colours, like #333333"}</strong></p>
      {ratio && (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {rows.map(([name, need]) => {
            const ok = ratio >= need;
            return <li key={name} className={`flex items-center justify-between rounded-xl px-4 py-2.5 text-[14px] ${ok ? "bg-[#ecfdf5] text-[#047857]" : "bg-[#fef2f2] text-[#b91c1c]"}`}><span>{`${name} (${need}:1)`}</span><strong>{ok ? "Pass" : "Fail"}</strong></li>;
          })}
        </ul>
      )}
      {ratio && <div className="mt-4"><DownloadButton name="contrast-check.txt" text={`Text colour: ${fg}\nBackground colour: ${bg}\nContrast ratio: ${ratio.toFixed(2)}:1\n${rows.map(([n, need]) => `${n} (${need}:1): ${ratio >= need ? "Pass" : "Fail"}`).join("\n")}\n`} /></div>}
    </div>
  );
}

/* ------------------------------------------------------------ schema */
const TYPES = ["LocalBusiness", "Plumber", "Electrician", "HairSalon", "BeautySalon", "Restaurant", "CafeOrCoffeeShop", "Bakery", "Florist", "AutoRepair", "Dentist", "HealthClub", "AccountingService", "RealEstateAgent", "HomeAndConstructionBusiness", "Store", "ProfessionalService"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function Schema() {
  const [d, setD] = useState({ type: "LocalBusiness", name: "", url: "", phone: "", email: "", street: "", town: "", postcode: "", country: "GB", image: "", price: "", opens: "09:00", closes: "17:00", days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as string[] });
  const set = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setD({ ...d, [k]: e.target.value });
  // Opened from the Launch Centre for a type of business: pick the closest schema type.
  useQueryParam("for", (id) => { const t = SCHEMA_TYPE[id]; if (t) setD((x) => ({ ...x, type: t })); });
  const json = useMemo(() => {
    const o: Record<string, unknown> = { "@context": "https://schema.org", "@type": d.type, name: d.name || "Your business name" };
    if (d.url) o.url = d.url;
    if (d.image) o.image = d.image;
    if (d.phone) o.telephone = d.phone;
    if (d.email) o.email = d.email;
    if (d.price) o.priceRange = d.price;
    if (d.street || d.town || d.postcode) o.address = { "@type": "PostalAddress", ...(d.street && { streetAddress: d.street }), ...(d.town && { addressLocality: d.town }), ...(d.postcode && { postalCode: d.postcode }), addressCountry: d.country };
    if (d.days.length) o.openingHoursSpecification = [{ "@type": "OpeningHoursSpecification", dayOfWeek: d.days, opens: d.opens, closes: d.closes }];
    return JSON.stringify(o, null, 2);
  }, [d]);
  const code = `<script type="application/ld+json">\n${json}\n</script>`;
  const inp = (k: keyof typeof d, name: string, ph = "", type = "text") => <label className="grid gap-1.5"><span className={label}>{name}</span><input type={type} className={field} value={String(d[k])} onChange={set(k)} placeholder={ph} /></label>;
  return (
    <div className={card}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5"><span className={label}>Type of business</span><select className={field} value={d.type} onChange={set("type")}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        {inp("name", "Business name", "Bright Clean")}
        {inp("url", "Website address", "https://brightclean.caspa.website", "url")}
        {inp("phone", "Phone", "+44 161 000 0000", "tel")}
        {inp("email", "Email", "hello@example.com", "email")}
        {inp("image", "Logo or photo address", "https://…", "url")}
        {inp("street", "Street address", "1 High Street")}
        {inp("town", "Town or city", "Manchester")}
        {inp("postcode", "Postcode", "M1 1AA")}
        {inp("price", "Price range (optional)", "££")}
        {inp("opens", "Opens", "", "time")}
        {inp("closes", "Closes", "", "time")}
      </div>
      <fieldset className="mt-4"><legend className={label}>Open on</legend>
        <div className="mt-2 flex flex-wrap gap-2">{DAYS.map((day) => { const on = d.days.includes(day); return <button key={day} type="button" aria-pressed={on} onClick={() => setD({ ...d, days: on ? d.days.filter((x) => x !== day) : DAYS.filter((x) => x === day || d.days.includes(x)) })} className={`h-9 rounded-full px-3.5 text-[13.5px] font-medium ring-1 ${on ? "bg-[#151420] text-white ring-[#151420]" : "bg-white text-[#4a4658] ring-black/[.12]"}`}>{day.slice(0, 3)}</button>; })}</div>
      </fieldset>
      <div className="mt-6 flex items-center justify-between gap-3"><p className="text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[#77748a]">Your code</p><div className="flex flex-wrap gap-2"><CopyButton text={code} what="Copy code" /><DownloadButton name="local-business-schema.html" text={code} type="text/html;charset=utf-8" /></div></div>
      <pre className="mt-3 max-h-80 overflow-auto rounded-2xl bg-[#151420] p-5 text-[13px] leading-relaxed text-[#e4e2f0]"><code>{code}</code></pre>
    </div>
  );
}

/* ------------------------------------------------------------ plain English */
const SIMPLER: Record<string, string> = {
  utilise: "use", utilize: "use", facilitate: "help", commence: "start", purchase: "buy", assist: "help", approximately: "about", sufficient: "enough", additional: "more", require: "need", requirements: "needs", endeavour: "try", prior: "before", subsequently: "later", obtain: "get", provide: "give", numerous: "many", regarding: "about", demonstrate: "show", terminate: "end", "in order to": "to", "at this point in time": "now", "solutions": "(say what you actually do)", leverage: "use", optimise: "improve", optimize: "improve", "state-of-the-art": "modern", "world-class": "(be specific)", "cutting-edge": "new", "bespoke": "made to order", "whilst": "while", "in the event that": "if", "with regard to": "about", "a number of": "some",
};

function Plain() {
  const [text, setText] = useState("We utilise state-of-the-art equipment in order to facilitate the provision of bespoke cleaning solutions for numerous residential and commercial customers across the Greater Manchester area, whilst ensuring that all of our team members have been subjected to comprehensive background checks prior to commencing employment with our organisation.");
  const r = useMemo(() => {
    const sentences = text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    const words = text.split(/\s+/).filter(Boolean);
    const long = sentences.filter((s) => s.split(/\s+/).length > 25);
    const found = Object.entries(SIMPLER).filter(([w]) => new RegExp(`\\b${w.replace(/[-\s]/g, (c) => (c === " " ? "\\s+" : "-"))}\\b`, "i").test(text));
    const passive = (text.match(/\b(is|are|was|were|been|being|be)\s+\w+ed\b/gi) ?? []).length;
    const avg = sentences.length ? Math.round(words.length / sentences.length) : 0;
    return { sentences, words: words.length, long, found, passive, avg, minutes: Math.max(1, Math.round(words.length / 220)) };
  }, [text]);
  const stat = (n: string | number, l: string) => <div className="rounded-2xl bg-white p-4 text-center"><p className="text-[24px] font-semibold">{n}</p><p className="text-[12.5px] text-[#77748a]">{l}</p></div>;
  return (
    <div className={card}>
      <label className="grid gap-1.5"><span className={label}>Your text</span><textarea className={`${field} h-48 py-3 leading-relaxed`} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{stat(r.words, "words")}{stat(r.avg, "words per sentence")}{stat(r.long.length, "long sentences")}{stat(`${r.minutes} min`, "reading time")}</div>
      <div className="mt-6 grid gap-5">
        {r.long.length > 0 && <div><p className="text-[15px] font-semibold">Sentences over 25 words: try splitting them</p><ul className="mt-2 space-y-2">{r.long.map((s) => <li key={s} className="rounded-xl bg-[#fff7ed] px-4 py-3 text-[14.5px] leading-relaxed text-[#7c2d12]">{s}</li>)}</ul></div>}
        {r.found.length > 0 && <div><p className="text-[15px] font-semibold">Words with simpler alternatives</p><ul className="mt-2 flex flex-wrap gap-2">{r.found.map(([w, s]) => <li key={w} className="rounded-full bg-white px-3.5 py-1.5 text-[14px] ring-1 ring-black/[.08]"><span className="text-[#b91c1c] line-through decoration-1">{w}</span> → <strong>{s}</strong></li>)}</ul></div>}
        {r.passive > 0 && <p className="text-[14.5px] text-[#4a4658]">{`Possible passive phrases: ${r.passive}. Active sentences (\"we clean\", not \"cleaning is carried out\") are usually clearer.`}</p>}
        {!r.long.length && !r.found.length && r.words > 0 && <p className="rounded-xl bg-[#ecfdf5] px-4 py-3 text-[14.5px] text-[#047857]">Looking clear. Read it aloud once more to be sure.</p>}
      </div>
      <div className="mt-5"><DownloadButton name="plain-english-report.txt" text={[`Words: ${r.words}`, `Words per sentence: ${r.avg}`, `Reading time: ${r.minutes} min`, "", r.long.length ? "Sentences over 25 words:" : "No sentences over 25 words.", ...r.long.map((x) => `- ${x}`), "", r.found.length ? "Simpler words to try:" : "", ...r.found.map(([w, x]) => `- ${w} → ${x}`), "", "Your text:", text].join("\n")} /></div>
      <p className="mt-5 text-[12.5px] text-[#77748a]">Your text is checked in your browser. Nothing is sent or saved.</p>
    </div>
  );
}

/* ------------------------------------------------------------ UTM */
function Utm() {
  const [d, setD] = useState({ url: "https://brightclean.caspa.website", source: "newsletter", medium: "email", campaign: "spring-offer", content: "" });
  const set = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement>) => setD({ ...d, [k]: e.target.value });
  const out = useMemo(() => {
    try {
      const u = new URL(d.url);
      const tag = (k: string, v: string) => { const t = v.trim().toLowerCase().replace(/\s+/g, "-"); if (t) u.searchParams.set(k, t); else u.searchParams.delete(k); };
      tag("utm_source", d.source); tag("utm_medium", d.medium); tag("utm_campaign", d.campaign); tag("utm_content", d.content);
      return u.toString();
    } catch { return ""; }
  }, [d]);
  const inp = (k: keyof typeof d, name: string, ph: string) => <label className="grid gap-1.5"><span className={label}>{name}</span><input className={field} value={d[k]} onChange={set(k)} placeholder={ph} /></label>;
  return (
    <div className={card}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">{inp("url", "Page address", "https://…")}</div>
        {inp("source", "Source (where)", "newsletter, instagram, flyer")}
        {inp("medium", "Medium (type)", "email, social, print, qr")}
        {inp("campaign", "Campaign (why)", "spring-offer")}
        {inp("content", "Content (optional)", "header-button")}
      </div>
      <p className="mt-6 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[#77748a]">Your link</p>
      {out ? <><p className="mt-2 break-all rounded-2xl bg-white p-4 font-mono text-[13.5px] text-[#2b2938]">{out}</p><div className="mt-3 flex flex-wrap gap-2"><CopyButton text={out} what="Copy link" /><DownloadButton name="campaign-link.txt" text={`${out}\n\nSource: ${d.source}\nMedium: ${d.medium}\nCampaign: ${d.campaign}${d.content ? `\nContent: ${d.content}` : ""}\n`} /></div></> : <p className="mt-2 text-[14px] text-[#b91c1c]">Enter a full page address starting with https://</p>}
    </div>
  );
}

const NameGenerator = dynamic(() => import("./business/NameGenerator").then((m) => m.NameGenerator));
const LogoMaker = dynamic(() => import("./business/LogoMaker").then((m) => m.LogoMaker));
const IdeasGenerator = dynamic(() => import("./business/IdeasGenerator").then((m) => m.IdeasGenerator));
const DomainChecker = dynamic(() => import("./business/DomainChecker").then((m) => m.DomainChecker));
const PlanGenerator = dynamic(() => import("./business/PlanGenerator").then((m) => m.PlanGenerator));
const SloganGenerator = dynamic(() => import("./business/SloganGenerator").then((m) => m.SloganGenerator));
const CardMaker = dynamic(() => import("./business/CardMaker").then((m) => m.CardMaker));
const DescriptionGenerator = dynamic(() => import("./business/DescriptionGenerator").then((m) => m.DescriptionGenerator));

export function FreeTool({ tool }: { tool: ToolKind }) {
  if (tool === "names") return <NameGenerator variant="business" />;
  if (tool === "website-names") return <NameGenerator variant="website" />;
  if (tool === "ai-names") return <NameGenerator variant="ai" />;
  if (tool === "logo") return <LogoMaker />;
  if (tool === "ideas") return <IdeasGenerator />;
  if (tool === "domain") return <DomainChecker />;
  if (tool === "plan") return <PlanGenerator />;
  if (tool === "slogan") return <SloganGenerator />;
  if (tool === "card") return <CardMaker />;
  if (tool === "describe") return <DescriptionGenerator />;
  if (tool === "serp") return <SerpPreview />;
  if (tool === "contrast") return <Contrast />;
  if (tool === "schema") return <Schema />;
  if (tool === "plain") return <Plain />;
  return <Utm />;
}
