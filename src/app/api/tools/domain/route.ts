import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/http/origin";
import { toolAllowed } from "@/lib/http/tool-limit";
import { createClient } from "@/lib/supabase/server";
import { isAllowedSiteName } from "@/lib/domains";
import { checkableDomain, type DomainStatus } from "@/lib/tools/domains";

export const maxDuration = 30;

/**
 * Free domain name checker. Looks each domain up in its registry's public RDAP service
 * (found through IANA's official bootstrap list). A "not found" answer means the domain is
 * probably unregistered; anything unexpected is reported as unknown, never as available.
 */

const BOOTSTRAP = "https://data.iana.org/rdap/dns.json";
let servers: { at: number; map: Map<string, string> } | null = null;

async function rdapServers(): Promise<Map<string, string>> {
  if (servers && Date.now() - servers.at < 24 * 3600_000) return servers.map;
  const res = await fetch(BOOTSTRAP, { signal: AbortSignal.timeout(8000), headers: { accept: "application/json" } });
  if (!res.ok) throw new Error("bootstrap");
  const json = (await res.json()) as { services?: [string[], string[]][] };
  const map = new Map<string, string>();
  for (const [tlds, urls] of json.services ?? []) {
    const url = urls.find((u) => u.startsWith("https://"));
    if (!url) continue;
    for (const t of tlds) map.set(t.toLowerCase(), url.endsWith("/") ? url : url + "/");
  }
  servers = { at: Date.now(), map };
  return map;
}

async function lookup(map: Map<string, string>, domain: string): Promise<DomainStatus> {
  const tld = domain.split(".").pop() ?? "";
  const base = map.get(tld);
  if (!base) return "unknown";
  try {
    const res = await fetch(`${base}domain/${encodeURIComponent(domain)}`, {
      signal: AbortSignal.timeout(7000),
      headers: { accept: "application/rdap+json, application/json" },
      redirect: "follow",
      cache: "no-store",
    });
    if (res.status === 404) return "available";
    if (res.ok) {
      const j = (await res.json().catch(() => null)) as { objectClassName?: string; ldhName?: string } | null;
      return j && (j.objectClassName === "domain" || j.ldhName) ? "taken" : "unknown";
    }
    return "unknown";
  } catch {
    return "unknown";
  }
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  let body: { domains?: unknown; caspa?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const domains = [...new Set((Array.isArray(body.domains) ? body.domains : []).map((d) => String(d).toLowerCase().trim()))].filter(checkableDomain).slice(0, 16);
  if (!domains.length) return NextResponse.json({ error: "Type a name to check." }, { status: 400 });
  if (!(await toolAllowed(req, "domain", 80, 20000))) {
    return NextResponse.json({ error: "You've checked a lot of names today. Please try again tomorrow, or check with any domain registrar." }, { status: 429 });
  }

  let caspa: boolean | null = null;
  const name = typeof body.caspa === "string" ? body.caspa.toLowerCase() : "";
  if (name && !isAllowedSiteName(name)) caspa = false;
  else if (name) {
    try {
      const supabase = await createClient();
      const { data } = await supabase.rpc("site_name_free", { p_name: name });
      caspa = typeof data === "boolean" ? data : null;
    } catch { caspa = null; }
  }

  let map: Map<string, string>;
  try { map = await rdapServers(); }
  catch { return NextResponse.json({ results: domains.map((domain) => ({ domain, status: "unknown" })), caspa }); }
  const results = await Promise.all(domains.map(async (domain) => ({ domain, status: await lookup(map, domain) })));
  return NextResponse.json({ results, caspa });
}
