"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Globe, ImageIcon, Loader2, MessageSquareText, Upload, AlertTriangle, Sparkles } from "lucide-react";
import { Alert, Badge, Button, ButtonLink, Card, Input, Label, Textarea } from "@/components/ui";
import { cn } from "@/lib/utils";

type Mode = "prompt" | "url" | "image";

const EXAMPLES = [
  "Create a premium website for a luxury landscaping company in London. Include a homepage, services, portfolio, testimonials, about page and contact page. Use dark green and cream colours with elegant typography.",
  "A warm, friendly website for a family-run Italian restaurant in Manchester with a menu, about page and booking enquiries.",
  "A modern website for a personal trainer in Leeds with pricing packages, testimonials and a contact form. Bold orange and black.",
  "A clean, trustworthy website for an accountancy firm in Birmingham that helps small businesses and sole traders.",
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

export function CreateWizard({ initialMode, live, initialPrompt = "" }: { initialMode: Mode; live: boolean; initialPrompt?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [image, setImage] = useState<{ dataUrl: string; palette: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS[mode].length - 1)), live ? 6000 : 700);
    return () => clearInterval(t);
  }, [busy, mode, live]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (mode === "url" && !url.trim()) return setError("Enter the address of the website you'd like to redesign.");
    if (mode === "image" && !image) return setError("Upload a screenshot or image first.");
    if (mode === "prompt" && prompt.trim().length < 8) return setError("Describe your website in a little more detail.");
    setStep(0);
    setBusy(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode, prompt, url, name, image: image?.dataUrl, palette: image?.palette }),
      });
      const json = await res.json().catch(() => ({ error: "The server returned an unexpected response." }));
      if (!res.ok) throw new Error(json.error || "Something went wrong.");
      if (mode === "url" || json.note) setResult(json);
      else router.push(`/editor/${json.siteId}?new=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <div className="mx-auto max-w-2xl animate-fade-up">
        <Card className="p-8">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-good-soft text-good"><Check className="size-6" /></div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">Your new website is ready</h1>
          {result.note && <Alert tone="warn" className="mt-4">{result.note}</Alert>}
          {result.imported && (
            <div className="mt-5 rounded-xl border border-line bg-soft p-4 text-sm">
              <p className="font-medium">Business details we kept from your current site</p>
              <ul className="mt-2 space-y-1 text-ink-2">
                {result.imported.name && <li>Name: {result.imported.name}</li>}
                {result.imported.email && <li>Email: {result.imported.email}</li>}
                {result.imported.phone && <li>Phone: {result.imported.phone}</li>}
                {!result.imported.name && !result.imported.email && !result.imported.phone && <li>We couldn&apos;t find contact details on the page; add them in the editor.</li>}
              </ul>
            </div>
          )}
          {result.issues.length > 0 && (
            <div className="mt-5">
              <p className="text-sm font-medium">Problems with the old site that the redesign fixes</p>
              <ul className="mt-3 space-y-2">
                {result.issues.map((i, n) => (
                  <li key={n} className="flex gap-2.5 text-sm text-ink-2">
                    <AlertTriangle className={cn("mt-0.5 size-4 shrink-0", i.severity === "high" ? "text-bad" : i.severity === "medium" ? "text-warn" : "text-ink-3")} />{i.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-8 flex flex-wrap gap-2">
            <ButtonLink href={`/editor/${result.siteId}?new=1`}>Open in editor <ArrowRight className="size-4" /></ButtonLink>
            <a href={`/preview/${result.siteId}`} target="_blank" rel="noopener" className="inline-flex h-10 items-center rounded-[10px] border border-line-2 bg-panel px-4 text-sm font-medium hover:bg-soft">Preview</a>
          </div>
        </Card>
      </div>
    );
  }

  const tabs: { id: Mode; label: string; icon: typeof Globe; desc: string }[] = [
    { id: "prompt", label: "Describe it", icon: MessageSquareText, desc: "Tell us about your business" },
    { id: "url", label: "Redesign a website", icon: Globe, desc: "Paste your current site's address" },
    { id: "image", label: "From a screenshot", icon: ImageIcon, desc: "Upload a design you like" },
  ];

  return (
    <div className="mx-auto max-w-3xl animate-fade-up">
      <div className="mb-8 text-center">
        <Badge tone="accent"><Sparkles className="size-3" /> {live ? "AI website generator" : "AI website generator · demo mode"}</Badge>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">What are we building today?</h1>
        <p className="mt-2 text-ink-2">Choose how you&apos;d like to start. You can change everything afterwards.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {tabs.map((t) => (
          <button key={t.id} type="button" onClick={() => { setMode(t.id); setError(""); }} disabled={busy}
            className={cn("rounded-2xl border p-4 text-left transition", mode === t.id ? "border-accent bg-accent-soft/60 ring-2 ring-accent/20" : "border-line bg-panel hover:border-line-2")}>
            <t.icon className={cn("size-5", mode === t.id ? "text-accent" : "text-ink-3")} />
            <p className="mt-3 text-sm font-semibold">{t.label}</p>
            <p className="text-xs text-ink-3">{t.desc}</p>
          </button>
        ))}
      </div>

      <Card className="mt-5 p-6">
        {busy ? (
          <div className="py-8">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent-soft"><Loader2 className="size-6 animate-spin text-accent" /></div>
            <p className="mt-5 text-center font-semibold">Designing your website…</p>
            <p className="mt-1 text-center text-sm text-ink-3">{live ? "This usually takes 30 to 90 seconds." : "This only takes a moment in demo mode."}</p>
            <ul className="mx-auto mt-7 max-w-xs space-y-2.5">
              {STEPS[mode].map((s, i) => (
                <li key={s} className={cn("flex items-center gap-3 text-sm transition", i <= step ? "text-ink" : "text-ink-3")}>
                  {i < step ? <Check className="size-4 text-good" /> : i === step ? <Loader2 className="size-4 animate-spin text-accent" /> : <span className="size-4 rounded-full border border-line-2" />}
                  {s}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            {mode === "url" && (
              <div>
                <Label htmlFor="url">Current website address</Label>
                <Input id="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="www.yourbusiness.co.uk" inputMode="url" autoFocus />
                <p className="mt-1.5 text-xs text-ink-3">We&apos;ll read the public page, keep your real business details, flag design problems, and build a brand new design.</p>
              </div>
            )}
            {mode === "image" && (
              <div>
                <Label>Reference screenshot or image</Label>
                <label className={cn("flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition hover:border-accent/50", image ? "border-accent/40 bg-accent-soft/30" : "border-line-2")}>
                  {image ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image.dataUrl} alt="Reference" className="max-h-56 rounded-lg shadow" />
                      <div className="mt-2 flex gap-1.5">{image.palette.map((c) => <span key={c} className="size-6 rounded-full border border-black/10" style={{ background: c }} title={c} />)}</div>
                      <span className="text-xs text-ink-3">Click to choose a different image</span>
                    </>
                  ) : (
                    <>
                      <Upload className="size-6 text-ink-3" />
                      <span className="text-sm font-medium">Upload a screenshot</span>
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
                <p className="mt-1.5 text-xs text-ink-3">We use the layout, colours and mood as inspiration and create an original design. Logos and branded content aren&apos;t copied.{!live && " In demo mode, the colours are taken from your image."}</p>
              </div>
            )}
            <div>
              <Label htmlFor="prompt">{mode === "prompt" ? "Describe your website" : "Anything else? (optional)"}</Label>
              <Textarea id="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={mode === "prompt" ? 5 : 3} maxLength={4000} autoFocus={mode === "prompt"}
                placeholder={mode === "prompt" ? "e.g. A premium website for a luxury landscaping company in London with services, portfolio and contact pages. Dark green and cream, elegant typography." : "e.g. Make it feel more premium, use navy and gold, add a pricing page."} />
              {mode === "prompt" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {EXAMPLES.map((ex) => (
                    <button type="button" key={ex} onClick={() => setPrompt(ex)} className="rounded-full border border-line bg-soft px-3 py-1 text-left text-xs text-ink-2 transition hover:border-accent/30 hover:text-ink">
                      {ex.split(/[.,]/)[0].slice(0, 60)}…
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <Label htmlFor="name">Website name (optional)</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="We'll suggest one if you leave this blank" />
            </div>
            {error && <Alert tone="bad">{error}{error.includes("plan") && <> <Link href="/app/billing" className="font-medium underline">See plans</Link></>}</Alert>}
            {!live && (
              <p className="rounded-xl bg-soft px-4 py-3 text-xs text-ink-2">
                <strong>Demo mode:</strong> Studio&apos;s built-in designer understands your business type, name, location, colours, style and requested pages. Adding a Claude API key switches on full AI writing and design.
              </p>
            )}
            <Button type="submit" size="lg" className="w-full"><Sparkles className="size-4" />{mode === "url" ? "Redesign my website" : "Generate my website"}</Button>
          </form>
        )}
      </Card>
    </div>
  );
}
