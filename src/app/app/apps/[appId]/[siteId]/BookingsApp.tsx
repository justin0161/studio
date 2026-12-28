"use client";

import { useMemo, useState, useTransition } from "react";
import { CalendarCheck, CalendarDays, Check, Clock, Loader2, Mail, Phone, Plus, Settings2, Trash2, X } from "lucide-react";
import { Button, Card, Input, Label, Select, Textarea } from "@/components/ui";
import { BOOKING_STATUS, DAYS, DAY_LABEL, type BookingSettings, type BookingStatus } from "@/lib/apps/bookings";
import { setBookingStatus } from "@/app/actions/app-data";
import { cn } from "@/lib/utils";
import { Empty, fmtDate, Hint, InstalledApp, SaveBar, Switch, useAppSettings, type TabDef } from "./InstalledApp";

export type BookingRow = { id: string; service: string; minutes: number; starts_at: string; name: string; email: string; phone: string | null; note: string | null; status: BookingStatus; created_at: string };

type Tab = "upcoming" | "past" | "settings";
const ZONES = ["Europe/London", "Europe/Dublin", "Europe/Paris", "Europe/Berlin", "Europe/Madrid", "Europe/Amsterdam", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Toronto", "Australia/Sydney", "Australia/Melbourne", "Pacific/Auckland", "Asia/Dubai", "Asia/Singapore", "Asia/Kolkata", "Africa/Johannesburg"];

export function BookingsApp(props: {
  siteId: string; siteName: string; enabled: boolean; editable: boolean; published: boolean; liveUrl: string; installed: string[];
  initial: BookingSettings; rows: BookingRow[]; now: number;
}) {
  const { siteId, editable, now } = props;
  const s = useAppSettings("bookings", siteId, props.initial);
  const [rows, setRows] = useState(props.rows);
  const [tab, setTab] = useState<Tab>("upcoming");
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const tz = s.settings.timezone;

  const upcoming = rows.filter((r) => Date.parse(r.starts_at) >= now - 3600_000 && r.status !== "cancelled" && r.status !== "completed").sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const past = rows.filter((r) => !upcoming.includes(r)).sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  const waiting = upcoming.filter((r) => r.status === "pending").length;

  const setStatus = (id: string, status: BookingStatus) => start(async () => {
    setBusy(id);
    const r = await setBookingStatus(id, status);
    setBusy(null);
    if (!r.ok) return s.setNotice({ tone: "bad", text: r.error });
    setRows((x) => x.map((b) => (b.id === id ? { ...b, status } : b)));
  });

  const tabs: TabDef<Tab>[] = [
    { id: "upcoming", label: "Upcoming", icon: CalendarDays, count: waiting || upcoming.length },
    { id: "past", label: "Past & cancelled", icon: Clock },
    { id: "settings", label: "Services & hours", icon: Settings2 },
  ];

  return (
    <InstalledApp appId="bookings" siteId={siteId} siteName={props.siteName} enabled={props.enabled} editable={editable} published={props.published}
      liveUrl={props.liveUrl} installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={s.notice}
      removeText="The Book now button disappears. Bookings already made are deleted.">
      {tab === "settings" ? (
        <>
          <Settings s={s.settings} patch={s.patch} ro={!editable} />
          <SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} />
        </>
      ) : (
        <>
          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            <StatTile label="Coming up" value={upcoming.length} />
            <StatTile label="Waiting for you" value={waiting} tone={waiting ? "warn" : undefined} />
            <StatTile label="Next 7 days" value={upcoming.filter((r) => Date.parse(r.starts_at) < now + 7 * 86_400_000).length} />
          </div>
          {!props.installed.includes("contacts") && <div className="mb-5"><Hint href="/app/apps/contacts">Add <strong>Contacts</strong> to keep everyone who books in one list, with their history.</Hint></div>}
          <List rows={tab === "upcoming" ? upcoming : past} tz={tz} busy={busy} editable={editable} onStatus={setStatus}
            empty={tab === "upcoming"
              ? <Empty icon={CalendarCheck} title="No upcoming bookings yet" text={props.published ? "When someone books through the Book now button on your website, it appears here." : "Publish your website and people can start booking."} />
              : <Empty icon={Clock} title="Nothing here yet" text="Past, completed and cancelled bookings are kept here." />} />
        </>
      )}
    </InstalledApp>
  );
}

