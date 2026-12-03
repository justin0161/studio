import { Settings } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { SettingsTabs } from "./SettingsTabs";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <PageHeader title="Settings" description="Your account, the people you work with and your plan." icon={<Settings />} />
      <SettingsTabs />
      {children}
    </div>
  );
}
