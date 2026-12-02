import "server-only";
import dns from "node:dns";
import net from "node:net";
import ipaddr from "ipaddr.js";
import { Agent, fetch as undiciFetch } from "undici";

// SSRF-hardened fetch for importing customer websites.
// - only http/https on standard ports, no credentials in URLs
// - every DNS answer is checked at connect time (blocks DNS rebinding), so the
//   socket can only ever reach a public unicast address
// - redirects are followed manually and each hop is re-validated
// - response size, content type and total time are capped

export class ImportError extends Error {}

const BLOCKED_HOSTS = /(^|\.)(localhost|local|internal|intranet|lan|home|corp|localdomain)$/i;

export function isPublicAddress(address: string): boolean {
  if (!ipaddr.isValid(address)) return false;
  let ip = ipaddr.parse(address);
  if (ip.kind() === "ipv6" && (ip as ipaddr.IPv6).isIPv4MappedAddress()) ip = (ip as ipaddr.IPv6).toIPv4Address();
  return ip.range() === "unicast";
}

export function validateUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : "https://" + raw.trim());
  } catch {
    throw new ImportError("That doesn't look like a valid web address.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new ImportError("Only http and https addresses can be imported.");
  if (url.username || url.password) throw new ImportError("Addresses containing usernames or passwords aren't allowed.");
  if (url.port && url.port !== "80" && url.port !== "443") throw new ImportError("Only standard web ports can be imported.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (BLOCKED_HOSTS.test(host) || !host.includes(".") && !net.isIP(host)) throw new ImportError("That address isn't publicly accessible.");
  if (net.isIP(host) && !isPublicAddress(host)) throw new ImportError("That address isn't publicly accessible.");
  return url;
}

type LookupCb = (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void;

function safeLookup(hostname: string, options: dns.LookupOptions, callback: LookupCb) {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = addresses as dns.LookupAddress[];
    const bad = list.find((a) => !isPublicAddress(a.address));
    if (!list.length || bad) {
      const e = new Error("Blocked non-public address") as NodeJS.ErrnoException;
      e.code = "EBLOCKED";
      return callback(e, "", 4);
    }
    if (options.all) return callback(null, list);
    callback(null, list[0].address, list[0].family);
  });
}

const agent = new Agent({
  connect: { lookup: safeLookup as never, timeout: 8000 },
  headersTimeout: 10000,
  bodyTimeout: 10000,
});

export type FetchedPage = { url: string; html: string; status: number };

export async function safeFetchHtml(raw: string, { maxBytes = 2_000_000, maxRedirects = 5 } = {}): Promise<FetchedPage> {
  let url = validateUrl(raw);
  const deadline = AbortSignal.timeout(15000);
  for (let hop = 0; hop <= maxRedirects; hop++) {
    let res;
    try {
      res = await undiciFetch(url, {
        dispatcher: agent,
        redirect: "manual",
        signal: deadline,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; StudioSiteImporter/1.0)",
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "accept-language": "en-GB,en;q=0.9",
        },
      });
    } catch (e) {
      const msg = String((e as { cause?: { code?: string } })?.cause?.code ?? (e as Error).message);
      if (msg.includes("EBLOCKED")) throw new ImportError("That address isn't publicly accessible.");
      if (msg.includes("ENOTFOUND")) throw new ImportError("We couldn't find that website. Check the address and try again.");
      throw new ImportError("We couldn't reach that website. It may be offline or blocking automated visits.");
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      await res.body?.cancel();
      if (!loc) throw new ImportError("The website returned an invalid redirect.");
      url = validateUrl(new URL(loc, url).toString());
      continue;
    }
    if (res.status >= 400) {
      await res.body?.cancel();
      throw new ImportError(`The website responded with an error (${res.status}).`);
    }
    const type = res.headers.get("content-type") ?? "";
    if (!/text\/html|application\/xhtml/i.test(type)) {
      await res.body?.cancel();
      throw new ImportError("That address doesn't return a web page.");
    }
    const reader = res.body?.getReader();
    if (!reader) throw new ImportError("Empty response.");
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) { await reader.cancel(); break; }
      chunks.push(value);
    }
    const html = new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(chunks));
    return { url: url.toString(), html, status: res.status };
  }
  throw new ImportError("Too many redirects.");
}
