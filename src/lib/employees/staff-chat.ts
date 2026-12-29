import "server-only";
import { WANTS_CHAT } from "@/lib/apps/site-chat";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AppContext } from "@/lib/data";
import { aiLive } from "@/lib/config";
import { checkAiAllowed, getAiSettings, LimitError, recordUsage } from "@/lib/ai/service";
import { claudeChat } from "@/lib/ai/claude";
import { appById } from "@/lib/apps/catalog";
import { installApp, saveAppSettings } from "@/app/actions/apps";
import { STAFF, staffForApp, staffHref, type Staff } from "./staff";
import type { ChatCard } from "./chat";
import { marketingTurn } from "./marketing-chat";
import { normalizeDoc } from "@/lib/site/schema";
import { normalizePopups } from "@/lib/apps/popups";
import { defaultChat } from "@/lib/apps/site-chat";
import { factsFromDoc } from "./work";
import { approvalLines, checkReception, cleanPhone, cleanSettings, customerText, draftReception, isOpenAt } from "./reception";
import { receptionPrompt } from "./prompts";
import { phoneReady } from "@/lib/phone/twilio";
import { claudeTask } from "@/lib/ai/claude";
import { asksSizes, makePost, wantsSocialDesign } from "@/lib/social/maker";
import { PLATFORM_NAMES, platformsIn, sizesFor, type SizePlatform } from "@/lib/social/sizes";

type Site = { id: string; name: string } | null;
export type StaffReply = { body: string; card: ChatCard | null };
/** A built-in employee, or one the owner made (their id is "c_<uuid>"). */
export type StaffLike = Omit<Staff, "id"> & { id: string; personality?: string };

/** Words that point at each app. */
const APP_WORDS: Record<string, RegExp> = {
  bookings: /\b(book|booking|bookings|appointments?|diary|slots?)\b/,
  events: /\b(events?|tickets?|workshops?|classes)\b/,
  reviews: /\b(reviews?|testimonials?|stars?|feedback)\b/,
  seo: /\b(google|seo|search|found|ranking|rank)\b/,
  qr: /\b(qr|qr codes?|flyers?)\b/,
  signups: /\b(sign[- ]?ups?|subscribers?|newsletter|mailing list|email list|signed up)\b/,
  contacts: /\b(contacts?|customers list|crm)\b/,
  jobs: /\b(jobs?|hiring|hire|vacanc(y|ies)|careers?|applications?)\b/,
  whatsapp: /\b(whatsapp|greeting|chat button)\b/,
  announcement: /\b(announcements?|announce|banner|announcement bar|top bar)\b/,
  directory: /\b(directory|directories|listings? of businesses)\b/,
  popups: /\b(pop[- ]?ups?|lead magnets?|exit intent|capture leads?|more leads)\b/,
  quotes: /\b(quotes?|quoting|estimates?|deposits?|prices? for)\b/,
  properties: /\b(propert(y|ies)|flats?|houses?|homes?|rent|rentals?|lettings?)\b/,
};
const DO_IT = /\b(switch on|turn on|add|set up|setup|start|make|create|post|list|put|install|enable)\b/;
const HELP = /\b(what can you do|what do you do|help|who are you)\b/;

export function appsIn(t: string) {
  return Object.keys(APP_WORDS).filter((id) => APP_WORDS[id].test(t));
}

async function installed(supabase: SupabaseClient, siteId: string, apps: string[]) {
  const { data } = await supabase.from("site_apps").select("app_id,enabled").eq("site_id", siteId).in("app_id", apps);
  return new Map(((data ?? []) as { app_id: string; enabled: boolean }[]).map((r) => [r.app_id, r.enabled]));
}

const openLink = (appId: string, siteId: string) => ({ label: `Open ${appById(appId)?.name ?? "it"}`, href: `/app/apps/${appId}/${siteId}` });

async function switchOn(appId: string, site: { id: string; name: string }): Promise<StaffReply> {
  const app = appById(appId)!;
  const r = await installApp(appId, site.id);
  if (!r.ok) return { body: r.error, card: null };
  return { body: `Done! ${app.name} is switched on for ${site.name}. I've set it up from what your website already says. Open it to check it over or change anything.`, card: { type: "links", links: [openLink(appId, site.id)] } };
}


