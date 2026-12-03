"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUp, Check, ChevronDown, Globe, ImageIcon, ImagePlus, Loader2, MessageSquareText, Upload, AlertTriangle, Sparkles, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Alert, ButtonLink } from "@/components/ui";
import { cn } from "@/lib/utils";

type Mode = "prompt" | "url" | "image";

const EXAMPLES = [
  { label: "Luxury landscaper", text: "A premium website for a luxury landscaping company in London with services, portfolio, testimonials, about and contact pages. Dark green and cream, elegant typography." },
  { label: "Italian restaurant", text: "A warm, friendly website for a family-run Italian restaurant in Manchester with a menu, about page and booking enquiries." },
  { label: "Personal trainer", text: "A modern website for a personal trainer in Leeds with pricing packages, testimonials and a contact form. Bold orange and black." },
  { label: "Accountancy firm", text: "A clean, trustworthy website for an accountancy firm in Birmingham that helps small businesses and sole traders." },
  { label: "Hair salon", text: "A stylish website for a hair salon in Brighton with a price list, team, gallery and online booking enquiries. Soft blush and black." },
];

const STEPS: Record<Mode, string[]> = {
  prompt: ["Understanding your business", "Planning pages and navigation", "Writing your copy", "Choosing colours and typography", "Building responsive layouts"],
  url: ["Fetching your website safely", "Extracting your business details", "Finding design problems", "Designing a fresh layout", "Rewriting and polishing copy"],
  image: ["Analysing the reference design", "Extracting colours and mood", "Planning an original layout", "Writing your copy", "Building responsive pages"],
};

function extractPalette(img: HTMLImageElement): string[] {
  const c = document.createElement("canvas");
  const w = (c.width = 80), h = (c.height = Math.max(1, Math.round((img.height / img.width) * 80)));
  const ctx = c.getContext("2d");
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const buckets = new Map<string, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const key = `${data[i] >> 4}-${data[i + 1] >> 4}-${data[i + 2] >> 4}`;
    const b = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    b.n++; b.r += data[i]; b.g += data[i + 1]; b.b += data[i + 2];
    buckets.set(key, b);
  }
  const colours = [...buckets.values()].sort((a, b) => b.n - a.n).map((b) => [b.r / b.n, b.g / b.n, b.b / b.n]);
  const picked: number[][] = [];
  for (const c of colours) {
    if (picked.every((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) > 60)) picked.push(c);
    if (picked.length >= 6) break;
  }
  return picked.map((c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""));
}

async function loadImage(file: File): Promise<{ dataUrl: string; palette: string[] }> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const palette = extractPalette(img);
    const scale = Math.min(1, 1568 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return { dataUrl: c.toDataURL("image/jpeg", 0.86), palette };
  } finally {
    URL.revokeObjectURL(url);
  }
}

type Result = { siteId: string; demo: boolean; note: string | null; issues: { severity: string; text: string }[]; imported: { name?: string; email?: string; phone?: string } | null };

