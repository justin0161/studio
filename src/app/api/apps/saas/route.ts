import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { readVisitorRequest, str, fail, busy, UUID } from "@/lib/http/public-api";
import { EMAIL_RE } from "@/lib/apps/collections";

// The SaaS Kit's visitor actions: join the waitlist, check your place, vote on the roadmap, suggest an idea.
export async function POST(req: Request) {
  const r = await readVisitorRequest(req);
  if ("res" in r) return r.res;
  if ("bot" in r) return NextResponse.json({ ok: true });
  const { body: b, site } = r;
  const s = site.apps.saas;
  if (!s) return fail("This isn't available right now.", 404);
  const supabase = await createClient();
  const limited = (e: { message: string }) => (e.message.includes("RATE_LIMIT") ? busy("Lots of people are doing this right now. Please try again shortly.") : fail("Something went wrong. Please try again.", 500));

  switch (b.action) {
    case "join": {
      if (!s.waitlist.on) return fail("The waitlist is closed.", 404);
      const email = str(b.email, 254);
      if (!EMAIL_RE.test(email)) return fail("Please enter a valid email.");
      const ref = str(b.ref, 8);
      const { data, error } = await supabase.rpc("join_waitlist", { p_site: site.id, p_email: email, p_name: str(b.name, 200), p_ref: /^[a-z0-9]{8}$/.test(ref) ? ref : "" });
      if (error) return limited(error);
      const d = (data ?? {}) as Record<string, unknown>;
      if (d.error) return fail(d.error === "details" ? "Please enter a valid email." : "The waitlist is closed.", d.error === "details" ? 400 : 404);
      return NextResponse.json(d);
    }
    case "status": {
      const code = str(b.code, 8);
      if (!/^[a-z0-9]{8}$/.test(code)) return fail("Invalid request");
      const { data, error } = await supabase.rpc("waitlist_status", { p_site: site.id, p_code: code });
      if (error) return limited(error);
      return data ? NextResponse.json(data) : fail("Not found", 404);
    }
    case "vote": {
      if (!s.roadmap.on) return fail("The roadmap isn't available.", 404);
      const item = str(b.item, 36), voter = str(b.voter, 36);
      if (!UUID.test(item) || !UUID.test(voter)) return fail("Invalid request");
      const { data, error } = await supabase.rpc("vote_roadmap", { p_site: site.id, p_item: item, p_voter: voter });
      if (error) return limited(error);
      const d = (data ?? {}) as Record<string, unknown>;
      return d.error ? fail("This idea is no longer on the roadmap.", 404) : NextResponse.json(d);
    }
    case "idea": {
      if (!s.roadmap.on || !s.roadmap.ideas) return fail("Ideas aren't being taken right now.", 404);
      const title = str(b.title, 120), email = str(b.email, 254);
      if (!title) return fail("Please describe your idea in a few words.");
      if (email && !EMAIL_RE.test(email)) return fail("Please enter a valid email, or leave it empty.");
      const { data, error } = await supabase.rpc("suggest_idea", { p_site: site.id, p_title: title, p_body: str(b.body, 1000), p_email: email });
      if (error) return limited(error);
      return data === "ok" ? NextResponse.json({ ok: true }) : fail(data === "closed" ? "Ideas aren't being taken right now." : "Please describe your idea in a few words.");
    }
  }
  return fail("Invalid request");
}
