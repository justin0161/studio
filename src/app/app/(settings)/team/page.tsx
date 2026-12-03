import type { Metadata } from "next";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { canManage, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { InviteForm, MemberControls, RevokeInvite } from "./TeamControls";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const ctx = await getContext();
  const supabase = await createClient();
  const manage = canManage(ctx.role);
  const [{ data: members }, { data: invites }] = await Promise.all([
    supabase.from("workspace_members").select("user_id,role,created_at,profiles:user_id(full_name,email)").eq("workspace_id", ctx.workspace.id).order("created_at"),
    manage ? supabase.from("workspace_invitations").select("id,email,role,token,created_at,expires_at").eq("workspace_id", ctx.workspace.id).is("accepted_at", null).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
  ]);
  type M = { user_id: string; role: string; created_at: string; profiles: { full_name: string | null; email: string | null } | null };
  return (
    <div className="animate-fade-up">
      <PageHeader sub title="Team" description={`People who can access ${ctx.workspace.name}. The ${ctx.plan.name} plan includes ${ctx.plan.team_members} member${ctx.plan.team_members === 1 ? "" : "s"}.`} />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Members" />
          <ul className="divide-y divide-line">
            {((members ?? []) as unknown as M[]).map((m) => (
              <li key={m.user_id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <span className="flex size-9 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-ink">{(m.profiles?.full_name || m.profiles?.email || "?").charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{m.profiles?.full_name || "Member"} {m.user_id === ctx.userId && <span className="text-ink-3">(you)</span>}</p>
                  <p className="truncate text-xs text-ink-3">{m.profiles?.email} · joined {formatDate(m.created_at)}</p>
                </div>
                {manage && m.role !== "owner" && m.user_id !== ctx.userId ? <MemberControls userId={m.user_id} role={m.role} /> : <Badge tone={m.role === "owner" ? "accent" : "neutral"} className="capitalize">{m.role}</Badge>}
              </li>
            ))}
          </ul>
        </Card>
        <div className="space-y-6">
          {manage ? (
            <Card className="p-5">
              <p className="text-[15px] font-semibold">Invite someone</p>
              <p className="mt-1 text-sm text-ink-3">Share the invite link with them. They sign in (or sign up) with the same email address to join.</p>
              <InviteForm />
            </Card>
          ) : (
            <Card className="p-5 text-sm text-ink-2">Only owners and admins can invite people.</Card>
          )}
          {manage && (invites ?? []).length > 0 && (
            <Card>
              <CardHeader title="Pending invitations" />
              <ul className="divide-y divide-line">
                {(invites ?? []).map((i) => (
                  <li key={i.id} className="px-5 py-3 text-sm">
                    <div className="flex items-center justify-between gap-2"><span className="truncate font-medium">{i.email}</span><Badge className="capitalize">{i.role}</Badge></div>
                    <div className="mt-1 flex items-center justify-between text-xs text-ink-3"><span>Expires {formatDate(i.expires_at)}</span><RevokeInvite id={i.id} token={i.token} /></div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card className="p-5 text-[13px] text-ink-2">
            <p className="font-semibold text-ink">Roles</p>
            <ul className="mt-2 space-y-1.5">
              <li><strong>Owner</strong>: everything, including deleting the workspace.</li>
              <li><strong>Admin</strong>: manage websites, domains and team.</li>
              <li><strong>Editor</strong>: create, edit and publish websites.</li>
              <li><strong>Viewer</strong>: view websites, analytics and leads only.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
