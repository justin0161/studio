import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { siteAddress, siteHref } from "@/lib/domains";
import { siteHost } from "@/lib/connect";
import { LiveView } from "./LiveView";

export const metadata: Metadata = { title: "Website" };

/** Your website, as big as it gets: exactly what visitors see online (or will see, before it's live). */
export default async function WebsiteView() {
  const site = await getCurrentSite();
  if (!site) redirect("/app");
  const supabase = await createClient();
  const { data: domains } = await supabase.from("domains").select("hostname,status").eq("site_id", site.id);
  const domain = (domains ?? []).find((d) => d.status === "active");
  const live = site.status === "published";
  const ext = site.external;
  return (
    <LiveView
      name={site.name}
      live={live}
      external={ext}
      address={ext ? siteHost(ext) : domain?.hostname ?? siteAddress(site.slug)}
      // Shown inside the dashboard, so it's always loaded from this address (the same page visitors get).
      frame={ext ? null : live ? `/s/${site.slug}` : `/preview/${site.id}`}
      open={ext ?? (domain ? `https://${domain.hostname}` : live ? siteHref(site.slug) : `/preview/${site.id}`)}
      editHref={ext ? `/app/connect/${site.id}` : `/app/edit/${site.id}`}
      photo={site.look.photo ?? null}
    />
  );
}
