// Announcement Bar: one line across the top of every page, for news, offers or opening changes.
const text = (v: unknown, max: number, d = "") => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : d);

export type AnnouncementSettings = {
  text: string;
  /** Optional button: where it goes (a page on the website like /contact, or a full https link). */
  linkLabel: string;
  linkUrl: string;
  /** "brand": the website's main colour. "dark": near black. "soft": a pale tint. */
  tone: "brand" | "dark" | "soft";
  /** Visitors can close it (it stays closed for them until the message changes). */
  dismissible: boolean;
  /** Last day to show it (YYYY-MM-DD), or "" to keep showing it. */
  until: string;
};

export const defaultAnnouncement = (): AnnouncementSettings => ({
  text: "New this month: book online in under a minute.",
  linkLabel: "",
  linkUrl: "",
  tone: "brand",
  dismissible: true,
  until: "",
});

/** Only links that are safe to put on a website: a page path, or http(s). */
export function cleanLink(raw: string): string {
  const v = raw.trim();
  if (/^\/(?!\/)[\w\-/#?=&.%]*$/.test(v)) return v.slice(0, 200);
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString().slice(0, 500) : "";
  } catch { return ""; }
}

export function normalizeAnnouncement(raw: unknown): AnnouncementSettings {
  const d = defaultAnnouncement();
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const linkUrl = cleanLink(text(o.linkUrl, 500));
  const until = text(o.until, 10);
  return {
    text: text(o.text, 160, d.text),
    linkLabel: linkUrl ? text(o.linkLabel, 30) : "",
    linkUrl,
    tone: o.tone === "dark" || o.tone === "soft" ? o.tone : "brand",
    dismissible: typeof o.dismissible === "boolean" ? o.dismissible : d.dismissible,
    until: /^\d{4}-\d{2}-\d{2}$/.test(until) ? until : "",
  };
}

/** Whether the bar shows today (it has words, and its last day hasn't passed). `today` is YYYY-MM-DD. */
export const announcementShowing = (s: AnnouncementSettings, today: string) => Boolean(s.text) && (!s.until || today <= s.until);
