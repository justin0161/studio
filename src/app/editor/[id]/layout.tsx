import { SiteSync } from "@/components/app/SiteSync";
import { getWorkspaceSites, isRemembered } from "@/lib/current-site";

// Editing a website makes it the one the dashboard shows when you go back. The editor isn't
// refreshed, so nothing you're working on is disturbed.
export default async function EditorLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const known = (await getWorkspaceSites()).some((s) => s.id === id);
  const sync = known && !(await isRemembered(id));
  return <>{sync && <SiteSync siteId={id} refresh={false} />}{children}</>;
}
