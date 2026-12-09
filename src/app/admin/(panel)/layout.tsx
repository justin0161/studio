import Link from "next/link";
import { notFound } from "next/navigation";
import { getContext } from "@/lib/data";
import { Radar } from "lucide-react";
import { Logo } from "@/components/ui";
import { marketingHref } from "@/lib/domains";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

// Server-side authorisation: signed-out visitors go to the login page (from getContext) and anyone who
// isn't a platform admin gets a 404. Every admin query is also protected by Row Level Security.
export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getContext();
  if (!ctx.profile.is_admin) notFound();
  return (
    <>
      <header className="border-b border-line bg-panel">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-8">
          <Link href="/app"><Logo /></Link>
          <span className="rounded-md bg-ink px-2 py-0.5 text-xs font-medium text-on-ink">Admin</span>
          <a href={marketingHref("/admin/command")} className="ms-auto inline-flex items-center gap-1.5 rounded-lg bg-[#06121f] px-3 py-1.5 text-[13px] font-semibold text-[#7fe7ff] ring-1 ring-[#38e1ff]/30 transition hover:ring-[#38e1ff]/70"><Radar className="size-4" />Admin page</a>
          <ThemeToggle />
          <Link href="/app" className="text-sm text-ink-2 hover:text-ink">Back to dashboard</Link>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">{children}</main>
    </>
  );
}
