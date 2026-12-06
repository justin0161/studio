import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { readVisitorRequest, str, fail, busy, UUID } from "@/lib/http/public-api";
import { EMAIL_RE, webUrl, type CollectionApp } from "@/lib/apps/collections";
import { loadAppItems } from "@/lib/apps/public";

// Viewing requests for properties and applications for jobs. Both arrive as enquiries (leads)
// tagged with the item they're about, so they show in Enquiries, Contacts and the app.
export async function POST(req: Request) {
  const r = await readVisitorRequest(req);
  if ("res" in r) return r.res;
  if ("bot" in r) return NextResponse.json({ ok: true });
  const { body: b, site } = r;
  const app: CollectionApp | null = b.app === "properties" ? "properties" : b.app === "jobs" ? "jobs" : null;
  if (!app || !site.apps[app]) return fail("This isn't available right now.", 404);
  const itemId = str(b.item, 36);
  if (!UUID.test(itemId)) return fail("Invalid request");
  const item = (await loadAppItems(site.slug, app)).find((i) => i.id === itemId);
  if (!item) return fail(app === "jobs" ? "This job is no longer open." : "This property is no longer listed.", 404);
  const title = typeof item.data.title === "string" ? item.data.title : "";
  const name = str(b.name, 200), email = str(b.email, 254), phone = str(b.phone, 50), message = str(b.message, 4000);
  if (!name || !EMAIL_RE.test(email)) return fail("Please enter your name and a valid email.");

  const data: Record<string, unknown> = { app, item_id: item.id, title, kind: item.kind };
  let text: string;
  if (app === "jobs") {
    const cv = webUrl(b.cv), linkedin = webUrl(b.linkedin);
    if (!cv && !linkedin && message.length < 20) return fail("Please add a link to your CV or LinkedIn, or tell us a little about yourself.");
    if (cv) data.cv = cv;
    if (linkedin) data.linkedin = linkedin;
    text = [`Application: ${title}`, cv && `CV: ${cv}`, linkedin && `LinkedIn: ${linkedin}`, message].filter(Boolean).join("\n\n");
  } else {
    const kind = b.type === "valuation" ? "valuation" : b.type === "question" ? "question" : "viewing";
    const when = str(b.when, 200);
    data.request = kind;
    if (when) data.when = when;
    const label = { viewing: "Viewing request", question: "Question", valuation: "Valuation request" }[kind];
    text = [`${label}: ${title}`, when && `Preferred times: ${when}`, message].filter(Boolean).join("\n\n");
  }
  const supabase = await createClient();
  const path = `/${app === "jobs" ? "careers" : "properties"}/${item.slug}`;
  const { data: ok, error } = await supabase.rpc("submit_lead", { p_site: site.id, p_path: path, p_name: name, p_email: email, p_phone: phone, p_message: text.slice(0, 5000), p_data: data });
  if (error) return error.message.includes("RATE_LIMIT") ? busy("Too many messages right now. Please try again shortly.") : fail("Couldn't send. Please try again.", 500);
  if (!ok) return fail("This website isn't accepting messages.", 404);
  return NextResponse.json({ ok: true });
}
