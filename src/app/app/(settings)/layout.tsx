import { SettingsIc } from "@/components/app/NavIcons";

import { PageHeader } from "@/components/ui";
import { SettingsTabs } from "./SettingsTabs";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <PageHeader title="Settings" description="Your account and your plan." icon={<SettingsIc />} />
      <SettingsTabs />
      {children}
    </div>
  );
}
