import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui";
import { AppIcon } from "@/components/app/AppIcon";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { normalizeDoc } from "@/lib/site/schema";
import { appById } from "@/lib/apps/catalog";
import { normalizeSeo } from "@/lib/apps/seo";
import { requestOrigin } from "@/lib/apps/public";
import { InstallButton } from "../../InstallButton";
import { SeoApp } from "./SeoApp";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Params = { appId: string; siteId: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const app = appById((await params).appId);
  return { title: app?.name ?? "App" };
}

export default async function InstalledAppPage({ params }: { params: Promise<Params> }) {
  const { appId, siteId } = await params;
  const app = appById(appId);
  if (!app || app.id !== "seo" || !UUID.test(siteId)) notFound();
  const ctx = await getContext();
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("id,name,slug,status,draft,published").eq("id", siteId).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!site) notFound();
  const [{ data: install }, { count: domainCount }] = await Promise.all([
    supabase.from("site_apps").select("enabled,settings,updated_at").eq("site_id", siteId).eq("app_id", app.id).maybeSingle(),
    supabase.from("domains").select("id", { count: "exact", head: true }).eq("site_id", siteId),
  ]);
  const editor = canEdit(ctx.role);

  if (!install) {
    return (
      <div className="animate-fade-up">
        <Link href={`/app/apps/${app.id}`} className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-3.5" />{app.name}</Link>
        <Card className="mx-auto flex max-w-lg flex-col items-center p-10 text-center">
          <AppIcon app={app} size={64} />
          <p className="mt-5 text-[18px] font-semibold tracking-[-0.01em]">{app.name} isn&apos;t on {site.name} yet</p>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-3">{app.tagline}</p>
          <div className="mt-6">{editor ? <InstallButton appId={app.id} siteId={site.id} size="md" label={`Install on ${site.name}`} /> : <p className="text-[13px] text-ink-3">Ask an owner or editor to install it.</p>}</div>
        </Card>
      </div>
    );
  }

  return (
    <SeoApp
      siteId={site.id}
      siteName={site.name}
      doc={normalizeDoc(site.published ?? site.draft)}
      initial={normalizeSeo(install.settings)}
      enabled={install.enabled}
      published={site.status === "published"}
      customDomain={(domainCount ?? 0) > 0}
      liveBase={`${await requestOrigin()}/s/${site.slug}`}
      editable={editor}
    />
  );
}