/** Switches on the website chat (installing Popups first if needed), or explains it if it's on. */
async function poppyChatTurn(supabase: SupabaseClient, site: { id: string; name: string }, t: string): Promise<StaffReply[]> {
  const href = `/app/apps/popups/${site.id}`;
  const card: ChatCard = { type: "links", links: [{ label: "Set up the chat", href }] };
  const ask = /\b(how|what|does|can|will|explain)\b/.test(t) && !DO_IT.test(t);
  let { data: row } = await supabase.from("site_apps").select("settings,enabled").eq("site_id", site.id).eq("app_id", "popups").maybeSingle();
  if (ask) {
    return [{ body: "I can put a chat on your website that answers visitors' questions for you. It reads every page of your site, plus anything you teach me, and only answers from that. If it doesn't know something, it says so and lets them leave their details, which land in your Enquiries. You can try it out before it goes live.", card }];
  }
  if (!row?.enabled) {
    const r = await installApp("popups", site.id);
    if (!r.ok) return [{ body: r.error, card: null }];
    ({ data: row } = await supabase.from("site_apps").select("settings,enabled").eq("site_id", site.id).eq("app_id", "popups").maybeSingle());
  }
  const settings = normalizePopups(row?.settings);
  const was = settings.chat.on;
  if (!was) {
    const { data: siteRow } = await supabase.from("sites").select("draft").eq("id", site.id).maybeSingle();
    const brand = normalizeDoc(siteRow?.draft).brand.name || site.name;
    const raw = row?.settings && typeof row.settings === "object" && "chat" in (row.settings as object);
    settings.chat = { ...(raw ? settings.chat : defaultChat(brand)), on: true };
    const saved = await saveAppSettings("popups", site.id, settings);
    if (!saved.ok) return [{ body: "I couldn't switch the chat on just now. Open the chat settings and turn it on there.", card }];
  }
  return [{
    body: `${was ? "Your website chat is already on." : "Done! Your website chat is switched on."} It's read your whole website, so it can already answer questions about what you do, your prices and how to reach you.\n\nTo make it even better, add the things your website doesn't say, like parking or how people can pay. Try it out on the same screen. Anything it can't answer comes to your Enquiries.`,
    card,
  }];
}

/** One message to an AI employee, and their replies. Free on every plan, like the apps. */
export async function staffTurn(supabase: SupabaseClient, ctx: AppContext, site: Site, s: StaffLike, text: string, history: { role: "user" | "assistant"; text: string }[]): Promise<StaffReply[]> {
  if (!site) return [{ body: `I work on your website, so let's make that first. Maxxe can build it in about a minute, then come back and I'll get started.`, card: { type: "links", links: [{ label: "Make my website with Maxxe", href: "/app?new=1" }] } }];
  // Scout runs no app: an expert to ask anything, who knows the business.
  if (!s.apps.length) return marketingTurn(supabase, ctx, site, text, history);
  const t = text.toLowerCase();
  // Ziggy designs social media posts at each platform's exact size.
  if (s.id === "ziggy") {
    const social = await ziggyTurn(supabase, ctx, site, text);
    if (social) return social;
  }
  // Dot sorts customers' messages and drafts replies for approval (WhatsApp button requests fall through to her app).
  if (s.id === "dot" && !APP_WORDS.whatsapp.test(t)) return dotTurn(supabase, ctx, site, text);
  // Poppy also runs the chat assistant on the website.
  if (s.id === "poppy" && WANTS_CHAT.test(t)) return poppyChatTurn(supabase, site, t);
  const status = await installed(supabase, site.id, s.apps);
  const mine = appsIn(t).filter((a) => s.apps.includes(a));
  const others = appsIn(t).filter((a) => !s.apps.includes(a));

  if (HELP.test(t) && !mine.length) {
    const lines = s.apps.map((a) => `**${appById(a)?.name}**: ${status.has(a) ? "switched on" : "not on yet"}`).join("\n");
    return [{ body: `${s.intro}\n\n${lines}\n\nAsk me to switch anything on and I'll set it up from your website.`, card: { type: "links", links: s.apps.map((a) => status.has(a) ? openLink(a, site.id) : { label: `About ${appById(a)?.name}`, href: `/app/apps/${a}` }) } }];
  }
  // Someone else's job: send them to the right person.
  if (!mine.length && others.length) {
    const other = staffForApp(others[0]);
    if (other && other.id !== s.id) return [{ body: `That's ${other.name}'s job: ${other.name} is our ${other.job.toLowerCase()} and looks after ${appById(others[0])?.name}. Have a chat with them.`, card: { type: "links", links: [{ label: `Chat with ${other.name}`, href: staffHref(other.id) }] } }];
  }
  const target = mine[0] ?? (DO_IT.test(t) ? s.apps[0] : null);
  if (target && DO_IT.test(t)) {
    if (!status.has(target)) return [await switchOn(target, site)];
    return [{ body: `${appById(target)?.name} is already on for ${site.name}${status.get(target) ? "" : ", but paused"}. Everything for it is in one place: open it to add, change or check anything.`, card: { type: "links", links: [openLink(target, site.id)] } }];
  }

  if (aiLive()) {
    try {
      await checkAiAllowed(supabase, ctx, { costOnly: true });
      const r = await aiReply(supabase, ctx, site, s, status, history);
      if (r) return r;
    } catch (e) {
      if (e instanceof LimitError) return [{ body: e.message, card: { type: "upgrade" } }];
    }
  }
  const app = target ?? s.apps[0];
  return [{
    body: status.has(app)
      ? `${appById(app)?.name} is on for ${site.name}. Open it to make changes, or ask me to switch on anything else I look after.`
      : `I look after ${s.apps.map((a) => appById(a)?.name).join(" and ")}. Say "switch on ${appById(app)?.name}" and I'll set it up from your website.`,
    card: { type: "links", links: [status.has(app) ? openLink(app, site.id) : { label: `About ${appById(app)?.name}`, href: `/app/apps/${app}` }] },
  }];
}

