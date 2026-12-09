import { notFound } from "next/navigation";
import { getContext } from "@/lib/data";
import { ThemeScope } from "@/components/theme/ThemeToggle";

// Server-side authorisation for every admin page: signed-out visitors go to the login page
// (from getContext) and anyone who isn't a platform admin gets a 404. Every admin query is also
// protected by Row Level Security / SECURITY DEFINER checks in the database.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getContext();
  if (!ctx.profile.is_admin) notFound();
  return (
    <div className="min-h-dvh">
      <ThemeScope />
      {children}
    </div>
  );
}
