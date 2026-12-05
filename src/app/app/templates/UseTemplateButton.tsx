"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui";
import { BrandFields, type BrandDraft } from "@/components/app/BrandFields";
import { createFromTemplate } from "@/app/actions/sites";

/** "Use template" first asks for the business's name and logo, so the new site is theirs from the first look. */
export function UseTemplateButton({ templateId, templateName, workspaceId, size = "sm", label = "Use template" }: {
  templateId: string; templateName: string; workspaceId: string; size?: "sm" | "md" | "lg"; label?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [brand, setBrand] = useState<BrandDraft>({ name: "", logo: "" });
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !pending) setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, pending]);

  const create = (b: BrandDraft) => start(async () => {
    setError("");
    const r = await createFromTemplate(templateId, { name: b.name, logoUrl: b.logo });
    if (!r.ok) return setError(r.error);
    router.push(`/editor/${r.siteId}?new=1`);
  });

  return (
    <>
      <Button size={size} variant={size === "sm" ? "secondary" : "accent"} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(true); }}>
        {label}{size !== "sm" && <ArrowRight className="size-4" />}
      </Button>
      {open && createPortal(
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={() => !pending && setOpen(false)}>
          <form role="dialog" aria-modal="true" aria-labelledby="tpl-brand-title" onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => { e.preventDefault(); create(brand); }}
            className="w-full max-w-xl rounded-t-[22px] bg-panel p-6 shadow-pop animate-fade-up sm:rounded-[22px] sm:p-7">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-accent">{templateName} template</p>
                <h2 id="tpl-brand-title" className="mt-1.5 text-[1.5rem] font-semibold leading-tight tracking-[-0.03em]">What&apos;s your website called?</h2>
                <p className="mt-1 text-[14px] text-ink-3">Your name and logo go in before the site is made.</p>
              </div>
              <button type="button" aria-label="Close" disabled={pending} onClick={() => setOpen(false)} className="flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-soft hover:text-ink"><X className="size-4" /></button>
            </div>
            <BrandFields workspaceId={workspaceId} value={brand} onChange={setBrand} autoFocus />
            {error && <p role="alert" className="mt-4 text-[13px] text-bad">{error}</p>}
            <div className="mt-6 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" disabled={pending} onClick={() => create({ name: "", logo: "" })} className="text-[14px] font-medium text-ink-3 hover:text-ink">Skip, keep the sample name</button>
              <Button type="submit" size="lg" variant="accent" disabled={pending}>
                {pending ? <><Loader2 className="size-4 animate-spin" />Creating…</> : <><Sparkles className="size-4" />Create my website</>}
              </Button>
            </div>
          </form>
        </div>,
        document.body,
      )}
    </>
  );
}
