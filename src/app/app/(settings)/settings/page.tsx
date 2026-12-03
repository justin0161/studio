import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui";
import { canManage, getContext } from "@/lib/data";
import { ProfileForm, WorkspaceForm, PasswordForm } from "./SettingsForms";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const ctx = await getContext();
  return (
    <div className="animate-fade-up">
      <PageHeader sub title="Account" description="Your profile, password and workspace." />
      <div className="max-w-2xl space-y-6">
        <Card className="p-6"><p className="text-[15px] font-semibold">Profile</p><ProfileForm name={ctx.profile.full_name ?? ""} email={ctx.email} /></Card>
        <Card className="p-6"><p className="text-[15px] font-semibold">Password</p><PasswordForm /></Card>
        <Card className="p-6"><p className="text-[15px] font-semibold">Workspace</p><WorkspaceForm name={ctx.workspace.name} canEdit={canManage(ctx.role)} /></Card>
      </div>
    </div>
  );
}
