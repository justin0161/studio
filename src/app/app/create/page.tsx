import type { Metadata } from "next";
import { getContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { CreateWizard } from "./CreateWizard";
import { ShowcaseBackdrop } from "@/components/app/Showcase";

export const metadata: Metadata = { title: "Create with AI" };

export default async function CreatePage({ searchParams }: { searchParams: Promise<{ mode?: string; prompt?: string }> }) {
  const { mode, prompt } = await searchParams;
  const ctx = await getContext();
  return <CreateWizard initialMode={mode === "url" || mode === "image" ? mode : "prompt"} live={aiLive()} initialPrompt={typeof prompt === "string" ? prompt.slice(0, 4000) : ""} backdrop={<ShowcaseBackdrop />} workspaceId={ctx.workspace.id} />;
}
