import { redirect } from "next/navigation";

/** The editor now lives inside the dashboard; old links still work. */
export default async function OldEditor({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string") q.set(k, v);
  redirect(`/app/edit/${encodeURIComponent(id)}${q.size ? `?${q}` : ""}`);
}
