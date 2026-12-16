import type { Metadata } from "next";
import { Alert } from "@/components/ui";
import { BrainArt } from "@/components/brain/BrainArt";
import { BrainBoard } from "@/components/brain/BrainBoard";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getCurrentSite, getWorkspaceSites } from "@/lib/current-site";
import { BRAIN_MAX_ENTRIES, type BrainEntry } from "@/lib/brain";
import { BRAIN_COLS } from "@/lib/brain-load";
import { hasAiTeam } from "@/lib/employees/roster";

export const metadata: Metadata = { title: "My business brain" };

export default async function BrainPage({ searchParams }: { searchParams: Promise<{ scan?: string | string[] }> }) {
  const q = await searchParams;
  const autoScan = typeof q.scan === "string" ? q.scan.slice(0, 300) : undefined;
  const ctx = await getContext();
  const supabase = await createClient();
  const [sites, site, res] = await Promise.all([
    getWorkspaceSites(),
    getCurrentSite(),
    supabase.from("business_brain").select(BRAIN_COLS).eq("workspace_id", ctx.workspace.id).order("updated_at", { ascending: false }).limit(BRAIN_MAX_ENTRIES),
  ]);
  const known = res.data?.length ?? 0;
  return (
    <div className="animate-fade-up">
      {/* The brain itself, big, with how much it knows */}
      <section className="relative isolate mb-7 overflow-hidden rounded-[24px] bg-[linear-gradient(135deg,#f7f3ff_0%,var(--color-panel)_60%)] p-5 shadow-card ring-1 ring-inset ring-accent/10 sm:p-7 dark:bg-[linear-gradient(135deg,rgba(122,90,248,.16)_0%,var(--color-panel)_60%)]">
        <div aria-hidden className="pointer-events-none absolute -start-16 -top-24 -z-10 size-72 rounded-full bg-[radial-gradient(circle,rgba(167,139,250,.28),transparent_65%)]" />
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:gap-7 sm:text-start">
          <BrainArt className="size-32 shrink-0 sm:size-40" />
          <div className="min-w-0">
            <h1 className="text-[clamp(1.6rem,3.4vw,2.2rem)] font-semibold tracking-[-0.035em]">My business brain</h1>
            <p className="mt-1.5 max-w-xl text-[15px] leading-relaxed text-ink-3">Everything your AI team knows about your business, in your own words. Ghozio and the team read it before they write anything for you.</p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-panel px-3 py-1 text-[12.5px] font-medium text-ink-2 shadow-card">
              <span className="size-1.5 rounded-full bg-accent" />
              {known === 0 ? "Empty for now: teach it below" : known === 1 ? "Knows 1 thing" : `Knows ${known.toLocaleString("en-GB")} things`}
            </p>
          </div>
        </div>
      </section>
      {res.error ? (
        <Alert tone="warn">Your business brain couldn&apos;t be loaded just now. Refresh the page to try again.</Alert>
      ) : (
        <BrainBoard initial={(res.data ?? []) as BrainEntry[]} sites={sites.map((s) => ({ id: s.id, name: s.name }))} currentSiteId={site?.id ?? null} editable={canEdit(ctx.role)} teamUnlocked={hasAiTeam(ctx.plan)} scanUrl={site?.external ?? ""} autoScan={autoScan} />
      )}
    </div>
  );
}
