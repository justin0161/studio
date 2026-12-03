import { SettingsTabs } from "./SettingsTabs";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <h1 className="mb-6 text-[2rem] font-semibold tracking-[-0.03em] sm:text-[2.4rem]">Settings</h1>
      <SettingsTabs />
      {children}
    </div>
  );
}
