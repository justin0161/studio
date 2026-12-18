import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// Sign-in tokens for social accounts are encrypted before they are stored. The key is the
// SOCIAL_TOKEN_KEY server environment variable (a long random string), never sent to the browser.

function key(): Buffer | null {
  const raw = process.env.SOCIAL_TOKEN_KEY ?? "";
  return raw.length >= 32 ? createHash("sha256").update(raw).digest() : null;
}

/** Whether tokens can be stored safely: without a key, no account can be connected. */
export const canSeal = () => key() !== null;

/** "v1.<iv>.<tag>.<data>", all base64url. */
export function seal(plain: string): string {
  const k = key();
  if (!k) throw new Error("SOCIAL_TOKEN_KEY is not set");
  if (!plain) return "";
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", k, iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), data.toString("base64url")].join(".");
}

/** The token, or "" when it can't be read (wrong key, changed, or empty). */
export function unseal(sealed: string): string {
  const k = key();
  if (!k || !sealed) return "";
  const [v, iv, tag, data] = sealed.split(".");
  if (v !== "v1" || !iv || !tag || !data) return "";
  try {
    const d = createDecipheriv("aes-256-gcm", k, Buffer.from(iv, "base64url"));
    d.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([d.update(Buffer.from(data, "base64url")), d.final()]).toString("utf8");
  } catch { return ""; }
}

/** PKCE: a random verifier and its S256 challenge. */
export function pkce(): { verifier: string; challenge: string } {
  const verifier = randomBytes(32).toString("base64url");
  return { verifier, challenge: createHash("sha256").update(verifier).digest("base64url") };
}
export const randomState = () => randomBytes(18).toString("base64url");
