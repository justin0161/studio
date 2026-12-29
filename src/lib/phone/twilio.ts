import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { hasAdminKey } from "@/lib/supabase/admin";

// Dot's phone line runs on Twilio. The keys live only in the server's environment settings:
//   TWILIO_ACCOUNT_SID   the account ID (starts AC...)
//   TWILIO_AUTH_TOKEN    the account's secret, also used to check every webhook is really from Twilio
//   TWILIO_ADDRESS_SID   optional: the business address Twilio holds, needed for UK numbers
//   TWILIO_BUNDLE_SID    optional: the approved regulatory bundle for UK numbers
// Nothing here ever reaches a browser.

const env = (k: string) => (process.env[k] ?? "").trim();
const sid = () => env("TWILIO_ACCOUNT_SID");
const token = () => env("TWILIO_AUTH_TOKEN");

/** Phone lines can be handed out: Twilio's keys are set, and the server key for the webhooks. */
export const phoneReady = () => /^AC[0-9a-f]{32}$/i.test(sid()) && token().length >= 32 && hasAdminKey();

/** Is this request really from Twilio? Checks the X-Twilio-Signature header against the full URL and the posted fields. */
export function validTwilioRequest(url: string, params: Record<string, string>, signature: string | null): boolean {
  if (!signature || !token()) return false;
  const data = url + Object.keys(params).sort().map((k) => k + params[k]).join("");
  const expected = createHmac("sha1", token()).update(Buffer.from(data, "utf-8")).digest("base64");
  const a = Buffer.from(expected), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function api(path: string, init: { method?: string; form?: Record<string, string> } = {}) {
  const body = init.form ? new URLSearchParams(init.form).toString() : undefined;
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid()}${path}`, {
    method: init.method ?? (body ? "POST" : "GET"),
    headers: { Authorization: `Basic ${Buffer.from(`${sid()}:${token()}`).toString("base64")}`, ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body,
    signal: AbortSignal.timeout(10_000),
  });
  const json = res.status === 204 ? {} : await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json: json as Record<string, unknown> };
}

/** Sends one text. Returns the message ID, or null if it didn't go. */
export async function sendSms(from: string, to: string, body: string): Promise<string | null> {
  if (!phoneReady()) return null;
  const r = await api("/Messages.json", { form: { From: from, To: to, Body: body } }).catch(() => null);
  return r?.ok ? String(r.json.sid ?? "") || null : null;
}

/** Buys a UK mobile number that can text and take calls, pointed at our webhooks. */
export async function buyUkNumber(voiceUrl: string, smsUrl: string): Promise<{ ok: true; number: string; sid: string } | { ok: false; error: string }> {
  if (!phoneReady()) return { ok: false, error: "Phone lines aren't switched on yet." };
  const found = await api("/AvailablePhoneNumbers/GB/Mobile.json?SmsEnabled=true&VoiceEnabled=true&PageSize=1").catch(() => null);
  const list = (found?.json.available_phone_numbers as { phone_number: string }[] | undefined) ?? [];
  if (!list.length) return { ok: false, error: "No UK numbers are free right now. Please try again in a few minutes." };
  const form: Record<string, string> = { PhoneNumber: list[0].phone_number, VoiceUrl: voiceUrl, VoiceMethod: "POST", SmsUrl: smsUrl, SmsMethod: "POST", FriendlyName: "Maxxe Dot" };
  if (env("TWILIO_ADDRESS_SID")) form.AddressSid = env("TWILIO_ADDRESS_SID");
  if (env("TWILIO_BUNDLE_SID")) form.BundleSid = env("TWILIO_BUNDLE_SID");
  const bought = await api("/IncomingPhoneNumbers.json", { form }).catch(() => null);
  if (!bought?.ok) return { ok: false, error: "We couldn't set up a number just now. Please try again, or contact us if it keeps happening." };
  return { ok: true, number: String(bought.json.phone_number), sid: String(bought.json.sid) };
}

/** Gives a number back when the owner disconnects. */
export async function releaseNumber(numberSid: string): Promise<boolean> {
  if (!phoneReady() || !numberSid) return false;
  const r = await api(`/IncomingPhoneNumbers/${encodeURIComponent(numberSid)}.json`, { method: "DELETE" }).catch(() => null);
  return !!r?.ok;
}