/** Full-screen "your site is being built" moment: a browser that assembles itself while the checklist ticks. */
function Building({ mode, step, live, label, brand }: { mode: Mode; step: number; live: boolean; label: string; brand: { name: string; logoUrl: string } }) {
  const steps = STEPS[mode];
  const pct = Math.round(((step + 1) / steps.length) * 100);
  const show = (n: number) => step >= n;
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-bg">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(106,92,255,.18),transparent),radial-gradient(40%_40%_at_100%_100%,rgba(91,76,255,.10),transparent)]" />
      <div className="relative mx-auto grid min-h-full max-w-6xl items-center gap-10 px-5 py-10 lg:grid-cols-[1fr_340px] lg:px-8">
        <div className="order-2 lg:order-1">
          <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_40px_100px_-30px_rgba(17,17,24,.45)] ring-1 ring-black/[.06]">
            <div className="flex items-center gap-1.5 border-b border-black/5 bg-soft px-4 py-3">
              <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
              <span className="ml-3 h-5 flex-1 rounded-md bg-white" />
            </div>
            <div className="aspect-[16/11] space-y-4 p-5 sm:p-7">
              {show(0) && (
                <div className="flex items-center justify-between animate-build-in">
                  {brand.logoUrl
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={brand.logoUrl} alt={brand.name || "Your logo"} className="h-8 w-auto max-w-[45%] object-contain" />
                    : brand.name ? <span className="truncate text-[17px] font-semibold tracking-[-0.02em]">{brand.name}</span>
                    : <span className="h-4 w-24 rounded-full bg-ink/80" />}
                  <span className="hidden gap-3 sm:flex">{[0, 1, 2, 3].map((i) => <span key={i} className="h-2.5 w-12 rounded-full bg-ink/10" />)}</span>
                  <span className="h-7 w-20 rounded-full bg-accent/80" />
                </div>
              )}
              {show(1) && (
                <div className={cn("relative h-[38%] overflow-hidden rounded-2xl p-6 transition-colors duration-1000 animate-build-in", show(3) ? "bg-gradient-to-br from-[#0d0c17] via-accent to-[#8b7bff]" : "bg-soft")}>
                  <div className="shimmer absolute inset-0" />
                  <div className="relative space-y-2.5">
                    <span className={cn("block h-5 w-3/5 rounded-full transition-colors duration-700", show(3) ? "bg-white/90" : "bg-ink/15")} />
                    <span className={cn("block h-5 w-2/5 rounded-full transition-colors duration-700", show(3) ? "bg-white/90" : "bg-ink/15")} />
                    {show(2) && <span className={cn("block h-2.5 w-1/2 rounded-full animate-build-in", show(3) ? "bg-white/50" : "bg-ink/10")} />}
                    {show(2) && <span className="mt-4 block h-8 w-28 rounded-full bg-white animate-build-in" />}
                  </div>
                </div>
              )}
              {show(2) && (
                <div className="space-y-2 animate-build-in">
                  <span className="block h-3 w-1/3 rounded-full bg-ink/70" />
                  <span className="block h-2 w-2/3 rounded-full bg-ink/10" />
                </div>
              )}
              {show(4) && (
                <div className="grid grid-cols-3 gap-3">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="space-y-2 rounded-xl border border-line p-3 animate-build-in" style={{ animationDelay: `${i * 120}ms` }}>
                      <span className={cn("block aspect-[4/3] rounded-lg", ["bg-accent/15", "bg-[#8b7bff]/15", "bg-ink/10"][i])} />
                      <span className="block h-2 w-3/4 rounded-full bg-ink/40" />
                      <span className="block h-2 w-1/2 rounded-full bg-ink/10" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[13px] font-medium text-accent shadow-sm ring-1 ring-accent/15"><Sparkles className="size-3.5" />{live ? "AI is designing" : "Designing (demo mode)"}</span>
          <h1 className="mt-4 text-[2rem] font-semibold leading-tight tracking-[-0.03em]">Building your website</h1>
          {label && <p className="mt-2 line-clamp-2 text-[15px] text-ink-2">&ldquo;{label}&rdquo;</p>}
          <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-ink/5"><div className="h-full rounded-full bg-gradient-to-r from-accent to-[#8b7bff] transition-all duration-700" style={{ width: `${pct}%` }} /></div>
          <ul className="mt-6 space-y-3.5">
            {steps.map((s, i) => (
              <li key={s} className={cn("flex items-center gap-3 text-[15px] transition-colors", i <= step ? "text-ink" : "text-ink-3")}>
                {i < step
                  ? <span className="flex size-6 items-center justify-center rounded-full bg-good text-white animate-pop"><Check className="size-3.5" strokeWidth={3} /></span>
                  : i === step ? <span className="flex size-6 items-center justify-center rounded-full bg-accent-soft"><Loader2 className="size-3.5 animate-spin text-accent" /></span>
                  : <span className="size-6 rounded-full border-2 border-line-2" />}
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-8 text-[13px] text-ink-3">{live ? "This usually takes 30 to 90 seconds. Keep this tab open." : "Nearly there…"}</p>
        </div>
      </div>
    </div>
  );
}

const MODES: { id: Mode; label: string; icon: typeof Globe }[] = [
  { id: "prompt", label: "Describe it", icon: MessageSquareText },
  { id: "url", label: "Redesign my site", icon: Globe },
  { id: "image", label: "From a screenshot", icon: ImageIcon },
];

export function CreateWizard({ initialMode, live, initialPrompt = "", backdrop, workspaceId }: { initialMode: Mode; live: boolean; initialPrompt?: string; backdrop?: ReactNode; workspaceId: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const [logo, setLogo] = useState("");
  const [image, setImage] = useState<{ dataUrl: string; palette: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const autoStarted = useRef(false);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS[mode].length - 1)), live ? 6000 : 600);
    return () => clearInterval(t);
  }, [busy, mode, live]);

  async function generate() {
    setError("");
    if (mode === "url" && !url.trim()) return setError("Enter the address of the website you'd like to redesign.");
    if (mode === "image" && !image) return setError("Upload a screenshot or image first.");
    if (mode === "prompt" && prompt.trim().length < 8) return setError("Tell us a little more about your business (a sentence is plenty).");
    setStep(0);
    setBusy(true);
    // In demo mode the designer answers almost instantly; hold the build screen
    // briefly so people can see what's happening instead of a flash.
    const minShow = new Promise((r) => setTimeout(r, live ? 0 : 3200));
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode, prompt, url, name, logoUrl: logo, image: image?.dataUrl, palette: image?.palette }),
      });
      const json = await res.json().catch(() => ({ error: "The server returned an unexpected response." }));
      if (!res.ok) throw new Error(json.error || "Something went wrong.");
      await minShow;
      if (mode === "url" || json.note) { setResult(json); setBusy(false); }
      else router.push(`/editor/${json.siteId}?new=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  // Arriving with a prompt (from the home screen or landing page) starts building straight away.
  useEffect(() => {
    if (initialMode !== "prompt" || initialPrompt.trim().length < 8) return;
    // The guard is set inside the timer so a cancelled run (React dev double-invoke) can retry,
    // while a second real run can never start a second build.
    const t = setTimeout(() => {
      if (autoStarted.current) return;
      autoStarted.current = true;
      // Drop the prompt from the address so going back doesn't build a second site.
      window.history.replaceState(null, "", "/app/create");
      void generate();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (busy) return <Building mode={mode} step={step} live={live} label={mode === "url" ? url : mode === "prompt" ? prompt : name} brand={{ name: name.trim(), logoUrl: logo }} />;

  if (result) {
    return (
      <div className="mx-auto max-w-2xl animate-fade-up">
        <div className="rounded-3xl bg-white p-8 shadow-[0_30px_80px_-30px_rgba(17,17,24,.3)] ring-1 ring-black/5 sm:p-10">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-good text-white animate-pop"><Check className="size-7" strokeWidth={2.5} /></div>
          <h1 className="mt-6 text-3xl font-semibold tracking-[-0.03em]">Your new website is ready</h1>
          <p className="mt-2 text-ink-2">{mode === "url" ? "We rebuilt it with a fresh, modern design." : "Here's what we made."}</p>
          {result.note && <Alert tone="warn" className="mt-5">{result.note}</Alert>}
          {result.imported && (
            <div className="mt-6 rounded-2xl bg-soft p-5 text-sm">
              <p className="font-semibold">Details we kept from your current site</p>
              <ul className="mt-2 space-y-1 text-ink-2">
                {result.imported.name && <li>Name: {result.imported.name}</li>}
                {result.imported.email && <li>Email: {result.imported.email}</li>}
                {result.imported.phone && <li>Phone: {result.imported.phone}</li>}
                {!result.imported.name && !result.imported.email && !result.imported.phone && <li>We couldn&apos;t find contact details on the page; add them in the editor.</li>}
              </ul>
            </div>
          )}
          {result.issues.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-semibold">Problems with the old site that the redesign fixes</p>
              <ul className="mt-3 space-y-2.5">
                {result.issues.map((i, n) => (
                  <li key={n} className="flex gap-2.5 text-sm text-ink-2">
                    <AlertTriangle className={cn("mt-0.5 size-4 shrink-0", i.severity === "high" ? "text-bad" : i.severity === "medium" ? "text-warn" : "text-ink-3")} />{i.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-8 flex flex-wrap gap-2">
            <ButtonLink href={`/editor/${result.siteId}?new=1`} size="lg">See my new website <ArrowRight className="size-4" /></ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  const canSubmit = mode === "prompt" ? prompt.trim().length >= 8 : mode === "url" ? url.trim().length > 3 : !!image;

  return (
    <div className="relative">
      {backdrop && <div className="fixed inset-0 -z-10 hidden md:block">{backdrop}</div>}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-[420px] max-w-4xl rounded-full bg-[radial-gradient(closest-side,rgba(106,92,255,.2),rgba(91,76,255,.08),transparent)] blur-2xl" />
      <div className="relative mx-auto max-w-3xl pt-2 sm:pt-8 animate-fade-up">
        <div className="text-center">
          <h1 className="text-[2.4rem] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-[3.2rem]">
            {mode === "url" ? "Let's give your site a glow-up" : mode === "image" ? "Show us a look you love" : "What should we build?"}
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-[16px] text-ink-2">
            {mode === "url" ? "Paste your current address. We keep your details and rebuild the design from scratch."
              : mode === "image" ? "Upload a screenshot. We'll take the colours and feel, and make something original."
              : "Describe your business in a sentence or two. We'll handle the pages, words, photos and design."}
          </p>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); void generate(); }}
          className="mt-9 rounded-[18px] bg-white p-2 shadow-[0_30px_80px_-24px_rgba(91,76,255,.4)] ring-1 ring-black/[.06] transition focus-within:ring-2 focus-within:ring-accent/40">
          {mode === "url" && (
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <Globe className="size-5 shrink-0 text-accent" />
              <label htmlFor="url" className="sr-only">Current website address</label>
              <input id="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="www.yourbusiness.co.uk" inputMode="url" autoFocus autoComplete="off"
                className="min-w-0 flex-1 bg-transparent py-1.5 text-[17px] outline-none placeholder:text-ink-3" />
            </div>
          )}
          {mode === "image" && (
            <label className={cn("m-2 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed p-7 text-center transition hover:border-accent/50", image ? "border-accent/40 bg-accent-soft/30" : "border-line-2 bg-soft/50")}>
              {image ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.dataUrl} alt="Your reference design" className="max-h-52 rounded-xl shadow-lg" />
                  <div className="mt-2 flex gap-1.5">{image.palette.map((c) => <span key={c} className="size-6 rounded-full ring-2 ring-white shadow" style={{ background: c }} title={c} />)}</div>
                  <span className="text-xs text-ink-3">Click to choose a different image</span>
                </>
              ) : (
                <>
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-accent shadow-sm"><Upload className="size-5" /></span>
                  <span className="mt-1 text-[15px] font-semibold">Drop in a screenshot</span>
                  <span className="text-xs text-ink-3">PNG, JPG or WebP, up to 10 MB</span>
                </>
              )}
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 10 * 1024 * 1024) return setError("That image is larger than 10 MB.");
                try { setImage(await loadImage(f)); setError(""); } catch { setError("We couldn't read that image."); }
              }} />
            </label>
          )}
          <label htmlFor="prompt" className="sr-only">{mode === "prompt" ? "Describe your website" : "Anything else? (optional)"}</label>
          <textarea id="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={mode === "prompt" ? 4 : 2} maxLength={4000} autoFocus={mode === "prompt"}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void generate(); } }}
            placeholder={mode === "prompt" ? "e.g. A bakery in Brighton that sells sourdough and celebration cakes. Warm and friendly, with a menu and contact page." : "Anything else? e.g. make it feel premium, use navy and gold (optional)"}
            className="block w-full resize-none bg-transparent px-4 py-3.5 text-[17px] leading-relaxed text-ink outline-none placeholder:text-ink-3" />
          {moreOpen && <BrandPanel workspaceId={workspaceId} name={name} onName={setName} logo={logo} onLogo={setLogo} />}
          <div className="flex flex-wrap items-center gap-2 px-2 pb-1 pt-1">
            <div className="flex flex-wrap gap-1 rounded-full bg-soft p-1">
              {MODES.map((m) => (
                <button key={m.id} type="button" onClick={() => { setMode(m.id); setError(""); }}
                  className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition", mode === m.id ? "bg-white text-ink shadow-sm" : "text-ink-3 hover:text-ink")}>
                  <m.icon className="size-3.5" />{m.label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setMoreOpen((o) => !o)} aria-expanded={moreOpen}
              className={cn("inline-flex max-w-[14rem] items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition",
                name.trim() || logo ? "bg-accent-soft text-accent-ink" : "text-ink-3 hover:bg-soft hover:text-ink")}>
              {logo
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={logo} alt="" className="h-4 w-auto max-w-10 object-contain" />
                : moreOpen ? <X className="size-3.5" /> : <ChevronDown className="size-3.5" />}
              <span className="truncate">{name.trim() || (logo ? "Your logo" : "Name & logo")}</span>
            </button>
            <button type="submit" disabled={!canSubmit} aria-label="Build my website"
              className="ml-auto inline-flex h-12 items-center gap-2 rounded-2xl bg-ink px-5 text-[15px] font-semibold text-white transition hover:bg-accent disabled:bg-ink/25">
              {mode === "url" ? "Redesign it" : "Build it"}<ArrowUp className="size-4" />
            </button>
          </div>
        </form>

        {error && <Alert tone="bad" className="mt-4">{error}{error.includes("plan") && <> <Link href="/app/billing" className="font-medium underline">See plans</Link></>}</Alert>}

        {mode === "prompt" && (
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <span className="py-1.5 text-[13px] text-ink-3">Try:</span>
            {EXAMPLES.map((ex) => (
              <button type="button" key={ex.label} onClick={() => setPrompt(ex.text)}
                className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[13px] text-ink-2 transition hover:border-accent/30 hover:text-accent">{ex.label}</button>
            ))}
          </div>
        )}

        <p className="mt-10 text-center text-[13px] text-ink-3">
          Prefer to browse? <Link href="/app/templates" className="font-medium text-ink-2 underline underline-offset-2 hover:text-ink">Start from a template</Link>
          {!live && <><br /><span className="mt-1 inline-block">Demo mode: the built-in designer reads your business type, name, location, colours and style. Add a Claude API key for full AI.</span></>}
        </p>
      </div>
    </div>
  );
}

/**
 * The customer's own name and logo. Both are optional: without them the
 * designer picks a name from the description and shows it as a word mark.
 */
function BrandPanel({ workspaceId, name, onName, logo, onLogo }: { workspaceId: string; name: string; onName: (v: string) => void; logo: string; onLogo: (v: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function upload(file: File) {
    setErr("");
    if (file.type === "image/svg+xml") return setErr("SVG logos aren't supported yet. Please export it as a PNG (a transparent background looks best).");
    if (!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)) return setErr("Use a PNG, JPG or WebP image.");
    if (file.size > 5 * 1024 * 1024) return setErr("Your logo must be 5 MB or smaller.");
    setBusy(true);
    const ext = file.type.split("/")[1].replace("jpeg", "jpg");
    const path = `${workspaceId}/brand/${crypto.randomUUID()}.${ext}`;
    const supabase = createClient();
    const { error } = await supabase.storage.from("site-assets").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    setBusy(false);
    if (error) return setErr("We couldn't upload that logo. Please try again.");
    onLogo(supabase.storage.from("site-assets").getPublicUrl(path).data.publicUrl);
  }
  return (
    <div className="mx-2 mb-2 rounded-2xl bg-soft/70 p-4 ring-1 ring-inset ring-line/80 animate-fade-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex shrink-0 items-center gap-3 sm:block">
          <label className={cn("group relative flex h-20 w-28 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed bg-white transition",
            logo ? "border-line-2" : "border-line-2 hover:border-accent/60 hover:bg-accent-soft/30")}>
            {busy ? <Loader2 className="size-5 animate-spin text-accent" />
              : logo
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={logo} alt="Your logo" className="max-h-14 max-w-24 object-contain" />
              : <span className="flex flex-col items-center gap-1 text-[12px] font-medium text-ink-3 group-hover:text-accent"><ImagePlus className="size-5" />Upload logo</span>}
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml" className="sr-only" disabled={busy}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
          </label>
          {logo && (
            <button type="button" onClick={() => onLogo("")} className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-3 hover:text-bad sm:mt-1.5">
              <Trash2 className="size-3" />Remove
            </button>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <label htmlFor="name" className="text-[13px] font-semibold text-ink">Business name</label>
          <input id="name" value={name} onChange={(e) => onName(e.target.value)} maxLength={80} autoComplete="organization"
            placeholder="e.g. Hazel & Co Florists"
            className="mt-1.5 block w-full rounded-[10px] border border-line-2 bg-white px-3 py-2.5 text-[15px] outline-none transition focus:border-accent focus:ring-3 focus:ring-accent/15" />
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-3">
            Both optional. Your name is used across the whole site; your logo replaces the name in the header. Leave them blank and we&apos;ll choose a name from your description.
          </p>
        </div>
      </div>
      {(name.trim() || logo) && (
        <div className="mt-4">
          <p className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">Your header</p>
          <div className="flex h-14 items-center justify-between gap-4 rounded-xl bg-white px-4 ring-1 ring-line">
            {logo
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={logo} alt={name || "Your logo"} className="h-9 w-auto max-w-[50%] object-contain" />
              : <span className="truncate text-[18px] font-semibold tracking-[-0.03em]">{name.trim()}</span>}
            <span className="hidden gap-4 sm:flex">{["Services", "About", "Contact"].map((x) => <span key={x} className="text-[13px] text-ink-3">{x}</span>)}</span>
            <span className="h-8 w-20 shrink-0 rounded-lg bg-ink" />
          </div>
        </div>
      )}
      {err && <p role="alert" className="mt-3 text-[13px] text-bad">{err}</p>}
    </div>
  );
}