function StatTile({ label, value, tone }: { label: string; value: number; tone?: "warn" }) {
  return (
    <div className="rounded-2xl bg-panel p-4 shadow-card">
      <p className="text-[12.5px] font-medium text-ink-3">{label}</p>
      <p className={cn("mt-1 text-[1.6rem] font-semibold tabular-nums tracking-tight", tone === "warn" && "text-warn")}>{value}</p>
    </div>
  );
}

function List({ rows, tz, busy, editable, onStatus, empty }: { rows: BookingRow[]; tz: string; busy: string | null; editable: boolean; onStatus: (id: string, s: BookingStatus) => void; empty: React.ReactNode }) {
  const groups = useMemo(() => {
    const m = new Map<string, BookingRow[]>();
    for (const r of rows) {
      const k = fmtDate(r.starts_at, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, tz);
      m.set(k, [...(m.get(k) ?? []), r]);
    }
    return [...m.entries()];
  }, [rows, tz]);
  if (!rows.length) return <>{empty}</>;
  return (
    <div className="space-y-6">
      {groups.map(([day, list]) => (
        <section key={day}>
          <h3 className="mb-2 text-[13px] font-semibold text-ink-2">{day}</h3>
          <Card className="divide-y divide-line">
            {list.map((b) => (
              <div key={b.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="w-20 shrink-0">
                  <p className="text-[17px] font-semibold tabular-nums">{fmtDate(b.starts_at, { hour: "2-digit", minute: "2-digit" }, tz)}</p>
                  <p className="text-[12px] text-ink-3">{b.minutes} min</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-semibold">{b.name} <span className="font-normal text-ink-3">· {b.service}</span></p>
                  <p className="mt-0.5 flex flex-wrap gap-x-3 text-[12.5px] text-ink-3">
                    <a href={`mailto:${b.email}`} className="inline-flex items-center gap-1 hover:text-accent"><Mail className="size-3" />{b.email}</a>
                    {b.phone && <a href={`tel:${b.phone}`} className="inline-flex items-center gap-1 hover:text-accent"><Phone className="size-3" />{b.phone}</a>}
                  </p>
                  {b.note && <p className="mt-1.5 rounded-lg bg-soft px-2.5 py-1.5 text-[12.5px] text-ink-2">{b.note}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className={cn("rounded-full px-2 py-0.5 text-[11.5px] font-semibold", BOOKING_STATUS[b.status].tone)}>{BOOKING_STATUS[b.status].label}</span>
                  {editable && (busy === b.id ? <Loader2 className="ms-2 size-4 animate-spin text-ink-3" /> : (
                    <>
                      {b.status === "pending" && <Button size="sm" variant="primary" onClick={() => onStatus(b.id, "confirmed")}><Check className="size-3.5" />Confirm</Button>}
                      {b.status === "confirmed" && Date.parse(b.starts_at) < Date.now() && <Button size="sm" variant="secondary" onClick={() => onStatus(b.id, "completed")}>Done</Button>}
                      {(b.status === "pending" || b.status === "confirmed") && <Button size="sm" variant="ghost" aria-label="Cancel booking" title="Cancel booking" onClick={() => confirm(`Cancel ${b.name}'s booking? The time becomes free again.`) && onStatus(b.id, "cancelled")}><X className="size-3.5" /></Button>}
                      {b.status === "cancelled" && <Button size="sm" variant="ghost" onClick={() => onStatus(b.id, "pending")}>Restore</Button>}
                    </>
                  ))}
                </div>
              </div>
            ))}
          </Card>
        </section>
      ))}
    </div>
  );
}

function Settings({ s, patch, ro }: { s: BookingSettings; patch: (p: Partial<BookingSettings>) => void; ro: boolean }) {
  const setSvc = (i: number, p: Partial<BookingSettings["services"][number]>) => patch({ services: s.services.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  return (
    <fieldset disabled={ro} className="grid gap-5 lg:grid-cols-2">
      <Card className="p-5">
        <p className="text-[15px] font-semibold">Services</p>
        <p className="mt-0.5 text-[13px] text-ink-3">What people can book. The price is shown to visitors, so leave it blank if it varies.</p>
        <div className="mt-4 space-y-2">
          {s.services.map((x, i) => (
            <div key={i} className="grid grid-cols-[1fr_92px_84px_auto] items-center gap-2">
              <Input aria-label="Service name" value={x.name} maxLength={80} onChange={(e) => setSvc(i, { name: e.target.value })} />
              <Select aria-label="Length" value={x.minutes} onChange={(e) => setSvc(i, { minutes: Number(e.target.value) })}>
                {[15, 20, 30, 45, 60, 75, 90, 120, 150, 180, 240].map((m) => <option key={m} value={m}>{m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`}</option>)}
              </Select>
              <Input aria-label="Price" placeholder="£40" value={x.price} maxLength={24} onChange={(e) => setSvc(i, { price: e.target.value })} />
              <button type="button" aria-label="Remove service" disabled={s.services.length === 1} onClick={() => patch({ services: s.services.filter((_, j) => j !== i) })} className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-bad disabled:opacity-30"><Trash2 className="size-4" /></button>
            </div>
          ))}
        </div>
        {s.services.length < 12 && <Button size="sm" variant="secondary" className="mt-3" onClick={() => patch({ services: [...s.services, { name: "", minutes: 60, price: "" }] })}><Plus className="size-3.5" />Add a service</Button>}
      </Card>

      <Card className="p-5">
        <p className="text-[15px] font-semibold">Opening hours</p>
        <p className="mt-0.5 text-[13px] text-ink-3">People can only book inside these hours.</p>
        <div className="mt-4 space-y-1.5">
          {DAYS.map((d) => {
            const h = s.hours[d];
            const set = (p: Partial<typeof h>) => patch({ hours: { ...s.hours, [d]: { ...h, ...p } } });
            return (
              <div key={d} className="flex items-center gap-3">
                <Switch checked={h.open} onChange={() => set({ open: !h.open })} label={`Open on ${DAY_LABEL[d]}`} disabled={ro} />
                <span className="w-24 text-[13.5px] font-medium">{DAY_LABEL[d]}</span>
                {h.open ? (
                  <span className="flex items-center gap-2">
                    <Input type="time" aria-label={`${DAY_LABEL[d]} opens`} value={h.from} onChange={(e) => set({ from: e.target.value })} className="h-9 w-[110px]" />
                    <span className="text-ink-3">to</span>
                    <Input type="time" aria-label={`${DAY_LABEL[d]} closes`} value={h.to} onChange={(e) => set({ to: e.target.value })} className="h-9 w-[110px]" />
                  </span>
                ) : <span className="text-[13px] text-ink-3">Closed</span>}
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-5">
        <p className="text-[15px] font-semibold">Rules</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><Label>Start times every</Label>
            <Select value={s.interval} onChange={(e) => patch({ interval: Number(e.target.value) })}>{[10, 15, 20, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m} minutes</option>)}</Select></div>
          <div><Label>Minimum notice</Label>
            <Select value={s.noticeHours} onChange={(e) => patch({ noticeHours: Number(e.target.value) })}>{[0, 1, 2, 4, 12, 24, 48, 72].map((h) => <option key={h} value={h}>{h === 0 ? "None" : h < 24 ? `${h} hour${h > 1 ? "s" : ""}` : `${h / 24} day${h > 24 ? "s" : ""}`}</option>)}</Select></div>
          <div><Label>Book up to</Label>
            <Select value={s.daysAhead} onChange={(e) => patch({ daysAhead: Number(e.target.value) })}>{[7, 14, 21, 30, 45, 60].map((d) => <option key={d} value={d}>{d} days ahead</option>)}</Select></div>
          <div><Label>Time zone</Label>
            <Select value={s.timezone} onChange={(e) => patch({ timezone: e.target.value })}>{[...new Set([s.timezone, ...ZONES])].map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}</Select></div>
        </div>
        <label className="mt-5 flex items-start gap-3">
          <Switch checked={s.autoConfirm} onChange={() => patch({ autoConfirm: !s.autoConfirm })} label="Confirm bookings automatically" disabled={ro} />
          <span><span className="block text-[13.5px] font-medium">Confirm bookings automatically</span><span className="text-[12.5px] text-ink-3">Otherwise each booking waits for you to confirm it.</span></span>
        </label>
      </Card>

      <Card className="p-5">
        <p className="text-[15px] font-semibold">On your website</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><Label>Button text</Label><Input value={s.button} maxLength={30} onChange={(e) => patch({ button: e.target.value })} /></div>
          <div><Label>Button position</Label>
            <Select value={s.position} onChange={(e) => patch({ position: e.target.value === "left" ? "left" : "right" })}><option value="right">Bottom right</option><option value="left">Bottom left</option></Select></div>
        </div>
        <div className="mt-4"><Label>Message at the top of the booking window</Label><Textarea rows={2} maxLength={200} value={s.intro} onChange={(e) => patch({ intro: e.target.value })} /></div>
        <p className="mt-3 text-[12.5px] leading-relaxed text-ink-3">Tip: any button or link on your website that points to <code className="rounded bg-soft px-1">#book</code> opens the booking window too.</p>
      </Card>
    </fieldset>
  );
}
