import type { Metadata } from "next";
import { Globe, Server, ShieldCheck } from "lucide-react";
import { Alert, Badge, Card, CardHeader, EmptyState, PageHeader, ButtonLink } from "@/components/ui";
import { StatusBadge } from "@/components/app/StatusBadge";
import { canManage, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { DomainForm, RemoveDomainButton } from "./DomainControls";
import { headers } from "next/headers";

export const metadata: Metadata = { title: "Domains & hosting" };

export default async function DomainsPage() {
  const ctx = await getContext();
  const supabase = await createClient();
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const [{ data: sites }, { data: domains }] = await Promise.all([
    supabase.from("sites").select("id,name,slug,status,published_at").eq("workspace_id", ctx.workspace.id).neq("status", "archived").order("name"),
    supabase.from("domains").select("id,site_id,hostname,status,verification_token,created_at").eq("workspace_id", ctx.workspace.id),
  ]);
  const manage = canManage(ctx.role);
  return (
    <div className="animate-fade-up">
      <PageHeader sub title="Domains & hosting" description="Every website is hosted on Studio with HTTPS. Connect your own domain on paid plans." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><Server className="size-5 text-accent" /><p className="mt-3 font-semibold">Managed hosting</p><p className="mt-1 text-sm text-ink-2">Sites are served from a global edge network. No servers to manage.</p></Card>
        <Card className="p-5"><ShieldCheck className="size-5 text-accent" /><p className="mt-3 font-semibold">HTTPS included</p><p className="mt-1 text-sm text-ink-2">Every published address is served securely over HTTPS.</p></Card>
        <Card className="p-5"><Globe className="size-5 text-accent" /><p className="mt-3 font-semibold">Free Studio address</p><p className="mt-1 text-sm text-ink-2">Each website gets its own public link the moment you publish.</p></Card>
      </div>
      {(sites ?? []).length === 0 ? (
        <Card><EmptyState icon={<Globe className="size-5" />} title="No websites yet" description="Create a website to get a free address." action={<ButtonLink href="/app/create">Create a website</ButtonLink>} /></Card>
      ) : (
        <div className="space-y-5">
          {(sites ?? []).map((s) => {
            const siteDomains = (domains ?? []).filter((d) => d.site_id === s.id);
            return (
              <Card key={s.id} id={s.id} className="scroll-mt-6">
                <CardHeader title={s.name} action={<StatusBadge status={s.status} />} />
                <div className="space-y-5 p-5">
                  <div>
                    <p className="text-[13px] font-medium text-ink-2">Free Studio address</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3">
                      <code className="rounded-lg bg-soft px-3 py-1.5 text-sm">{origin}/s/{s.slug}</code>
                      {s.status === "published" ? <><Badge tone="good" dot>Live · HTTPS</Badge><a href={`/s/${s.slug}`} target="_blank" rel="noopener" className="text-sm text-accent hover:underline">Visit</a></> : <Badge tone="warn">Publish the site to activate</Badge>}
                    </div>
                  </div>
                  <div>
                    <p className="text-[13px] font-medium text-ink-2">Custom domains</p>
                    {siteDomains.map((d) => (
                      <div key={d.id} className="mt-2 rounded-xl border border-line p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-medium">{d.hostname}</p>
                          <div className="flex items-center gap-2">
                            <Badge tone={d.status === "active" ? "good" : d.status === "failed" ? "bad" : "warn"}>{d.status === "pending" ? "Waiting for DNS" : d.status}</Badge>
                            {manage && <RemoveDomainButton id={d.id} />}
                          </div>
                        </div>
                        <div className="mt-3 overflow-x-auto rounded-lg bg-soft p-3 text-[13px]">
                          <p className="mb-2 text-ink-2">Add these records at your domain provider (e.g. GoDaddy, 123-reg, Cloudflare):</p>
                          <table className="w-full min-w-[420px] text-left font-mono text-xs">
                            <thead className="text-ink-3"><tr><th className="pb-1 pr-4 font-medium">Type</th><th className="pb-1 pr-4 font-medium">Name</th><th className="pb-1 font-medium">Value</th></tr></thead>
                            <tbody>
                              {d.hostname.split(".").length > 2
                                ? <tr><td className="pr-4">CNAME</td><td className="pr-4">{d.hostname.split(".")[0]}</td><td>cname.vercel-dns.com</td></tr>
                                : <tr><td className="pr-4">A</td><td className="pr-4">@</td><td>76.76.21.21</td></tr>}
                              <tr><td className="pr-4">TXT</td><td className="pr-4">_studio-verify</td><td>{d.verification_token}</td></tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                    {manage ? <DomainForm siteId={s.id} allowed={ctx.plan.custom_domains} planName={ctx.plan.name} /> : siteDomains.length === 0 && <p className="mt-1.5 text-sm text-ink-3">No custom domain connected.</p>}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <Alert tone="warn" className="mt-6">
        <strong>Custom domain routing is not switched on yet.</strong> You can save a domain and see its DNS records, but automatic verification, SSL certificates and routing need the platform owner to connect a Vercel Pro team API token. Until then, domains stay &ldquo;Waiting for DNS&rdquo; and the free Studio address is the live address.
      </Alert>
    </div>
  );
}
