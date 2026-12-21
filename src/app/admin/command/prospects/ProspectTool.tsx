"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeft, CheckCircle2, CircleAlert, Download, FileText, Globe, Loader2, RotateCcw, Search, Trash2 } from "lucide-react";
import { AREA_LABEL, quickWins, scoreWord, type ProspectArea, type ProspectReport } from "@/lib/admin/prospect";
import { scanProspect } from "./actions";

type Props = { signupUrl: string; teamPlan: string; team: Record<string, { name: string; title: string; color: string }> };
type Saved = { report: ProspectReport; savedAt: string };

const KEY = "ghozio_prospects";
const NAME_KEY = "ghozio_prospects_sender";
const STEPS = ["Opening the website…", "Reading the home page…", "Reading the key pages…", "Checking what Google sees…", "Checking how customers get in touch…", "Checking social media links…", "Writing up the report…"];

/* Recent reports are kept in this browser only, so they can be downloaded again. */
const listeners = new Set<() => void>();
let cache: { raw: string | null; list: Saved[] } = { raw: null, list: [] };
function readSaved(): Saved[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* storage blocked */ }
  if (raw !== cache.raw) {
    let list: Saved[] = [];
    try { list = raw ? (JSON.parse(raw) as Saved[]).filter((s) => s?.report?.v === 1) : []; } catch { list = []; }
    cache = { raw, list };
  }
  return cache.list;
}
function writeSaved(list: Saved[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 12))); } catch { /* storage blocked: still works this visit */ }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
const EMPTY: Saved[] = [];

/** A webp or png from /public as PNG bytes, which the PDF can hold. */
async function pngBytes(src: string): Promise<Uint8Array | null> {
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = Math.min(360, img.naturalWidth); c.height = Math.round(c.width * (img.naturalHeight / img.naturalWidth));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
    return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
  } catch { return null; }
}

