"use server";

import { ADMIN_PAGE_OPEN, adminPageAccess } from "@/lib/admin/page-access";
import { buildReport, normaliseFacebook, type ProspectReport } from "@/lib/admin/prospect";
import { normaliseScanUrl, pickPages, type PageRead } from "@/lib/brain-scan";
import { readPage } from "@/lib/import/read-page";
import { ImportError, safeFetchHtml } from "@/lib/import/safe-fetch";

/** Whoever can open the admin page can make prospect reports. */
export async function prospectAccess(): Promise<boolean> {
  if (ADMIN_PAGE_OPEN) return true;
  return (await adminPageAccess()).ok;
}

/**
 * Reads a business's public website (the home page and up to four key pages) through the
 * SSRF-safe fetcher and checks it. Facebook pages aren't read: Facebook blocks automated
 * reading, so we only check that the website links to the page we were given.
 */
export async function scanProspect(input: { url: string; facebook: string }): Promise<{ ok: true; report: ProspectReport } | { ok: false; error: string }> {
  if (!(await prospectAccess())) return { ok: false, error: "Open the admin page first." };
  const url = normaliseScanUrl(String(input?.url ?? ""));
  if (!url) return { ok: false, error: "Type the business's web address, like theirbusiness.co.uk" };
  const fbRaw = String(input?.facebook ?? "").trim();
  if (fbRaw && !normaliseFacebook(fbRaw)) return { ok: false, error: "That doesn't look like a Facebook page address. It should start with facebook.com/" };

  let home: PageRead, html: string, ms: number;
  try {
    const t0 = performance.now();
    const page = await safeFetchHtml(url, { maxBytes: 1_500_000 });
    ms = performance.now() - t0;
    if (page.status >= 400) return { ok: false, error: `That website answered with an error (${page.status}). Check the address and try again.` };
    html = page.html;
    home = readPage(page.html, page.url);
  } catch (e) {
    return { ok: false, error: e instanceof ImportError ? e.message : "We couldn't open that website. Check the address and that it's online, then try again." };
  }
  if (home.locked) return { ok: false, error: "That website asks for a password, so there's nothing public to check." };
  const more = await Promise.allSettled(pickPages(home.url, home.links).map(async (u) => {
    const page = await safeFetchHtml(u, { maxBytes: 1_000_000, maxRedirects: 3 });
    return { read: readPage(page.html, page.url), html: page.html, ok: page.status < 400 };
  }));
  const extra = more.flatMap((r) => (r.status === "fulfilled" && r.value.ok && r.value.read.blocks.length && !r.value.read.locked ? [r.value] : []));
  if (home.blocks.length < 2 && extra.length === 0) {
    return { ok: false, error: "We opened the website but found almost no words to read. It may only show its text after it loads, so a report wouldn't be fair." };
  }
  const report = buildReport({ pages: [home, ...extra.map((x) => x.read)], html, more: extra.map((x) => x.html), facebook: fbRaw, ms, today: new Date() });
  return { ok: true, report };
}
