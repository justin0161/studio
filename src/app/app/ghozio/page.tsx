import { redirect } from "next/navigation";

/** The manager's page moved to /app/morgan when he was renamed; old links still work. */
export default async function OldManagerPage({ searchParams }: { searchParams: Promise<{ tab?: string; scan?: string | string[] }> }) {
  const { tab, scan } = await searchParams;
  const q = new URLSearchParams();
  if (tab === "brain") q.set("tab", "brain");
  if (typeof scan === "string") q.set("scan", scan.slice(0, 300));
  redirect(`/app/morgan${q.size ? `?${q}` : ""}`);
}
