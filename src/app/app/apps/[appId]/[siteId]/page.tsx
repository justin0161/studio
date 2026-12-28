import { WhatsAppApp } from "./WhatsAppApp";
import { AnnouncementApp } from "./AnnouncementApp";
import { QuotesApp } from "./QuotesApp";
import { PopupsApp, type PopupLead } from "./PopupsApp";
import type { ChatQuestion } from "./PopupsChat";
import { normalizePopups } from "@/lib/apps/popups";
import { defaultChat } from "@/lib/apps/site-chat";

/** Popups settings; a chat that was never set up starts named after the business. */
function popupsWithChat(raw: unknown, brand: string) {
  const s = normalizePopups(raw);
  if (!(raw && typeof raw === "object" && "chat" in raw)) s.chat = defaultChat(brand);
  return s;
}
import { normalizeQuoteSettings } from "@/lib/apps/quotes";
import type { QuoteRow } from "@/app/actions/quotes";
import { mailReady } from "@/lib/mail/send";
import { factsFromDoc } from "@/lib/employees/work";
import { normalizeWhatsApp } from "@/lib/apps/whatsapp";
import { normalizeAnnouncement } from "@/lib/apps/announcement";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui";
import { AppIcon } from "@/components/app/AppIcon";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { normalizeDoc } from "@/lib/site/schema";
import { appById, appIncluded, appPlanName } from "@/lib/apps/catalog";
import { normalizeSeo } from "@/lib/apps/seo";
import { requestOrigin } from "@/lib/apps/public";
import { InstallButton } from "../../InstallButton";
import { SeoApp } from "./SeoApp";
import { BookingsApp, type BookingRow } from "./BookingsApp";
import { ReviewsApp, type ReviewRow } from "./ReviewsApp";
import { SignupsApp, type SubscriberRow } from "./SignupsApp";
import { ContactsApp, type Activity, type ContactRow } from "./ContactsApp";
import { AutomationsApp, type RunRow } from "./AutomationsApp";
import { QrApp } from "./QrApp";
import { normalizeBookings } from "@/lib/apps/bookings";
import { normalizeReviews } from "@/lib/apps/reviews";
import { normalizeSignups } from "@/lib/apps/signups";
import { normalizeAutomations } from "@/lib/apps/automations";
import { normalizeQr } from "@/lib/apps/qr";
import { isCollectionApp, normalizeDirectory, normalizeEvents, normalizeItems, normalizeJobs, normalizeProperties, normalizeSaas, normalizeStore } from "@/lib/apps/collections";
import { APP_PATHS } from "@/lib/apps/site-pages";
import { DirectoryApp, EventsApp, JobsApp, PropertiesApp, SaasApp, StoreApp, type LeadRow, type OrderRow, type RsvpRow, type WaitRow } from "./SiteBuilderApps";
import { siteUrl } from "@/lib/domains";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Params = { appId: string; siteId: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const app = appById((await params).appId);
  return { title: app?.name ?? "App" };
}

