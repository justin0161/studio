import "server-only";
import { createAdminClient, hasAdminKey } from "@/lib/supabase/admin";
import { mailReady, sendMail } from "@/lib/mail/send";
import { isDelivery, leadEmail, sendsEmail } from "@/lib/mail/lead-email";

/** Whether contact-form messages can be emailed: the email service and the server key are both set. */
export const leadEmailReady = () => mailReady() && hasAdminKey();

/**
 * After a visitor's message is saved, emails it to the owner if they asked for that.
 * The owner's address is read with the server key, so the public form never sees it.
 * With "email only", the saved copy is marked read so the inbox doesn't show it as new.
 */
export async function deliverLead(siteId: string, lead: { name: string; email: string; phone: string; message: string; path: string }, inbox: string) {
  if (!leadEmailReady()) return;
  const admin = createAdminClient();
  const { data: s } = await admin.from("lead_settings").select("delivery,email").eq("site_id", siteId).maybeSingle();
  if (!s || !isDelivery(s.delivery) || !sendsEmail(s.delivery) || !s.email) return;
  const { data: site } = await admin.from("sites").select("name").eq("id", siteId).maybeSingle();
  const mail = leadEmail({ site: site?.name ?? "your website", ...lead, inbox });
  const sent = await sendMail({ to: s.email, ...mail });
  if (sent.ok && s.delivery === "email") {
    await admin.from("leads").update({ read_at: new Date().toISOString() }).eq("site_id", siteId).eq("email", lead.email).is("read_at", null).gte("created_at", new Date(Date.now() - 120_000).toISOString());
  }
}
