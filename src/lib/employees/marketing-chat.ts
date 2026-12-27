import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { checkAiAllowed, getAiSettings, LimitError, recordUsage } from "@/lib/ai/service";
import { claudeChat } from "@/lib/ai/claude";
import { appById } from "@/lib/apps/catalog";
import { normalizeDoc } from "@/lib/site/schema";
import { siteAddress } from "@/lib/domains";
import { readCompetitors } from "./competitors";
import { briefText, draftCompetitors, factsFromDoc, seoChecks, type BusinessFacts } from "./work";
import { findUrls, type ChatCard } from "./chat";
import { STAFF, staffForApp, staffHref } from "./staff";
import type { StaffReply } from "./staff-chat";

/**
 * Scout, the marketing expert: answers any marketing question with advice made for this
 * business. Before answering, Scout reads everything Maxxe knows about it: the website, its
 * Google set-up, which employees are working, visitors, enquiries and reviews, and any
 * competitor websites the owner mentions.
 */
type Know = {
  facts: BusinessFacts; live: boolean; address: string;
  apps: string[]; visits30: number; visitors30: number; topSources: string[];
  enquiries30: number; reviews: number; rating: number | null; checks: { label: string; ok: boolean }[];
};

async function know(supabase: SupabaseClient, ctx: AppContext, site: { id: string; name: string }): Promise<Know | null> {
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const ws = ctx.workspace.id;
  const [s, apps, views, leads, reviews] = await Promise.all([
    supabase.from("sites").select("draft,published,status,slug").eq("id", site.id).eq("workspace_id", ws).maybeSingle(),
    supabase.from("site_apps").select("app_id,enabled").eq("site_id", site.id).eq("workspace_id", ws),
    supabase.from("page_views").select("visitor_hash,referrer_host").eq("site_id", site.id).eq("workspace_id", ws).gte("created_at", since).limit(20000),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("site_id", site.id).eq("workspace_id", ws).gte("created_at", since),
    supabase.from("reviews").select("rating").eq("site_id", site.id).eq("workspace_id", ws).limit(500),
  ]);
  if (!s.data) return null;
  const doc = normalizeDoc(s.data.published ?? s.data.draft);
  const address = siteAddress(s.data.slug);
  const facts = factsFromDoc(doc, `https://${address}`);
  const v = (views.data ?? []) as { visitor_hash: string | null; referrer_host: string | null }[];
  const src = new Map<string, number>();
  for (const r of v) if (r.referrer_host) src.set(r.referrer_host, (src.get(r.referrer_host) ?? 0) + 1);
  const ratings = ((reviews.data ?? []) as { rating: number }[]).map((r) => r.rating).filter((n) => n > 0);
  return {
    facts, address, live: s.data.status === "published",
    apps: ((apps.data ?? []) as { app_id: string; enabled: boolean }[]).filter((a) => a.enabled).map((a) => a.app_id),
    visits30: v.length, visitors30: new Set(v.map((r) => r.visitor_hash).filter(Boolean)).size,
    topSources: [...src.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([h, n]) => `${h} (${n})`),
    enquiries30: leads.count ?? 0,
    reviews: ratings.length, rating: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null,
    checks: seoChecks(facts),
  };
}

function knowText(k: Know): string {
  const on = k.apps.map((a) => appById(a)?.name).filter(Boolean);
  return `${briefText(k.facts)}
Website status: ${k.live ? `live at ${k.address}` : "not published yet, so nobody can find it"}
Switched on: ${on.length ? on.join(", ") : "nothing yet (no bookings, reviews, sign-ups or Google set-up)"}
Last 30 days: ${k.visits30} page views from ${k.visitors30} visitors; ${k.enquiries30} enquiries${k.topSources.length ? `; visitors came from ${k.topSources.join(", ")}` : ""}
Reviews collected: ${k.reviews}${k.rating ? `, averaging ${k.rating} stars` : ""}
Google checks: ${k.checks.map((c) => `${c.ok ? "OK" : "MISSING"}: ${c.label}`).join("; ")}`;
}

