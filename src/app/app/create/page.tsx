import { leaveIfHasWebsite } from "@/lib/one-website";
import type { Metadata } from "next";
import { getContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { CreateWizard } from "./CreateWizard";
import { ShowcaseBackdrop } from "@/components/app/Showcase";
import { appById } from "@/lib/apps/catalog";

export const metadata: Metadata = { title: "Create with AI" };

export default async function CreatePage({ searchParams }: { searchParams: Promise<{ mode?: string; prompt?: string; app?: string; url?: string }> }) {
  await leaveIfHasWebsite();
  const { mode, prompt, app: appId, url } = await searchParams;
  // From an app's "Create a new … website" button: start the description off and add the app afterwards.
  const app = typeof appId === "string" ? appById(appId) : undefined;
  const starter = app?.starter?.prompt ?? "";
  const ctx = await getContext();
  return <CreateWizard initialMode={mode === "url" || mode === "image" ? mode : "prompt"} live={aiLive()} initialPrompt={typeof prompt === "string" ? prompt.slice(0, 4000) : ""} initialUrl={typeof url === "string" ? url.slice(0, 300) : ""} starter={starter} app={app?.starter ? { id: app.id, name: app.name } : null} backdrop={<ShowcaseBackdrop />} workspaceId={ctx.workspace.id} />;
}
