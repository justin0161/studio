import { SiteSync } from "@/components/app/SiteSync";
import { getWorkspaceSites, isRemembered } from "@/lib/current-site";

// Opening a website's page by its address makes it the website the dashboard shows.
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const known = (await getWorkspaceSites()).some((s) => s.id === siteId);
  const sync = known && !(await isRemembered(siteId));
  return <>{sync && <SiteSync siteId={siteId} />}{children}</>;
}
