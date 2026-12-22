import { BRAIN_ON } from "@/lib/features";
import { redirect } from "next/navigation";

/** The business brain is what Morgan knows: it lives on Morgan's page now. */
export default async function BrainPage({ searchParams }: { searchParams: Promise<{ scan?: string | string[] }> }) {
  const { scan } = await searchParams;
  if (!BRAIN_ON) redirect("/app/morgan");
  redirect(typeof scan === "string" ? `/app/morgan?tab=brain&scan=${encodeURIComponent(scan.slice(0, 300))}#scan` : "/app/morgan?tab=brain");
}