async function aiReply(supabase: SupabaseClient, ctx: AppContext, site: { id: string; name: string }, s: StaffLike, status: Map<string, boolean>, history: { role: "user" | "assistant"; text: string }[]): Promise<StaffReply[] | null> {
  const apps = s.apps.map((a) => appById(a)!).filter(Boolean);
  const team = STAFF.filter((x) => x.id !== s.id).map((x) => `${x.name} (${x.job}: ${x.apps.map((a) => appById(a)?.name).join(", ")})`).join("; ");
  const system = `You are ${s.name}, the ${s.job} at Maxxe, an AI website builder for UK small businesses. You're chatting with the owner of the website "${site.name}" in a chat app.
What you look after:
${apps.map((a) => `- ${a.name} (${status.has(a.id) ? "switched on" : "not switched on yet"}): ${a.description}`).join("\n")}
You can switch these on with the switch_on tool when the owner wants one. Once on, the owner changes the details in its page, which appears as a button under your message.
The rest of the team: Maxxe (web designer: builds and changes the website); ${team}. For anything outside your job, say who does it.
${s.personality ? `Your personality, as the owner described it: ${s.personality}.\n` : ""}How you write: like a text message. 1 to 3 short sentences, warm, British English, plain text, no markdown, no em dashes. Never invent prices, reviews, numbers or features. Never say you sent, posted or published anything.`;
  const cards: ChatCard[] = [];
  const { model } = await getAiSettings(supabase);
  const r = await claudeChat({
    model, system, history,
    tools: [{ name: "switch_on", description: "Switch one of your apps on for the owner's website, set up from what the website says.", input_schema: { type: "object", properties: { app: { type: "string", enum: s.apps } }, required: ["app"] } }],
    run: async (_name, input) => {
      const app = typeof input.app === "string" && s.apps.includes(input.app) ? input.app : null;
      if (!app) return "That isn't one of your apps.";
      if (status.has(app)) { cards.push({ type: "links", links: [openLink(app, site.id)] }); return "It was already on."; }
      const out = await switchOn(app, site);
      if (out.card) cards.push(out.card);
      return out.body;
    },
  });
  await recordUsage(supabase, ctx, { kind: "help", siteId: site.id, demo: false, model: r.model, input: r.input, output: r.output });
  if (!r.text) return null;
  const links = cards.flatMap((c) => (c.type === "links" ? c.links : []));
  return [{ body: r.text, card: links.length ? { type: "links", links } : null }];
}

