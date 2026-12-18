import { redirect } from "next/navigation";

/** The business brain is what Ghozio knows: it lives on Ghozio's page now. */
export default async function BrainPage({ searchParams }: { searchParams: Promise<{ scan?: string | string[] }> }) {
  const { scan } = await searchParams;
  redirect(typeof scan === "string" ? `/app/ghozio?tab=brain&scan=${encodeURIComponent(scan.slice(0, 300))}#scan` : "/app/ghozio?tab=brain");
}
