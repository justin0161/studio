import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";

function csv(v: unknown) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // prevent spreadsheet formula injection
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  const ctx = await getContext();
  const supabase = await createClient();
  const url = new URL(req.url);
  let q = supabase.from("leads").select("created_at,name,email,phone,message,page_path,read_at,sites(name)").eq("workspace_id", ctx.workspace.id).order("created_at", { ascending: false }).limit(10000);
  // The website the dashboard is showing.
  const site = await getCurrentSite();
  q = q.eq("site_id", site?.id ?? "00000000-0000-0000-0000-000000000000");
  if (url.searchParams.get("filter") === "unread") q = q.is("read_at", null);
  const { data } = await q;
  const header = ["Date", "Website", "Name", "Email", "Phone", "Message", "Page", "Read"];
  const lines = (data ?? []).map((l) => [l.created_at, (l.sites as unknown as { name: string } | null)?.name, l.name, l.email, l.phone, l.message, l.page_path, l.read_at ? "yes" : "no"].map(csv).join(","));
  return new Response([header.join(","), ...lines].join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="studio-leads-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
}
