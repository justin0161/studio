"use server";

import { revalidatePath } from "next/cache";
import { getWorkspaceSites, rememberSite } from "@/lib/current-site";

/** Switches the dashboard to another website in this workspace. */
export async function switchSite(siteId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (typeof siteId !== "string") return { ok: false, error: "Choose a website." };
  const sites = await getWorkspaceSites();
  if (!sites.some((s) => s.id === siteId)) return { ok: false, error: "That website isn't in this workspace." };
  await rememberSite(siteId);
  revalidatePath("/app", "layout");
  return { ok: true };
}