/** Ziggy's own job: sizes for every platform, and finished posts at those sizes. */
async function ziggyTurn(supabase: SupabaseClient, ctx: AppContext, site: { id: string; name: string }, text: string): Promise<StaffReply[] | null> {
  const named = platformsIn(text);
  if (asksSizes(text) && !/\b(make|create|design|do me|give me)\b/i.test(text)) {
    const list: SizePlatform[] = named.length ? named : ["instagram", "facebook", "tiktok", "linkedin"];
    const body = list.map((p) => `**${PLATFORM_NAMES[p]}**\n${sizesFor(p).map((z) => `${z.name}: ${z.w} × ${z.h}`).join("\n")}`).join("\n\n");
    return [{ body: `Here are the sizes I design at:\n\n${body}\n\nJust ask for a post and I'll make it at exactly the right size, like "an Instagram story for our weekend offer".`, card: null }];
  }
  if (!wantsSocialDesign(text)) return null;
  const { data } = await supabase.from("sites").select("draft").eq("id", site.id).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!data) return null;
  const f = factsFromDoc(normalizeDoc(data.draft));
  const post = makePost(text, { name: f.name, tagline: f.tagline, services: f.services, phone: f.phone, hours: f.hours, url: "" });
  const slides = post.frames.length;
  const intro = slides > 1
    ? `Here's your ${slides}-slide carousel, sized for ${PLATFORM_NAMES[sizesPlatform(post.size)]}.`
    : `Here it is, made at exactly the right size.`;
  const tail = post.blanks ? " Tap Edit words to add your tips, then save." : " Change the look or size below, then save it to your phone or computer.";
  return [{ body: `${intro}${tail}`, card: { type: "social", post } }];
}

const sizesPlatform = (id: string): SizePlatform => (Object.keys(PLATFORM_NAMES) as SizePlatform[]).find((p) => sizesFor(p).some((z) => z.id === id)) ?? "instagram";

/* ------------------------------------------------------------ Dot, the receptionist */

