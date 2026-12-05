"use client";

import { useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type BrandDraft = { name: string; logo: string };

/**
 * Asks for the business's own name and logo before a website is made, with a
 * live preview of the site header. Logos go to the workspace's storage folder.
 */
export function BrandFields({ workspaceId, value, onChange, namePlaceholder = "e.g. Hazel & Co Florists", autoFocus }: {
  workspaceId: string; value: BrandDraft; onChange: (v: BrandDraft) => void; namePlaceholder?: string; autoFocus?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { name, logo } = value;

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
    onChange({ name, logo: supabase.storage.from("site-assets").getPublicUrl(path).data.publicUrl });
  }

  return (
    <div>
      <div className="grid gap-5 sm:grid-cols-[1fr_auto]">
        <div className="min-w-0">
          <label htmlFor="brand-name" className="text-[13.5px] font-semibold text-ink">Business or website name</label>
          <input id="brand-name" value={name} onChange={(e) => onChange({ name: e.target.value, logo })} maxLength={80} autoComplete="organization" autoFocus={autoFocus}
            placeholder={namePlaceholder}
            className="mt-1.5 block w-full rounded-[10px] border border-line-2 bg-panel px-3.5 py-3 text-[16px] outline-none transition focus:border-accent focus:ring-3 focus:ring-accent/15" />
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-3">Used everywhere on the site: the header, headings, footer and Google.</p>
        </div>
        <div>
          <p className="text-[13.5px] font-semibold text-ink">Logo <span className="font-normal text-ink-3">(optional)</span></p>
          <div className="mt-1.5 flex items-center gap-3">
            <label className={cn("group relative flex h-[50px] w-40 cursor-pointer items-center justify-center overflow-hidden rounded-[10px] border border-dashed bg-white px-3 dark:bg-panel transition",
              logo ? "border-line-2" : "border-line-2 hover:border-accent/60 hover:bg-accent-soft/30")}>
              {busy ? <Loader2 className="size-5 animate-spin text-accent" />
                : logo
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={logo} alt="Your logo" className="max-h-9 max-w-full object-contain" />
                : <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 group-hover:text-accent"><ImagePlus className="size-4" />Upload logo</span>}
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml" className="sr-only" disabled={busy}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
            </label>
            {logo && (
              <button type="button" onClick={() => onChange({ name, logo: "" })} aria-label="Remove logo" className="flex size-9 items-center justify-center rounded-lg text-ink-3 hover:bg-soft hover:text-bad">
                <Trash2 className="size-4" />
              </button>
            )}
          </div>
          <p className="mt-1.5 text-[12.5px] text-ink-3">PNG, JPG or WebP</p>
        </div>
      </div>

      <div className="mt-5">
        <p className="mb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">Preview of your header</p>
        <div className="theme-light flex h-16 items-center justify-between gap-4 rounded-xl bg-white px-5 shadow-card ring-1 ring-line">
          {logo
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={logo} alt={name || "Your logo"} className="h-10 w-auto max-w-[55%] object-contain" />
            : <span className={cn("truncate text-[19px] font-semibold tracking-[-0.03em]", !name.trim() && "text-ink-3/60")}>{name.trim() || "Your name here"}</span>}
          <span className="hidden gap-5 sm:flex">{["Services", "About", "Contact"].map((x) => <span key={x} className="text-[13px] text-ink-3">{x}</span>)}</span>
          <span className="hidden h-9 w-24 shrink-0 rounded-lg bg-black/85 sm:block" />
        </div>
      </div>
      {err && <p role="alert" className="mt-3 text-[13px] text-bad">{err}</p>}
    </div>
  );
}
