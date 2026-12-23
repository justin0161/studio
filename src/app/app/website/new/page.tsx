import { leaveIfHasWebsite } from "@/lib/one-website";
import type { Metadata } from "next";
import { canEdit, getContext } from "@/lib/data";
import { MaxxeStart } from "@/components/app/website/MaxxeStart";

export const metadata: Metadata = { title: "New website" };

/** The New website button: start one yourself, from a theme or from scratch (Maxxe can make one from the chat). */
export default async function NewWebsitePage() {
  await leaveIfHasWebsite();
  const ctx = await getContext();
  const firstName = ctx.isGuest ? "" : (ctx.profile.full_name ?? "").split(" ")[0];
  return <MaxxeStart firstName={firstName} canCreate={canEdit(ctx.role)} manual />;
}
