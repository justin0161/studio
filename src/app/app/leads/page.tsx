import type { Metadata } from "next";
import Link from "next/link";
import { Download, Inbox, Sparkles } from "lucide-react";
import { Alert, Card, EmptyState, PageHeader, buttonClass } from "@/components/ui";
import { canManage, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDateTime } from "@/lib/utils";
import { LeadActions } from "./LeadActions";

export const metadata: Metadata = { title: "Enquiries" };

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ site?: string; filter?: string }> }) {
  const sp = await searchParams;
  const ctx = await getContext();
  const supabase = await createClient();
  const { data: sites } = await supabase.from("sites").select("id,name").eq("workspace_id", ctx.workspace.id).order("name");
  let q = supabase.from("leads").select("id,site_id,name,email,phone,message,page_path,read_at,created_at").eq("workspace_id", ctx.workspace.id).order("created_at", { ascending: false }).limit(500);
  if (sp.site) q = q.eq("site_id", sp.site);
  if (sp.filter === "unread") q = q.is("read_at", null);
  const { data: leads } = await q;
  const siteName = new Map((sites ?? []).map((s) => [s.id, s.name]));
  const qs = (o: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ site: sp.site, filter: sp.filter, ...o }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="animate-fade-up">
      <PageHeader icon={<Inbox />} title="Enquiries" description="Messages people send through the contact forms on your websites."
        actions={<a href={`/app/leads/export${qs({})}`} className={buttonClass("secondary")}><Download className="size-4" />Export CSV</a>} />
      <div className="mb-5 flex flex-wrap gap-2 text-[13px]">
        <div className="flex gap-1 rounded-full bg-soft p-1">
          <Link href={qs({ filter: undefined })} className={cn("rounded-full px-3.5 py-1.5", !sp.filter ? "bg-panel font-medium shadow-sm" : "text-ink-2")}>All</Link>
          <Link href={qs({ filter: "unread" })} className={cn("rounded-full px-3.5 py-1.5", sp.filter === "unread" ? "bg-panel font-medium shadow-sm" : "text-ink-2")}>Unread</Link>
        </div>
        <div className="flex flex-wrap gap-1 rounded-full bg-soft p-1">
          <Link href={qs({ site: undefined })} className={cn("rounded-full px-3.5 py-1.5", !sp.site ? "bg-panel font-medium shadow-sm" : "text-ink-2")}>All websites</Link>
          {(sites ?? []).map((s) => <Link key={s.id} href={qs({ site: s.id })} className={cn("rounded-full px-3.5 py-1.5", sp.site === s.id ? "bg-panel font-medium shadow-sm" : "text-ink-2")}>{s.name}</Link>)}
        </div>
      </div>
      {(leads ?? []).length === 0 ? (
        <Card><EmptyState icon={<Inbox className="size-5" />} title="No enquiries yet" description="Publish a website with a contact form. When visitors send a message, it lands here." /></Card>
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
                  <p className="text-end text-xs text-ink-3">{siteName.get(l.site_id)} · {l.page_path}<br />{formatDateTime(l.created_at)}</p>
                  <LeadActions id={l.id} read={!!l.read_at} canDelete={canManage(ctx.role)} />
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed">{l.message}</p>
              <Link href={`/app/employees/enquiry?lead=${l.id}`} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[13px] font-semibold text-emerald-800 ring-1 ring-emerald-200 transition hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900"><Sparkles className="size-3.5" />Ask Pip to write a reply</Link>
            </Card>
          ))}
        </div>
      )}
      <Alert tone="warn" className="mt-6">Email notifications for new enquiries are not switched on yet. They need an email service (such as Resend) to be connected. For now, new enquiries show here and as a badge in the sidebar.</Alert>
    </div>
  );
}
