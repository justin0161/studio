import type { SiteDoc } from "@/lib/site/schema";

/** Handover links carry a 48-character hex secret (only its hash is stored). */
export const HANDOVER_TOKEN_RE = /^[0-9a-f]{48}$/;

export type HandoverSummary = {
  id: string;
  status: "pending" | "accepted" | "cancelled" | "expired";
  clientEmail: string;
  clientName: string | null;
  message: string | null;
  expiresAt: string;
  fromName: string;
  workspaceName: string;
  site: { id: string; name: string; slug: string; status: string; doc: SiteDoc };
  fromWorkspaceId: string;
  files: string[];
  emailMatches: boolean | null;
};

/**
 * A file path inside a workspace's folder, as found in a website's content or storage.
 * Returns the decoded path, or null for anything that could step outside the folder.
 */
export function safeAssetPath(raw: string): string | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 300) return null;
  let path: string;
  try { path = decodeURIComponent(raw); } catch { return null; }
  if (path.startsWith("/") || path.includes("\\") || path.split("/").some((part) => part === "" || part === "." || part === "..")) return null;
  if (!/^[\w .()@+,=-]+(\/[\w .()@+,=-]+)*$/.test(path)) return null;
  return path;
}

/** "jo@example.com" → "j•@example.com" style hint, so a link that is forwarded doesn't reveal the full address. */
export function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!domain) return email;
  return `${user.slice(0, 1)}${"•".repeat(Math.max(1, Math.min(6, user.length - 1)))}@${domain}`;
}
