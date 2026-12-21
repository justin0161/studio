import type { Metadata } from "next";
import { StudioHub } from "@/components/studio/StudioHub";
import { replicateReady } from "@/lib/ai/replicate";

export const metadata: Metadata = { title: "AI Studio" };

export default function StudioPage() {
  return <StudioHub mediaReady={replicateReady()} />;
}
