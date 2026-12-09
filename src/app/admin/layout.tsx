import { ThemeScope } from "@/components/theme/ThemeToggle";

// Each part of /admin checks access itself: the main admin area needs a platform admin account
// ((panel)/layout.tsx); the admin page (command/) opens with its own password or an admin account.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <ThemeScope />
      {children}
    </div>
  );
}
