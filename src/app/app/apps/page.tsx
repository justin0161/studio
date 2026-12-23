import type { Metadata } from "next";
import { getCurrentSite } from "@/lib/current-site";
import Link from "next/link";
import { Blocks } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { AppIcon } from "@/components/app/AppIcon";
import { AppThumb } from "@/components/app/AppThumb";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { APPS, type AppDef } from "@/lib/apps/catalog";
import { GetPill } from "@/components/app/AppStoreBits";


export const metadata: Metadata = { title: "Apps" };

export default async function AppStorePage() {
  const ctx = await getContext();
  const supabase = await createClient();
  // Apps are added to one website at a time: the one picked in the switcher.
  const site = await getCurrentSite();
  const { data: installs } = await supabase.from("site_apps").select("app_id,site_id,enabled").eq("workspace_id", ctx.workspace.id).eq("site_id", site?.id ?? "00000000-0000-0000-0000-000000000000");
  const installedOn = (appId: string) => (installs ?? []).filter((i) => i.app_id === appId).length;
  // An app already on this website opens straight to its dashboard.
  const open = (appId: string) => (site && installedOn(appId) ? `/app/apps/${appId}/${site.id}` : `/app/apps/${appId}`);
  const grow = APPS.filter((a) => a.category !== "build");

  const types = APPS.filter((a) => a.category === "build");
  const on = APPS.filter((a) => installedOn(a.id) > 0);

  return (
    <div className="animate-fade-up">
      <PageHeader icon={<Blocks />} title="Apps" eyebrow={site ? `For ${site.name}` : undefined}
        description="Add extra features to your website in one tap. Switch any of them off whenever you like." />

      {on.length > 0 && (
        <Section title="On your website" note={`${on.length} on`}>
          {on.map((a) => <AppCard key={a.id} app={a} href={open(a.id)} open />)}
        </Section>
      )}

      <Section title="Grow your business" note={`${grow.length} apps`}>
        {grow.filter((a) => !installedOn(a.id)).map((a) => <AppCard key={a.id} app={a} href={open(a.id)} open={false} />)}
      </Section>

      <Section title="Website types" note="Turn your website into something more">
        {types.filter((a) => !installedOn(a.id)).map((a) => <AppCard key={a.id} app={a} href={open(a.id)} open={false} />)}
      </Section>
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-[1.05rem] font-bold tracking-[-0.015em] sm:text-[1.15rem]">{title}</h2>
        {note && <p className="text-[13px] text-ink-3">{note}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">{children}</div>
    </section>
  );
}

/** One app: its icon, name and what it does, with Get (or Open when it's on). */
function AppCard({ app, href, open }: { app: AppDef; href: string; open: boolean }) {
  return (
    <Link href={href} className="group flex flex-col overflow-hidden rounded-[20px] bg-panel shadow-card ring-1 ring-line transition duration-200 hover:-translate-y-0.5 hover:shadow-lift active:scale-[.99] sm:rounded-[22px]">
      <AppThumb app={app} className="aspect-[16/9]" />
      <div className="flex flex-1 flex-col gap-2 p-3 sm:flex-row sm:items-start sm:gap-3 sm:p-4">
        <span className="hidden sm:block"><AppIcon app={app} size={38} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold leading-snug tracking-[-0.01em] sm:text-[15px]">{app.name}</p>
          <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-ink-3 sm:text-[13px] sm:leading-relaxed">{app.tagline}</p>
        </div>
        <GetPill open={open} className="mt-auto self-start sm:mt-0.5 sm:shrink-0" />
      </div>
    </Link>
  );
}



