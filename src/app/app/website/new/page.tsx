import type { Metadata } from "next";
import { canEdit, getContext } from "@/lib/data";
import { MaxxeStart } from "@/components/app/website/MaxxeStart";

export const metadata: Metadata = { title: "New website" };

/** Start a new website with Maxxe: made by Maxxe, from a theme, or from scratch. */
export default async function NewWebsitePage() {
  const ctx = await getContext();
  const firstName = ctx.isGuest ? "" : (ctx.profile.full_name ?? "").split(" ")[0];
  return <MaxxeStart firstName={firstName} canCreate={canEdit(ctx.role)} />;
}
