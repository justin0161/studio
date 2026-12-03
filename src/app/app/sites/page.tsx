import { redirect } from "next/navigation";

// Websites now live on the home screen. Keep this address working for old links.
export default async function SitesPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  redirect(view === "archived" ? "/app?view=archived" : "/app");
}
