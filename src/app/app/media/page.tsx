import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Images } from "lucide-react";
import { canEdit, getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { MEDIA_COLS, type SocialPhoto } from "@/lib/social/library";
import { MAX_OWNER_PHOTOS, MAX_OWNER_VIDEOS } from "@/lib/employees/social";
import { MediaSuite } from "@/components/app/media/MediaSuite";

export const metadata: Metadata = { title: "Media suite" };

/** Every photo and video for the website in one place, ready to put on the website or hand to Maxxe. */
export default async function MediaPage() {
  const ctx = await getContext();
  const site = await getCurrentSite();
  if (!site) {
    return (
      <div className="animate-fade-up rounded-[24px] bg-panel px-6 py-14 text-center shadow-card ring-1 ring-line">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent"><Images className="size-5" /></span>
        <p className="mt-4 text-[16px] font-semibold">Make a website first, then keep its photos and videos here</p>
        <Link href="/app/website/new" className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[13.5px] font-semibold text-on-ink">Create a website<ArrowRight className="size-4" /></Link>
      </div>
    );
  }
  const supabase = await createClient();
  const { data } = await supabase.from("social_photos").select(MEDIA_COLS).eq("site_id", site.id).order("created_at", { ascending: false }).limit(500);
  return (
    <MediaSuite
      items={(data ?? []) as SocialPhoto[]}
      siteId={site.id} workspaceId={ctx.workspace.id} siteName={site.name}
      canEdit={canEdit(ctx.role)} external={Boolean(site.external)}
      limits={{ photos: MAX_OWNER_PHOTOS, videos: MAX_OWNER_VIDEOS }} />
  );
}
