import { redirect } from "next/navigation";
import { BRAIN_ON } from "@/lib/features";
import type { Metadata } from "next";
import Link from "next/link";
import { Brain, MessageCircle, Users } from "lucide-react";
import { Alert } from "@/components/ui";
import { BrainBoard } from "@/components/brain/BrainBoard";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { TeamChat } from "@/components/employees/chat/TeamChat";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getCurrentSite, getWorkspaceSites } from "@/lib/current-site";
import { BRAIN_MAX_ENTRIES, type BrainEntry } from "@/lib/brain";
import { BRAIN_COLS } from "@/lib/brain-load";
import { CASPA, hasAiTeam } from "@/lib/employees/roster";
import { loadChats } from "@/lib/employees/chat-run";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Morgan" };

/**
 * Morgan's page: chat with him about anything, and everything he knows about your business.
 * What you tell him to remember goes into the business brain, which the whole team reads.
 */
export default async function MorganPage({ searchParams }: { searchParams: Promise<{ tab?: string; scan?: string | string[] }> }) {
  const q = await searchParams;
  // With the business brain switched off, Morgan's page is just his chat.
  if (!BRAIN_ON && (q.tab || q.scan)) redirect("/app/morgan");
  const brainTab = BRAIN_ON && q.tab === "brain";
  const autoScan = typeof q.scan === "string" ? q.scan.slice(0, 300) : undefined;
  const ctx = await getContext();
  const supabase = await createClient();
  const [sites, site, res] = await Promise.all([
    getWorkspaceSites(),
    getCurrentSite(),
    BRAIN_ON ? supabase.from("business_brain").select(BRAIN_COLS).eq("workspace_id", ctx.workspace.id).order("updated_at", { ascending: false }).limit(BRAIN_MAX_ENTRIES) : Promise.resolve({ data: [], error: null }),
  ]);
  const known = res.data?.length ?? 0;
  const editor = canEdit(ctx.role);
  const chats = brainTab ? [] : await loadChats(supabase, ctx, site?.id ?? null, "caspa");
  const c = CASPA.colors;
  const tab = (on: boolean) => cn("inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold transition", on ? "bg-ink text-on-ink" : "text-ink-2 hover:bg-soft hover:text-ink");

  return (
    <div className="animate-fade-up">
      <header className="relative mb-5 overflow-hidden rounded-[24px] p-5 ring-1 ring-inset ring-accent/10 sm:p-6" style={{ background: `radial-gradient(120% 140% at 0% 0%, ${c.soft}, var(--color-panel, #fff) 65%)` }}>
        <div aria-hidden className="pointer-events-none absolute -end-10 -top-16 size-56 rounded-full bg-accent/15 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          <EmployeeAvatar id="caspa" className="size-20 shrink-0 sm:size-24" />
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-accent">{`${CASPA.name} · ${CASPA.title}`}</p>
            <h1 className="mt-0.5 text-[clamp(1.5rem,3vw,2rem)] font-semibold tracking-[-0.035em]">Ask me anything</h1>
            {BRAIN_ON
              ? <p className="mt-1 max-w-2xl text-[14px] leading-relaxed text-ink-3">I explain anything about Work Office App and your business, get the right teammate on a job, and remember whatever you tell me. Start a message with &ldquo;Remember that&rdquo; and I&apos;ll keep it for the whole team.</p>
              : <p className="mt-1 max-w-2xl text-[14px] leading-relaxed text-ink-3">I explain anything about Work Office App and your business, and get the right teammate on a job.</p>}
          </div>
          {BRAIN_ON && <Link href="/app/morgan?tab=brain" className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-panel px-3 py-1.5 text-[12.5px] font-medium text-ink-2 shadow-card transition hover:text-ink sm:self-center">
            <Brain className="size-4 text-accent" />{known === 0 ? "I don't know anything yet" : known === 1 ? "I know 1 thing" : `I know ${known.toLocaleString("en-GB")} things`}
          </Link>}
        </div>
      </header>

      <nav aria-label="Morgan" className="mb-4 flex flex-wrap gap-1.5">
        <Link href="/app/morgan" aria-current={!brainTab ? "page" : undefined} className={tab(!brainTab)}><MessageCircle className="size-4" />Chat</Link>
        {BRAIN_ON && <Link href="/app/morgan?tab=brain" aria-current={brainTab ? "page" : undefined} className={tab(brainTab)}><Brain className="size-4" />What I know</Link>}
        <Link href="/app/employees" className={tab(false)}><Users className="size-4" />Everyone on the team</Link>
      </nav>

      {brainTab ? (
        res.error ? (
          <Alert tone="warn">What Morgan knows couldn&apos;t be loaded just now. Refresh the page to try again.</Alert>
        ) : (
          <BrainBoard initial={(res.data ?? []) as BrainEntry[]} sites={sites.map((s) => ({ id: s.id, name: s.name }))} currentSiteId={site?.id ?? null} editable={editor} teamUnlocked={hasAiTeam(ctx.plan)} scanUrl={site?.external ?? ""} autoScan={autoScan} />
        )
      ) : (
        <TeamChat member="caspa" messages={chats} unlocked={hasAiTeam(ctx.plan)} canEdit={editor} guest={ctx.isGuest} siteId={site?.id ?? null}
          className="h-[calc(100dvh-22rem)] min-h-[460px]" />
      )}
    </div>
  );
}