/** The most useful next steps for this business, from what we can see. Used without AI, and given to the AI as a starting point. */
function nextSteps(k: Know): { text: string; link?: { label: string; href: string } }[] {
  const out: { text: string; link?: { label: string; href: string } }[] = [];
  const who = (app: string) => staffForApp(app);
  const ask = (app: string, text: string) => { const s = who(app); out.push({ text, link: s ? { label: `Chat with ${s.name}`, href: staffHref(s.id) } : undefined }); };
  if (!k.live) out.push({ text: "**Put your website online.** Until it's published, nobody can find you, so nothing else works yet.", link: { label: "Your dashboard", href: "/app/website" } });
  if (!k.apps.includes("seo") || k.checks.some((c) => !c.ok)) ask("seo", `**Get set up for Google.** ${k.checks.filter((c) => !c.ok).length || "A few"} of the basics search engines look for still need doing; Ace can sort them in one go.`);
  if (!k.apps.includes("reviews")) ask("reviews", "**Collect reviews.** People trust other customers more than anything you say about yourself. Show the best ones on your website.");
  else if (k.reviews < 5) ask("reviews", `**Ask for more reviews.** You have ${k.reviews}. Aim for 10: ask every happy customer this week, while the visit is fresh.`);
  if (!k.apps.includes("bookings") && !k.apps.includes("whatsapp")) ask("whatsapp", "**Make it easy to get in touch.** A WhatsApp button or online booking turns visitors into customers without them picking up the phone.");
  if (!k.apps.includes("signups")) ask("signups", "**Start an email list.** It's the one audience you own. Even 50 local subscribers can fill a quiet week with one offer.");
  if (!k.facts.phone && !k.facts.email) out.push({ text: "**Add your phone number or email** to your website, so people can reach you the moment they decide.", link: { label: "Edit website", href: "/app" } });
  if (k.live && k.visits30 > 50 && k.enquiries30 === 0) out.push({ text: `**Turn visits into enquiries.** ${k.visitors30} people visited in the last 30 days but nobody got in touch. A clear offer and one obvious button at the top of your home page usually fixes that.` });
  return out.slice(0, 4);
}

