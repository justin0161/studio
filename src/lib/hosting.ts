// Values a custom domain must point at. These are Vercel's standard targets;
// routing on them only works once the platform owner has added the domain to
// the Vercel project (explained on the Domains tab).
export const DNS_TARGET_A = "76.76.21.21";
export const DNS_TARGET_CNAME = "cname.vercel-dns.com";

export function dnsRecordsFor(hostname: string, token: string) {
  const sub = hostname.split(".").length > 2;
  return [
    sub
      ? { type: "CNAME" as const, name: hostname.split(".")[0], value: DNS_TARGET_CNAME }
      : { type: "A" as const, name: "@", value: DNS_TARGET_A },
    { type: "TXT" as const, name: "_studio-verify", value: token },
  ];
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