export default async function InstalledAppPage({ params }: { params: Promise<Params> }) {
  const { appId, siteId } = await params;
  const app = appById(appId);
  if (!app || !UUID.test(siteId)) notFound();
  const ctx = await getContext();
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("id,name,slug,status,draft,published").eq("id", siteId).eq("workspace_id", ctx.workspace.id).maybeSingle();
  if (!site) notFound();
  const [{ data: install }, { count: domainCount }, { data: siteApps }] = await Promise.all([
    supabase.from("site_apps").select("enabled,settings,updated_at").eq("site_id", siteId).eq("app_id", app.id).maybeSingle(),
    supabase.from("domains").select("id", { count: "exact", head: true }).eq("site_id", siteId),
    supabase.from("site_apps").select("app_id,settings").eq("site_id", siteId),
  ]);
  const installed = (siteApps ?? []).map((a) => a.app_id as string);
  const editor = canEdit(ctx.role);

  if (!install) {
    return (
      <div className="animate-fade-up">
        <Link href={`/app/apps/${app.id}`} className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-3.5" />{app.name}</Link>
        <Card className="mx-auto flex max-w-lg flex-col items-center p-10 text-center">
          <AppIcon app={app} size={64} />
          <p className="mt-5 text-[18px] font-semibold tracking-[-0.01em]">{app.name} isn&apos;t on {site.name} yet</p>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-3">{app.tagline}</p>
          <div className="mt-6">{editor ? <InstallButton appId={app.id} siteId={site.id} size="md" label={`Install on ${site.name}`} lockedPlan={appIncluded(ctx.plan, app.id) ? null : appPlanName(app.id)} /> : <p className="text-[13px] text-ink-3">Ask an owner or editor to install it.</p>}</div>
        </Card>
      </div>
    );
  }

  const liveUrl = siteUrl(site.slug, await requestOrigin());
  const doc = normalizeDoc(site.published ?? site.draft);
  const common = { siteId: site.id, siteName: site.name, enabled: install.enabled, editable: editor, published: site.status === "published", installed };
  // Server pages render once per request, so reading the clock here is fine.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  if (app.id === "bookings") {
    const { data } = await supabase.from("bookings").select("id,service,minutes,starts_at,name,email,phone,note,status,created_at")
      .eq("site_id", siteId).gte("starts_at", new Date(now - 90 * 86_400_000).toISOString()).order("starts_at").limit(500);
    return <BookingsApp {...common} liveUrl={liveUrl} initial={normalizeBookings(install.settings)} rows={(data ?? []) as BookingRow[]} now={now} />;
  }
  if (app.id === "reviews") {
    const { data } = await supabase.from("reviews").select("id,rating,name,email,body,reply,status,created_at").eq("site_id", siteId).order("created_at", { ascending: false }).limit(500);
    return <ReviewsApp {...common} liveUrl={liveUrl} initial={normalizeReviews(install.settings)} rows={(data ?? []) as ReviewRow[]} />;
  }
  if (app.id === "signups") {
    const { data } = await supabase.from("subscribers").select("id,email,name,source,created_at").eq("site_id", siteId).order("created_at", { ascending: false }).limit(5000);
    return <SignupsApp {...common} liveUrl={liveUrl} initial={normalizeSignups(install.settings)} rows={(data ?? []) as SubscriberRow[]} primary={doc.theme.primary} now={now} />;
  }
  if (app.id === "contacts") {
    const [{ data: contacts }, { data: leads }, { data: books }, { data: revs }, { data: subs }] = await Promise.all([
      supabase.from("contacts").select("id,email,name,phone,stage,tags,sources,notes,last_activity_at,created_at").eq("site_id", siteId).order("last_activity_at", { ascending: false }).limit(2000),
      supabase.from("leads").select("email,message,created_at").eq("site_id", siteId).order("created_at", { ascending: false }).limit(1000),
      supabase.from("bookings").select("email,service,starts_at,status,created_at").eq("site_id", siteId).order("created_at", { ascending: false }).limit(1000),
      supabase.from("reviews").select("email,rating,body,created_at").eq("site_id", siteId).not("email", "is", null).order("created_at", { ascending: false }).limit(1000),
      supabase.from("subscribers").select("email,source,created_at").eq("site_id", siteId).order("created_at", { ascending: false }).limit(2000),
    ]);
    const lower = (e: string | null) => (e ?? "").trim().toLowerCase();
    const activity: Activity[] = [
      ...(leads ?? []).map((l) => ({ email: lower(l.email), kind: "enquiry" as const, text: String(l.message ?? "").slice(0, 400), at: l.created_at as string })),
      ...(books ?? []).map((b) => ({ email: lower(b.email), kind: "booking" as const, text: `${b.service}, ${new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(b.starts_at))} (${b.status})`, at: b.created_at as string })),
      ...(revs ?? []).map((r) => ({ email: lower(r.email), kind: "review" as const, text: `${"★".repeat(r.rating)} ${String(r.body).slice(0, 300)}`, at: r.created_at as string })),
      ...(subs ?? []).map((x) => ({ email: lower(x.email), kind: "signup" as const, text: `Joined the email list${x.source ? ` on ${x.source}` : ""}`, at: x.created_at as string })),
    ].sort((a, b) => b.at.localeCompare(a.at));
    return <ContactsApp {...common} rows={(contacts ?? []) as ContactRow[]} activity={activity} />;
  }
  if (app.id === "qr") {
    // Codes for pages link to the website's own domain when one is connected, or its Maxxe address.
    const { data: domain } = await supabase.from("domains").select("hostname").eq("site_id", siteId).eq("status", "active").order("created_at").limit(1).maybeSingle();
    const siteBase = site.status === "published" ? (domain?.hostname ? `https://${domain.hostname}` : liveUrl) : "";
    return <QrApp {...common} initial={normalizeQr(install.settings)} siteBase={siteBase} primary={doc.theme.primary}
      pages={doc.pages.map((p) => ({ slug: p.slug, title: p.title }))} />;
  }
  if (app.id === "quotes") {
    const { data } = await supabase.from("quotes").select("id,site_id,token,number,title,customer_name,customer_email,customer_phone,items,notes,total_pence,deposit_pence,valid_until,status,sent_via,sent_at,viewed_at,accepted_at,accepted_name,preferred_date,customer_note,declined_at,deposit_paid_at,job_date,confirmed_at,created_at,updated_at")
      .eq("site_id", siteId).order("created_at", { ascending: false }).limit(500);
    return <QuotesApp {...common} initial={normalizeQuoteSettings(install.settings)} quotes={(data ?? []) as QuoteRow[]} services={factsFromDoc(doc).services}
      emailReady={mailReady()} origin={await requestOrigin()} business={doc.brand.name || site.name} />;
  }
  if (app.id === "popups") {
    const [{ data }, { data: qs }] = await Promise.all([
      supabase.from("leads").select("id,name,email,phone,created_at,data").eq("site_id", siteId).in("data->>source", ["popup", "chat"])
        .order("created_at", { ascending: false }).limit(500),
      supabase.from("site_chat_questions").select("id,question,answered,created_at").eq("site_id", siteId).order("created_at", { ascending: false }).limit(300),
    ]);
    const leads: PopupLead[] = (data ?? []).map((l) => {
      const d = (l.data as Record<string, unknown> | null) ?? {};
      return { id: l.id, name: l.name, email: l.email, phone: l.phone, created_at: l.created_at, popup: d.source === "chat" ? "chat" : String(d.popup ?? "") };
    });
    return <PopupsApp {...common} liveUrl={liveUrl} initial={popupsWithChat(install.settings, doc.brand.name || site.name)} primary={doc.theme.primary} brand={doc.brand.name || site.name}
      pages={doc.pages.map((p) => ({ slug: p.slug, title: p.title }))} leads={leads} doc={doc} questions={(qs ?? []) as ChatQuestion[]} />;
  }
  if (app.id === "whatsapp") return <WhatsAppApp {...common} liveUrl={liveUrl} initial={normalizeWhatsApp(install.settings)} />;
  if (app.id === "announcement") {
    return <AnnouncementApp {...common} liveUrl={liveUrl} initial={normalizeAnnouncement(install.settings)} primary={doc.theme.primary}
      pages={doc.pages.map((p) => ({ slug: p.slug, title: p.title }))} />;
  }
  if (isCollectionApp(app.id)) {
    const appId = app.id;
    const { data: rows } = await supabase.from("app_items").select("id,kind,slug,status,featured,sort,data,stock,capacity,taken,votes,created_at,updated_at,submitter_email")
      .eq("site_id", siteId).eq("app_id", appId).order("featured", { ascending: false }).order("sort").order("created_at", { ascending: false }).limit(2000);
    const own = new Set(doc.pages.map((p) => p.slug.split("/")[0]));
    const base = { ...common, liveUrl, workspaceId: ctx.workspace.id, items: normalizeItems(rows), clashes: APP_PATHS[appId].filter((x) => own.has(x)) };
    const leads = async (kind: string) => ((await supabase.from("leads").select("id,name,email,phone,message,data,read_at,created_at").eq("site_id", siteId).eq("data->>app", kind)
      .order("created_at", { ascending: false }).limit(1000)).data ?? []) as LeadRow[];
    if (appId === "store") {
      const { data } = await supabase.from("orders").select("id,number,status,items,currency,subtotal,shipping,total,shipping_method,payment_method,name,email,phone,address,note,created_at")
        .eq("site_id", siteId).order("created_at", { ascending: false }).limit(2000);
      return <StoreApp {...base} initial={normalizeStore(install.settings)} orders={(data ?? []) as OrderRow[]} />;
    }
    if (appId === "directory") return <DirectoryApp {...base} initial={normalizeDirectory(install.settings)} />;
    if (appId === "properties") return <PropertiesApp {...base} initial={normalizeProperties(install.settings)} leads={await leads("properties")} />;
    if (appId === "saas") {
      const { data } = await supabase.from("waitlist").select("id,email,name,code,referrals,created_at").eq("site_id", siteId).order("created_at").limit(10000);
      return <SaasApp {...base} initial={normalizeSaas(install.settings)} waitlist={(data ?? []) as WaitRow[]} />;
    }
    if (appId === "events") {
      const { data } = await supabase.from("event_rsvps").select("id,item_id,name,email,guests,status,created_at").eq("site_id", siteId).order("created_at", { ascending: false }).limit(5000);
      return <EventsApp {...base} initial={normalizeEvents(install.settings)} rsvps={(data ?? []) as RsvpRow[]} />;
    }
    return <JobsApp {...base} initial={normalizeJobs(install.settings)} leads={await leads("jobs")} />;
  }
  if (app.id === "automations") {
    const { data: runs } = await supabase.from("automation_runs").select("id,rule_name,event,subject,ok,detail,created_at").eq("site_id", siteId).order("created_at", { ascending: false }).limit(100);
    const bookingCfg = (siteApps ?? []).find((a) => a.app_id === "bookings");
    const services = bookingCfg ? normalizeBookings(bookingCfg.settings).services.map((x) => x.name) : [];
    return <AutomationsApp {...common} initial={normalizeAutomations(install.settings)} runs={(runs ?? []) as RunRow[]} services={services} />;
  }

  return (
    <SeoApp
      siteId={site.id}
      siteName={site.name}
      doc={doc}
      initial={normalizeSeo(install.settings)}
      enabled={install.enabled}
      published={site.status === "published"}
      customDomain={(domainCount ?? 0) > 0}
      liveBase={liveUrl}
      editable={editor}
    />
  );
}
