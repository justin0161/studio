import { SiteSync } from "@/components/app/SiteSync";
import { redirect } from "next/navigation";
import { getWorkspaceSites, isRemembered } from "@/lib/current-site";

// Editing a website makes it the one the dashboard shows when you go back. The editor isn't
// refreshed, so nothing you're working on is disturbed.
export default async function EditorLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const site = (await getWorkspaceSites()).find((s) => s.id === id);
  // A connected website is edited wherever it was built; its page here is the install guide.
  if (site?.external) redirect(`/app/connect/${id}`);
  const known = Boolean(site);
  const sync = known && !(await isRemembered(id));
  return <>{sync && <SiteSync siteId={id} refresh={false} />}{children}</>;
}
