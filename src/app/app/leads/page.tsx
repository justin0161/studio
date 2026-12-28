import { InboxIc } from "@/components/app/NavIcons";
import type { Metadata } from "next";
import { TEAM_ON } from "@/lib/features";
import Link from "next/link";
import { Download, Inbox, Sparkles } from "lucide-react";
import { Card, EmptyState, PageHeader, buttonClass } from "@/components/ui";
import { canEdit, canManage, getContext } from "@/lib/data";
import { LeadDelivery } from "./LeadDelivery";
import { isDelivery } from "@/lib/mail/lead-email";
import { leadEmailReady } from "@/lib/mail/deliver-lead";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDateTime } from "@/lib/utils";
import { LeadActions } from "./LeadActions";
import { getCurrentSite } from "@/lib/current-site";

export const metadata: Metadata = { title: "Enquiries" };

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const sp = await searchParams;
  const ctx = await getContext();
  const supabase = await createClient();
  // Only the website picked in the switcher.
  const site = await getCurrentSite();
  let q = supabase.from("leads").select("id,site_id,name,email,phone,message,page_path,read_at,created_at").eq("workspace_id", ctx.workspace.id).eq("site_id", site?.id ?? "00000000-0000-0000-0000-000000000000").order("created_at", { ascending: false }).limit(500);
  if (sp.filter === "unread") q = q.is("read_at", null);
  const [{ data: leads }, { data: delivery }] = await Promise.all([
    q,
    site ? supabase.from("lead_settings").select("delivery,email").eq("site_id", site.id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const qs = (o: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ filter: sp.filter, ...o }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="animate-fade-up">
      <PageHeader icon={<InboxIc />} title="Enquiries" description={site ? `Messages people send through the contact form on ${site.name}.` : "Messages people send through the contact form on your website."}
        actions={<a href={`/app/leads/export${qs({})}`} className={buttonClass("secondary")}><Download className="size-4" />Export CSV</a>} />
      {site && (
        <LeadDelivery siteId={site.id} initial={isDelivery(delivery?.delivery) ? delivery.delivery : "dashboard"} initialEmail={delivery?.email ?? ctx.email}
          ready={leadEmailReady()} canEdit={canEdit(ctx.role)} />
      )}
      <div className="mb-5 flex flex-wrap gap-2 text-[13px]">
        <div className="flex gap-1 rounded-full bg-soft p-1">
          <Link href={qs({ filter: undefined })} className={cn("rounded-full px-3.5 py-1.5", !sp.filter ? "bg-panel font-medium shadow-sm" : "text-ink-2")}>All</Link>
          <Link href={qs({ filter: "unread" })} className={cn("rounded-full px-3.5 py-1.5", sp.filter === "unread" ? "bg-panel font-medium shadow-sm" : "text-ink-2")}>Unread</Link>
        </div>
      </div>
      {(leads ?? []).length === 0 ? (
        <Card><EmptyState icon={<Inbox className="size-5" />} title="No enquiries yet" description={sp.filter === "unread" ? "You're all caught up." : "When visitors send a message through your website's contact form, it lands here."} /></Card>
      ) : (
        <div className="space-y-3">
          {(leads ?? []).map((l) => (
            <Card key={l.id} className={cn("p-5", !l.read_at && "border-accent/25 bg-accent-soft/20")}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{!l.read_at && <span className="me-2 inline-block size-2 rounded-full bg-accent align-middle" />}{l.name}</p>
                  <p className="mt-0.5 text-sm text-ink-2">
                    <a href={`mailto:${l.email}`} className="text-accent hover:underline">{l.email}</a>
                    {l.phone && <> · <a href={`tel:${l.phone}`} className="hover:underline">{l.phone}</a></>}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-end text-xs text-ink-3">{l.page_path}<br />{formatDateTime(l.created_at)}</p>
                  <LeadActions id={l.id} read={!!l.read_at} canDelete={canManage(ctx.role)} />
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed">{l.message}</p>
              {TEAM_ON && <Link href={`/app/employees/enquiry?lead=${l.id}`} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[13px] font-semibold text-emerald-800 ring-1 ring-emerald-200 transition hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900"><Sparkles className="size-3.5" />Ask Pip to write a reply</Link>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