export function ProspectTool({ signupUrl, teamPlan, team }: Props) {
  const saved = useSyncExternalStore(subscribe, readSaved, () => EMPTY);
  const [url, setUrl] = useState("");
  const [facebook, setFacebook] = useState("");
  const [sender, setSender] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [report, setReport] = useState<ProspectReport | null>(null);
  const [making, setMaking] = useState(false);

  useEffect(() => {
    try { const s = localStorage.getItem(NAME_KEY); if (s) queueMicrotask(() => setSender(s)); } catch { /* storage blocked */ }
  }, []);
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((n) => Math.min(n + 1, STEPS.length - 1)), 1400);
    return () => clearInterval(t);
  }, [busy]);

  async function scan(ev: React.FormEvent) {
    ev.preventDefault();
    if (busy) return;
    setBusy(true); setStep(0); setError(""); setReport(null);
    try {
      const r = await scanProspect({ url, facebook });
      if (!r.ok) { setError(r.error); return; }
      setReport(r.report);
      writeSaved([{ report: r.report, savedAt: new Date().toISOString() }, ...readSaved().filter((s) => s.report.host !== r.report.host)]);
    } catch { setError("Something went wrong. Please try again."); }
    finally { setBusy(false); }
  }

  async function download(r: ProspectReport) {
    if (making) return;
    setMaking(true); setError("");
    try {
      try { localStorage.setItem(NAME_KEY, sender.trim()); } catch { /* storage blocked */ }
      const [{ makeProspectPdf, pdfFileName }, regular, bold] = await Promise.all([
        import("@/lib/admin/prospect-pdf"),
        fetch("/fonts/logo/inter-500.woff").then((x) => x.arrayBuffer()),
        fetch("/fonts/logo/inter-800.woff").then((x) => x.arrayBuffer()),
      ]);
      const ids = ["caspa", ...r.helpers.slice(0, 6).map((h) => h.id)];
      const pics = await Promise.all(ids.map(async (id) => [id, await pngBytes(`/employees/${id}.webp`)] as const));
      const bytes = await makeProspectPdf(r, { regular, bold, avatars: Object.fromEntries(pics.flatMap(([id, b]) => (b ? [[id, b]] : []))) }, { signupUrl, teamPlan, team, preparedBy: sender.trim().slice(0, 60) || undefined });
      const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = pdfFileName(r);
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch { setError("Couldn't make the PDF. Please try again."); }
    finally { setMaking(false); }
  }

  const field = "w-full rounded-xl border border-[#e7e5ee] bg-white px-3.5 py-2.5 text-[15px] text-[#151420] outline-none transition placeholder:text-[#9a96a8] focus:border-[#5a48e0] focus:ring-4 focus:ring-[#5a48e0]/10";

  return (
    <div className="min-h-dvh bg-[#f7f6fb] text-[#151420]">
      <header className="bg-[#1d1550] text-white">
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-6 sm:px-8">
          <a href="/admin/command" className="inline-flex items-center gap-1.5 text-[13px] text-[#c9c2ff] hover:text-white"><ArrowLeft className="size-4" />Admin page</a>
          <div className="mt-5 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/employees/caspa.webp" alt="" className="size-16 sm:size-20" />
            <div>
              <h1 className="text-[1.8rem] font-semibold leading-tight tracking-[-0.03em] sm:text-[2.2rem]">Prospect reports</h1>
              <p className="mt-1 max-w-2xl text-[14.5px] text-[#c9c2ff]">Type a business&apos;s web address and Work Office App checks their website, then makes a branded PDF showing what could win them more customers and how the AI team would help.</p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto -mt-6 max-w-5xl space-y-5 px-4 pb-16 sm:px-8">
        <form onSubmit={scan} className="rounded-[22px] bg-white p-5 shadow-[0_8px_30px_rgba(29,21,80,.08)] ring-1 ring-[#e7e5ee] sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-[13.5px] font-semibold">Their website
              <input className={`${field} mt-1.5`} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="theirbusiness.co.uk" inputMode="url" autoComplete="off" required maxLength={300} />
            </label>
            <label className="block text-[13.5px] font-semibold">Their Facebook page <span className="font-normal text-[#7c7889]">(optional)</span>
              <input className={`${field} mt-1.5`} value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="facebook.com/theirbusiness" inputMode="url" autoComplete="off" maxLength={300} />
            </label>
            <label className="block text-[13.5px] font-semibold sm:col-span-2">Your name on the report <span className="font-normal text-[#7c7889]">(optional)</span>
              <input className={`${field} mt-1.5 sm:max-w-sm`} value={sender} onChange={(e) => setSender(e.target.value)} placeholder="e.g. Sam at Work Office App" maxLength={60} />
            </label>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-[#5a48e0] px-6 py-3 text-[15px] font-semibold text-white shadow-lg shadow-[#5a48e0]/25 transition hover:brightness-110 disabled:opacity-60">
              {busy ? <Loader2 className="size-5 animate-spin" /> : <Search className="size-5" />}{busy ? "Checking…" : "Check this business"}
            </button>
            {busy && <span role="status" className="text-[14px] text-[#4a4658]">{STEPS[step]}</span>}
          </div>
          <p className="mt-3 text-[12.5px] text-[#7c7889]">We read up to 5 public pages, the way a visitor would. Facebook blocks automated reading, so for Facebook we only check that their website links to the page you give.</p>
          {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-[13.5px] text-red-800 ring-1 ring-red-200">{error}</p>}
        </form>

        {report && <ReportView r={report} making={making} onDownload={() => download(report)} />}

        {saved.length > 0 && (
          <section className="rounded-[22px] bg-white p-5 ring-1 ring-[#e7e5ee]">
            <h2 className="text-[16px] font-semibold">Recent reports</h2>
            <p className="text-[13px] text-[#7c7889]">Kept in this browser only.</p>
            <ul className="mt-3 divide-y divide-[#efedf4]">
              {saved.map((s) => (
                <li key={s.report.host} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f5f3ff] text-[14px] font-bold text-[#5a48e0]">{s.report.score}</span>
                  <button type="button" onClick={() => setReport(s.report)} className="min-w-0 flex-1 text-start">
                    <span className="block truncate text-[14.5px] font-semibold hover:underline">{s.report.name}</span>
                    <span className="block text-[12.5px] text-[#7c7889]">{`${s.report.host} · ${new Date(s.savedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`}</span>
                  </button>
                  <button type="button" onClick={() => download(s.report)} disabled={making} className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f3ff] px-3.5 py-2 text-[13px] font-semibold text-[#3b2db0] hover:bg-[#ece8ff] disabled:opacity-60"><Download className="size-4" />PDF</button>
                  <button type="button" onClick={() => writeSaved(saved.filter((x) => x.report.host !== s.report.host))} aria-label={`Remove ${s.report.name}`} title="Remove" className="flex size-9 items-center justify-center rounded-full text-[#7c7889] hover:bg-[#f5f3ff] hover:text-red-600"><Trash2 className="size-4" /></button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

function ReportView({ r, making, onDownload }: { r: ProspectReport; making: boolean; onDownload: () => void }) {
  const passed = r.checks.filter((c) => c.ok).length;
  const wins = quickWins(r);
  const areas: ProspectArea[] = ["found", "customers", "social"];
  return (
    <section className="overflow-hidden rounded-[22px] bg-white ring-1 ring-[#e7e5ee]">
      <div className="flex flex-wrap items-center gap-5 border-b border-[#efedf4] p-5 sm:p-6">
        <Ring score={r.score} />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#5a48e0]">{scoreWord(r.score)}</p>
          <h2 className="truncate text-[1.5rem] font-semibold tracking-[-0.02em]">{r.name}</h2>
          <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-[13px] text-[#7c7889] hover:text-[#151420]"><Globe className="size-3.5" />{r.host}</a>
          <p className="mt-1 text-[13.5px] text-[#4a4658]">{`${passed} of ${r.checks.length} checks passed · ${r.pagesRead === 1 ? "1 page read" : `${r.pagesRead} pages read`}`}{r.facebook ? ` · Facebook ${r.facebookLinked ? "linked from the website" : "not linked from the website"}` : ""}</p>
        </div>
        <button type="button" onClick={onDownload} disabled={making} className="inline-flex items-center gap-2 rounded-full bg-[#1d1550] px-5 py-3 text-[15px] font-semibold text-white transition hover:bg-[#2b2170] disabled:opacity-60">
          {making ? <Loader2 className="size-5 animate-spin" /> : <FileText className="size-5" />}{making ? "Making the PDF…" : "Download PDF report"}
        </button>
      </div>
      {wins.length > 0 && (
        <div className="border-b border-[#efedf4] bg-[#faf9ff] p-5 sm:p-6">
          <h3 className="text-[15px] font-semibold">Their three quickest wins</h3>
          <ol className="mt-3 grid gap-3 md:grid-cols-3">
            {wins.map((w, i) => (
              <li key={w.id} className="rounded-2xl bg-white p-4 ring-1 ring-[#e7e5ee]">
                <span className="flex size-7 items-center justify-center rounded-full bg-[#5a48e0] text-[13px] font-bold text-white">{i + 1}</span>
                <p className="mt-2 text-[14px] font-semibold">{w.title}</p>
                <p className="mt-1 text-[13px] text-[#4a4658]">{w.found}</p>
              </li>
            ))}
          </ol>
        </div>
      )}
      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-3">
        {areas.map((a) => (
          <div key={a}>
            <h3 className="text-[14px] font-semibold">{AREA_LABEL[a]}</h3>
            <ul className="mt-2 space-y-2.5">
              {r.checks.filter((c) => c.area === a).map((c) => (
                <li key={c.id} className="flex gap-2.5">
                  {c.ok ? <CheckCircle2 className="mt-0.5 size-[18px] shrink-0 text-emerald-600" /> : <CircleAlert className="mt-0.5 size-[18px] shrink-0 text-orange-600" />}
                  <span className="min-w-0"><span className="block text-[13.5px] font-semibold">{c.title}</span><span className="block text-[12.5px] text-[#7c7889]">{c.found}</span></span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="flex items-center gap-1.5 border-t border-[#efedf4] px-5 py-3 text-[12px] text-[#7c7889] sm:px-6"><RotateCcw className="size-3.5" />Run the check again any time: the report always shows what their website looks like today.</p>
    </section>
  );
}

function Ring({ score }: { score: number }) {
  const r = 34, len = 2 * Math.PI * r;
  const color = score >= 65 ? "#15803d" : score >= 45 ? "#5a48e0" : "#c2410c";
  return (
    <div className="relative size-24 shrink-0" role="img" aria-label={`Score ${score} out of 100`}>
      <svg viewBox="0 0 84 84" className="size-full -rotate-90">
        <circle cx="42" cy="42" r={r} fill="none" stroke="#efedf4" strokeWidth="9" />
        <circle cx="42" cy="42" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(score / 100) * len} ${len}`} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-[1.6rem] font-bold leading-none">{score}</span><span className="text-[10px] text-[#7c7889]">of 100</span></span>
    </div>
  );
}
