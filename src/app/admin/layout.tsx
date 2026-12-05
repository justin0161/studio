import { notFound } from "next/navigation";
import Link from "next/link";
import { getContext } from "@/lib/data";
import { Logo } from "@/components/ui";
import { ThemeScope, ThemeToggle } from "@/components/theme/ThemeToggle";

// Server-side authorisation: non-admins get a 404. Every admin query is also
// protected by Row Level Security / SECURITY DEFINER checks in the database.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getContext();
  if (!ctx.profile.is_admin) notFound();
  return (
    <div className="min-h-dvh">
      <ThemeScope />
      <header className="border-b border-line bg-panel">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-8">
          <Link href="/app"><Logo /></Link>
          <span className="rounded-md bg-ink px-2 py-0.5 text-xs font-medium text-on-ink">Admin</span>
          <ThemeToggle className="ms-auto" />
          <Link href="/app" className="text-sm text-ink-2 hover:text-ink">Back to dashboard</Link>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}
