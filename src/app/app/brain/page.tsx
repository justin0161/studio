import type { Metadata } from "next";
import { Brain } from "lucide-react";
import { Alert, PageHeader } from "@/components/ui";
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
  return (
    <div className="animate-fade-up">
      <PageHeader icon={<Brain />} title="My business brain" description="Everything your AI team knows about your business, in your own words." />
      {res.error ? (
        <Alert tone="warn">Your business brain couldn&apos;t be loaded just now. Refresh the page to try again.</Alert>
      ) : (
        <BrainBoard initial={(res.data ?? []) as BrainEntry[]} sites={sites.map((s) => ({ id: s.id, name: s.name }))} currentSiteId={site?.id ?? null} editable={canEdit(ctx.role)} teamUnlocked={hasAiTeam(ctx.plan)} scanUrl={site?.external ?? ""} autoScan={autoScan} />
      )}
    </div>
  );
}
