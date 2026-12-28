import { CalendarIc } from "@/components/app/NavIcons";
import type { Metadata } from "next";

import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { CalendarBoard } from "@/components/calendar/CalendarBoard";
import { canEdit, getContext } from "@/lib/data";
import { getCurrentSite } from "@/lib/current-site";
import { createClient } from "@/lib/supabase/server";
import { addDays, dateIn, normalizeBookings, type BookingStatus } from "@/lib/apps/bookings";
import { cleanSettings } from "@/lib/employees/reception";
import { requestTime } from "@/lib/apps/public";
import { MONTH_RE, monthGrid, monthOf, overrideMap } from "@/lib/calendar";
import type { CalendarAppointment } from "@/app/actions/calendar";

export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ m?: string; d?: string }> }) {
  const sp = await searchParams;
  const ctx = await getContext();
  const site = await getCurrentSite();
  if (!site) {
    return (
      <div className="animate-fade-up">
        <PageHeader icon={<CalendarIc />} title="Calendar" description="Your hours, days off and appointments, in one place." />
        <EmptyState icon={<CalendarIc />} title="Make your website first" description="The calendar belongs to a website. Make one and come back to set your days." action={<ButtonLink href="/app/website/new">Make my website</ButtonLink>} />
      </div>
    );
  }
  const supabase = await createClient();
  const ws = ctx.workspace.id;
  const { data: app } = await supabase.from("site_apps").select("settings, enabled").eq("site_id", site.id).eq("app_id", "bookings").maybeSingle();
  const bookings = normalizeBookings(app?.settings);
  const tz = bookings.timezone;
  const now = requestTime();
  const today = dateIn(now, tz);
  const month = typeof sp.m === "string" && MONTH_RE.test(sp.m) ? sp.m : monthOf(today);
  const grid = monthGrid(month);
  const first = grid[0], last = grid[grid.length - 1];

  const [{ data: rs }, { data: days }, { data: rows }] = await Promise.all([
    supabase.from("reception_settings").select("settings").eq("site_id", site.id).eq("workspace_id", ws).maybeSingle(),
    supabase.from("calendar_days").select("day, status, from_time, to_time, note").eq("site_id", site.id).eq("workspace_id", ws)
      .gte("day", first < today ? first : today).lte("day", addDays(last > today ? last : today, 28)),
    supabase.from("bookings").select("id, service, minutes, starts_at, ends_at, name, email, phone, note, status").eq("site_id", site.id).eq("workspace_id", ws)
      .gte("starts_at", new Date(Date.parse(`${first}T00:00:00Z`) - 86_400_000).toISOString())
      .lte("starts_at", new Date(Date.parse(`${last}T00:00:00Z`) + 2 * 86_400_000).toISOString())
      .order("starts_at").limit(1000),
  ]);
  const appointments: CalendarAppointment[] = (rows ?? []).map((r) => ({
    id: r.id, service: r.service, minutes: r.minutes, startsAt: r.starts_at, endsAt: r.ends_at, name: r.name, email: r.email ?? "", phone: r.phone ?? "", note: r.note ?? "", status: r.status as BookingStatus,
  }));
  const selected = typeof sp.d === "string" && sp.d.startsWith(month) && grid.includes(sp.d) ? sp.d : month === monthOf(today) ? today : `${month}-01`;

  return (
    <div className="animate-fade-up">
      <PageHeader icon={<CalendarIc />} title="Calendar" description="Change any day, mark days closed or busy, and keep your appointments. Dot checks this before she replies to a customer." />
      <CalendarBoard
        key={`${site.id}-${month}`}
        siteId={site.id} siteName={site.name} month={month} today={today} timezone={tz} initialSelected={selected}
        weekly={cleanSettings(rs?.settings).hours} overrides={overrideMap(days)} appointments={appointments}
        services={bookings.services.map((s) => ({ name: s.name, minutes: s.minutes }))}
        bookingsOn={Boolean(app?.enabled)} editable={canEdit(ctx.role)}
      />
    </div>
  );
}