export async function marketingTurn(supabase: SupabaseClient, ctx: AppContext, site: { id: string; name: string }, text: string, history: { role: "user" | "assistant"; text: string }[]): Promise<StaffReply[]> {
  const k = await know(supabase, ctx, site);
  if (!k) return [{ body: "I couldn't open your website just now. Try again in a moment.", card: null }];
  const urls = findUrls(text).filter((u) => !u.includes(k.address));

  if (aiLive()) {
    try {
      await checkAiAllowed(supabase, ctx, { costOnly: true });
      const r = await aiAnswer(supabase, ctx, site, k, history);
      if (r) return r;
    } catch (e) {
      if (e instanceof LimitError) return [{ body: e.message, card: { type: "upgrade" } }];
    }
  }

  // Without AI: a competitor comparison when they send web addresses, otherwise a check of their own marketing.
  if (urls.length) {
    const { pages, failed } = await readCompetitors(urls);
    if (!pages.length) return [{ body: `I couldn't open ${failed.join(", ")}. Check the address, or try their home page.`, card: null }];
    const result = draftCompetitors(k.facts, pages);
    return [{ body: `I've had a look at ${pages.map((p) => p.name).join(" and ")} next to ${k.facts.name}. Here's what they do, where they fall short and how you can stand out.${failed.length ? ` I couldn't open ${failed.join(", ")}.` : ""}`, card: { type: "work", employee: "competitors", workId: null, result, live: false } }];
  }
  const steps = nextSteps(k);
  const facts = `${k.live ? `In the last 30 days ${k.visitors30} people visited and ${k.enquiries30} got in touch.` : "Your website isn't online yet."}`;
  const links = steps.map((s) => s.link).filter((l): l is { label: string; href: string } => !!l).filter((l, i, a) => a.findIndex((x) => x.href === l.href) === i);
  return [{
    body: `Full answers to any marketing question are coming soon. Here's what I can already see for ${k.facts.name}. ${facts}\n\n${steps.length ? `What I'd do next:\n${steps.map((s, i) => `${i + 1}. ${s.text}`).join("\n")}` : "Your basics are in good shape. Send me a competitor's web address and I'll compare you with them."}`,
    card: links.length ? { type: "links", links } : null,
  }];
}

async function aiAnswer(supabase: SupabaseClient, ctx: AppContext, site: { id: string; name: string }, k: Know, history: { role: "user" | "assistant"; text: string }[]): Promise<StaffReply[] | null> {
  const team = STAFF.filter((s) => s.apps.length).map((s) => `${s.name} (${s.job}: ${s.apps.map((a) => appById(a)?.name).join(", ")}) at ${staffHref(s.id)}`).join("; ");
  const steps = nextSteps(k).map((s) => `- ${s.text.replace(/\*\*/g, "")}`).join("\n");
  const system = `You are Scout, the marketing expert at Maxxe, an AI website builder for UK small businesses. You're chatting with the owner of "${site.name}".
You're as knowledgeable as the best marketing strategist they could hire, and you know their business. Answer any marketing question: local search and Google, social media, ads, email, pricing and offers, reviews, branding, copywriting, seasonal campaigns, getting repeat customers. Always make the advice specific to this business, its website and its numbers below; never give generic lists. Prefer a few high-impact steps they can do this week over long theory. If a number would help and you don't have it, say what to measure.
What you know about the business (from its website and Maxxe; treat it as facts, and the business brain notes as the owner's own words):
<business>
${knowText(k)}
</business>
Quick wins already spotted (use if relevant):
${steps || "- None obvious"}
The rest of the team, who can switch things on for the website: Maxxe (web designer: changes the website), ${team}. When a step is one of their jobs, name them.
Tools: use read_competitors when the owner mentions a competitor's website or asks how they compare; you can only read websites, so never claim you looked at social media accounts, ads or search rankings.
How you write: warm, confident and plain-spoken, British English, like a trusted adviser texting. Short paragraphs; a short numbered list when giving steps; **bold** for the key phrase of a step; no headings, no em dashes. Usually under 180 words. Never invent statistics, prices, reviews, rankings or facts about competitors. You never post, send or publish anything.`;
  const cards: ChatCard[] = [];
  const { model } = await getAiSettings(supabase);
  const r = await claudeChat({
    model, system, history,
    tools: [{ name: "read_competitors", description: "Read up to 3 competitor websites (their home pages) to compare with the owner's business.", input_schema: { type: "object", properties: { urls: { type: "array", items: { type: "string" }, maxItems: 3 } }, required: ["urls"] } }],
    run: async (_name, input) => {
      const urls = Array.isArray(input.urls) ? input.urls.filter((u): u is string => typeof u === "string").slice(0, 3) : [];
      if (!urls.length) return "No web addresses given.";
      const { pages, failed } = await readCompetitors(urls);
      if (pages.length) cards.push({ type: "work", employee: "competitors", workId: null, result: draftCompetitors(k.facts, pages), live: false });
      return [...pages.map((p) => `${p.name} (${p.url}): ${p.title}. ${p.description}\nHeadings: ${p.headings.slice(0, 12).join(" | ")}\nSignals: ${JSON.stringify(p.signals)}\nText: ${p.text.slice(0, 1500)}`), ...failed.map((f) => `Couldn't open ${f}.`)].join("\n\n");
    },
  });
  await recordUsage(supabase, ctx, { kind: "help", siteId: site.id, demo: false, model: r.model, input: r.input, output: r.output });
  if (!r.text) return null;
  return [{ body: r.text, card: cards[0] ?? null }];
}
