import { NO_WORKSPACES } from "@/lib/features";
import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui";
import { canManage, getContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { LanguageButton } from "@/i18n/LanguagePicker";
import { ProfileForm, WorkspaceForm, PasswordForm } from "./SettingsForms";
import { PhotoForm } from "./PhotoForm";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const ctx = await getContext();
  return (
    <div className="animate-fade-up">
      <PageHeader sub title="Account" description={NO_WORKSPACES ? "Your photo, profile, language and password." : "Your photo, profile, language, password and business name."} />
      <div className="max-w-2xl space-y-6">
        <Card id="photo" className="scroll-mt-24 p-6"><p className="text-[15px] font-semibold">Profile photo</p><PhotoForm userId={ctx.userId} name={ctx.profile.full_name || ctx.email} photo={ctx.profile.avatar_url} guest={ctx.isGuest} /></Card>
        <Card className="p-6"><p className="text-[15px] font-semibold">Profile</p><ProfileForm name={ctx.profile.full_name ?? ""} email={ctx.email} /></Card>
        <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <p className="text-[15px] font-semibold">Language</p>
            <p className="mt-1 text-sm text-ink-3">Maxxe&apos;s menus, buttons and help in your language. Saved on this device.</p>
          </div>
          <LanguageButton variant="pill" ai={aiLive()} />
        </Card>
        <Card className="p-6"><p className="text-[15px] font-semibold">Password</p><PasswordForm /></Card>
        {!NO_WORKSPACES && <Card className="p-6"><p className="text-[15px] font-semibold">Workspace</p><WorkspaceForm name={ctx.workspace.name} canEdit={canManage(ctx.role)} /></Card>}
      </div>
    </div>
  );
}
