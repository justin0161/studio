import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert, PageHeader } from "@/components/ui";
import { adminPanelAccess } from "@/lib/admin/page-access";
import { replicateReady } from "@/lib/ai/replicate";
import { hasAdminKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { CASPA, TEAM } from "@/lib/employees/roster";
import { cleanPortraits, PORTRAIT_LOOKS } from "@/lib/employees/portraits";
import { PortraitMaker } from "@/components/admin/PortraitMaker";

export const metadata: Metadata = { title: "Team portraits" };
export const dynamic = "force-dynamic";
// Making a portrait can take up to a minute.
export const maxDuration = 120;

export default async function PortraitsPage() {
  const access = await adminPanelAccess();
  if (!access) notFound();
  if (!access.admin) {
    return (
      <>
        <PageHeader title="Team portraits" />
        <Alert>Only platform admins can see this page.</Alert>
      </>
    );
  }
  const supabase = await createClient();
  const portraits = cleanPortraits((await supabase.rpc("team_portraits")).data);
  const ready = replicateReady() && hasAdminKey();
  const members = [CASPA, ...TEAM].map((m) => ({ id: m.id, name: m.name, title: m.title, color: m.colors.rim, look: PORTRAIT_LOOKS[m.id], photo: portraits[m.id] ?? null }));
  return (
    <>
      <PageHeader title="Team portraits" description="Give each teammate a realistic photo. Everyone using the app sees it in place of the 3D character. Until a teammate has a photo, the character stays." actions={<Link href="/admin/setup" className="text-sm text-ink-2 hover:text-ink">Launch setup</Link>} />
      {!ready && <div className="mb-6"><Alert>Making photos needs REPLICATE_API_TOKEN and SUPABASE_SERVICE_ROLE_KEY in Vercel. See Launch setup.</Alert></div>}
      <PortraitMaker members={members} ready={ready} />
    </>
  );
}