const DOT_HELP = /^\s*(what can you do|what do you do|help|who are you)\??\s*$/i;
async function dotTurn(supabase: SupabaseClient, ctx: AppContext, site: { id: string; name: string }, text: string): Promise<StaffReply[]> {
  const { data: row } = await supabase.from("reception_settings").select("settings").eq("site_id", site.id).eq("workspace_id", ctx.workspace.id).maybeSingle();
  const settings = cleanSettings(row?.settings);
  const save = async (next: typeof settings) => {
    const { error } = await supabase.from("reception_settings").upsert({ site_id: site.id, workspace_id: ctx.workspace.id, settings: next, updated_at: new Date().toISOString() }, { onConflict: "site_id" });
    return !error;
  };

  // Her phone line: connect a number so she texts every missed call back.
  if (/\b(connect|set ?up|add|get)\b.*\b(phone|number|line)\b|\bphone line\b|\bforward(ing)?\b|\bmissed calls?\b.*\b(automatic|instantly|myself|by yourself)\b/i.test(text)) {
    const { data: line } = await supabase.from("phone_lines").select("dot_number,status").eq("site_id", site.id).maybeSingle();
    return [{ body: line?.dot_number
      ? `Your Dot number is ${line.dot_number.replace(/^\+44/, "0")}${line.status === "paused" ? ", but I'm paused at the moment" : ""}. Every call you forward to it gets a text back from me within seconds, and the conversation lands in your Enquiries.`
      : !phoneReady()
        ? "Phone lines are coming soon. Once they're on, you'll get your own Dot number to forward missed calls to, and I'll text every caller you miss within seconds. Until then, paste any customer's message here and I'll write the reply."
        : "Give me your business number and I'll get you your own Dot number. Then forward your missed calls to it, and every caller you miss gets a text from me within seconds. I'll find out what they need and tell them someone will get back to them soon.",
      card: { type: "links", links: [{ label: line?.dot_number ? "Open my phone line" : "Connect my phone number", href: "/app/phone" }] } }];
  }

  if (DOT_HELP.test(text)) {
    return [{ body: `I'm your receptionist. Paste any customer message (or say "draft my missed-call text") and I'll:\n\n**Sort it** into Emergency, Quote, Booking or Question\n**Ask for only what's missing**: postcode, the job and a photo for quotes; the service and a day for bookings\n**Write a reply** under 320 characters for you to approve\n**Hand it on**: quotes to Quinn, bookings to Pip, anything else to you\n\nI never make up prices, times or bookings. ${settings.escalation ? `Emergencies get your direct number, ${settings.escalation}.` : `Tell me your direct number for emergencies, like "my emergency number is 07700 900123".`}\n\nConnect your phone number and I'll also text everyone you miss within seconds, by myself.`, card: { type: "links", links: [{ label: "Connect my phone number", href: "/app/phone" }] } }];
  }

  // The owner's direct number, given to customers with an emergency.
  const num = text.match(/\b(?:emergency|direct|escalation|out of hours|mobile)\s+(?:number|line|phone)\b.*?((?:\+44|0)[\d ()-]{9,16})/i);
  if (num) {
    const phone = cleanPhone(num[1]);
    if (!phone) return [{ body: "That doesn't look like a UK phone number. Try again, like \"my emergency number is 07700 900123\".", card: null }];
    if (!(await save({ ...settings, escalation: phone }))) return [{ body: "I couldn't save that just now. Please try again.", card: null }];
    return [{ body: `Saved. When a customer has an emergency, I'll tell them to call you on ${phone} (and 999 if anyone's in danger).`, card: null }];
  }

  // The only thing that may ever go out on its own: the simple missed-call opener.
  const auto = text.match(/\b(auto[- ]?send|send (it|the opener|missed[- ]call texts?) (automatically|on (its|their) own))\b/i);
  if (auto) {
    const on = !/\b(off|stop|don'?t|do not|disable|turn off)\b/i.test(text);
    if (!(await save({ ...settings, autoOpener: on }))) return [{ body: "I couldn't save that just now. Please try again.", card: null }];
    return [{ body: on
      ? "Done. Once your phone line is connected, the simple missed-call opener will go out on its own. Every other reply still waits for you to approve it."
      : "Done. Every reply, including the missed-call opener, will wait for you to approve it.", card: null }];
  }

  const { data: siteRow } = await supabase.from("sites").select("draft").eq("id", site.id).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!siteRow) return [{ body: "I couldn't find your website just now. Please try again.", card: null }];
  const f = factsFromDoc(normalizeDoc(siteRow.draft));
  const message = customerText(text);
  const call = { name: "", message, afterHours: !isOpenAt(settings, londonNow()) };

  let r = null;
  if (aiLive()) {
    try {
      await checkAiAllowed(supabase, ctx, { costOnly: true });
      const { model } = await getAiSettings(supabase);
      const out = await claudeTask({ model, ...receptionPrompt(f, call, settings) });
      r = checkReception(out.json);
      await recordUsage(supabase, ctx, { kind: "employee", siteId: site.id, demo: false, model: out.model, input: out.input, output: out.output, success: !!r });
    } catch (e) {
      if (e instanceof LimitError) return [{ body: e.message, card: { type: "upgrade" } }];
    }
  }
  r ??= draftReception(f, call, settings);
  if (!message) r = { ...r, auto: settings.autoOpener };

  // Keep it in the work history, ready for the owner to approve.
  await supabase.from("employee_work").insert({ workspace_id: ctx.workspace.id, site_id: site.id, employee: "reception", title: r.summary.slice(0, 200), result: r, live: aiLive(), status: "ready", updated_at: new Date().toISOString() });

  const card = approvalLines(r).map((l) => `**${l.label}:** ${l.label === "Draft reply" ? `"${l.value}"` : l.value}`).join("\n");
  const note = r.auto
    ? "Auto-send is on for this opener, so it will go out on its own once your phone line is connected (coming soon)."
    : "Nothing has been sent. Check the reply, then copy it and send it yourself, or connect your phone number and I'll text missed callers by myself.";
  const links = [
    r.route === "Quinn" && { label: "Chat with Quinn", href: staffHref("quinn") },
    r.route === "Pip" && { label: "Chat with Pip", href: staffHref("pip") },
    r.route === "Owner" && { label: "Open Enquiries", href: "/app/leads" },
  ].filter(Boolean) as { label: string; href: string }[];
  const lead = r.bucket === "EMERGENCY" ? "This one's urgent. Here's my draft for you to approve:" : "Here's my draft for you to approve:";
  return [{ body: `${lead}\n\n${card}\n\n${note}`, card: links.length ? { type: "links", links } : null }];
}

/** Now, as a wall clock in London, so opening hours line up whatever the server's time zone. */
function londonNow(): Date {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const g = (k: string) => Number(parts.find((p) => p.type === k)?.value);
  return new Date(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"));
}
