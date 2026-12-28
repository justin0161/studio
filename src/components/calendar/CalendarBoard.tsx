"use client";

// The calendar: a month of days, each one open as usual, on special hours, closed or busy.
// Click a day to change it or to see and add appointments. "Select several" changes many days at once.
import Link from "next/link";
import { useMemo, useState, useTransition, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { Ban, CalendarClock, CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Hourglass, ListChecks, Loader2, Mail, MoveRight, Phone, Plus, RotateCcw, Sparkles, Trash2, X } from "lucide-react";
import { Badge, Button, Card, Input, Label, Select, Textarea } from "@/components/ui";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { cn } from "@/lib/utils";
import { BOOKING_STATUS, addDays, dateIn, type BookingStatus } from "@/lib/apps/bookings";
import { DEFAULT_RECEPTION, hoursText, type DayHours } from "@/lib/employees/reception";
import { NOTE_MAX, monthGrid, planFor, shiftMonth, upcomingChanges, type DayOverride, type DayPlan, type DayStatus } from "@/lib/calendar";
import { addAppointment, deleteAppointment, moveAppointment, resetDays, saveDays, setAppointmentStatus, type CalendarAppointment } from "@/app/actions/calendar";

type Props = {
  siteId: string; siteName: string; month: string; today: string; timezone: string; initialSelected: string;
  weekly: DayHours[]; overrides: Record<string, DayOverride>; appointments: CalendarAppointment[];
  services: { name: string; minutes: number }[]; bookingsOn: boolean; editable: boolean;
};
type Choice = "usual" | DayStatus;
type Notice = { tone: "good" | "bad"; text: string } | null;

const fmt = (date: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
const timeIn = (iso: string, tz: string) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(new Date(iso));
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const LENGTHS = [15, 30, 45, 60, 90, 120, 180, 240];

const KIND: Record<DayPlan["kind"], { label: string; cell: string; chip: string }> = {
  usual: { label: "Open", cell: "bg-panel", chip: "text-ink-3" },
  "usual-closed": { label: "Day off", cell: "bg-soft/60", chip: "text-ink-4" },
  special: { label: "Special hours", cell: "bg-accent-soft/60 ring-1 ring-inset ring-accent/30", chip: "text-accent" },
  closed: { label: "Closed", cell: "bg-bad-soft ring-1 ring-inset ring-bad/25", chip: "text-bad" },
  busy: { label: "Busy", cell: "bg-warn-soft ring-1 ring-inset ring-warn/30", chip: "text-warn" },
};

export function CalendarBoard(p: Props) {
  const { siteId, timezone: tz, today, editable } = p;
  const [overrides, setOverrides] = useState(p.overrides);
  const [appts, setAppts] = useState(p.appointments);
  const [selected, setSelected] = useState<string[]>([p.initialSelected]);
  const [multi, setMulti] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const grid = useMemo(() => monthGrid(p.month), [p.month]);

  const byDay = useMemo(() => {
    const m: Record<string, CalendarAppointment[]> = {};
    for (const a of appts) (m[dateIn(Date.parse(a.startsAt), tz)] ??= []).push(a);
    for (const k in m) m[k].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    return m;
  }, [appts, tz]);

  const pick = (d: string) => {
    if (!multi) return setSelected([d]);
    setSelected((s) => (s.includes(d) ? s.filter((x) => x !== d) : [...s, d].sort()));
  };
  const toggleMulti = () => {
    // Several days start from a clean slate; leaving goes back to one day.
    setSelected((s) => (multi ? s.slice(0, 1) : []));
    setMulti((m) => !m);
  };

  const changes = upcomingChanges(today, p.weekly, overrides);
  const monthTitle = fmt(`${p.month}-01`, { month: "long", year: "numeric" });
  const thisMonth = today.startsWith(p.month);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-5">
        <Card className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 sm:px-5">
            <div className="flex items-center gap-1">
              <Link href={`/app/calendar?m=${shiftMonth(p.month, -1)}`} aria-label="Previous month" className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-soft"><ChevronLeft className="size-5" /></Link>
              <Link href={`/app/calendar?m=${shiftMonth(p.month, 1)}`} aria-label="Next month" className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-soft"><ChevronRight className="size-5" /></Link>
            </div>
            <h2 className="text-[18px] font-semibold tracking-tight sm:text-[20px]">{monthTitle}</h2>
            {!thisMonth && <Link href="/app/calendar" className="rounded-full px-3 py-1 text-[13px] font-medium text-accent ring-1 ring-accent/30 hover:bg-accent-soft">Today</Link>}
            {editable && (
              <button type="button" onClick={toggleMulti} aria-pressed={multi}
                className={cn("ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium ring-1 transition", multi ? "bg-accent text-white ring-accent" : "text-ink-2 ring-line hover:bg-soft")}>
                <ListChecks className="size-4" />{multi ? "Selecting days" : "Select several days"}
              </button>
            )}
          </div>
          <div className="grid grid-cols-7 border-b border-line bg-soft/50 text-center text-[11.5px] font-semibold uppercase tracking-wide text-ink-3">
            {WEEKDAYS.map((d) => <div key={d} className="py-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-px bg-line">
            {grid.map((d) => {
              const plan = planFor(d, p.weekly, overrides);
              const k = KIND[plan.kind];
              const list = byDay[d] ?? [];
              const live = list.filter((a) => a.status !== "cancelled");
              const out = !d.startsWith(p.month), past = d < today, on = selected.includes(d);
              return (
                <button key={d} type="button" onClick={() => pick(d)} aria-pressed={on}
                  aria-label={`${fmt(d, { weekday: "long", day: "numeric", month: "long" })}: ${k.label}${live.length ? `, ${live.length} appointments` : ""}`}
                  className={cn("group relative flex min-h-[64px] flex-col items-stretch gap-1 p-1.5 text-left transition sm:min-h-[104px] sm:p-2", k.cell,
                    out && "opacity-45", past && !out && "opacity-70", on ? "z-10 outline outline-2 -outline-offset-2 outline-accent" : "hover:brightness-[.97]")}>
                  <span className="flex items-center justify-between">
                    <span className={cn("grid size-6 place-items-center rounded-full text-[12.5px] font-semibold sm:size-7 sm:text-[13.5px]", d === today ? "bg-accent text-white" : "text-ink")}>{Number(d.slice(8))}</span>
                    {multi && <span className={cn("grid size-4.5 place-items-center rounded border", on ? "border-accent bg-accent text-white" : "border-line-2 bg-panel")}>{on && <Check className="size-3" />}</span>}
                  </span>
                  <span className={cn("hidden truncate text-[11.5px] font-semibold sm:block", k.chip)}>
                    {plan.kind === "usual" || plan.kind === "special" ? `${plan.from}–${plan.to}` : k.label}
                  </span>
                  {plan.note && <span className="hidden truncate text-[11px] text-ink-3 sm:block">{plan.note}</span>}
                  <span className="mt-auto hidden flex-col gap-0.5 sm:flex">
                    {live.slice(0, 2).map((a) => (
                      <span key={a.id} className={cn("truncate rounded px-1 py-px text-[10.5px] font-medium", a.status === "pending" ? "bg-warn/15 text-warn" : "bg-accent/12 text-accent")}>{`${timeIn(a.startsAt, tz)} ${a.name}`}</span>
                    ))}
                    {live.length > 2 && <span className="text-[10.5px] font-medium text-ink-3">{`+${live.length - 2} more`}</span>}
                  </span>
                  {/* Small screens: a coloured mark for the day and a dot per appointment. */}
                  <span className="mt-auto flex items-center gap-0.5 sm:hidden">
                    {(plan.kind === "closed" || plan.kind === "busy" || plan.kind === "special") && <span className={cn("h-1 w-3 rounded-full", plan.kind === "closed" ? "bg-bad" : plan.kind === "busy" ? "bg-warn" : "bg-accent")} />}
                    {live.slice(0, 3).map((a) => <span key={a.id} className="size-1.5 rounded-full bg-accent" />)}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 px-4 py-3 text-[12px] text-ink-3 sm:px-5">
            <LegendSwatch className="bg-panel ring-1 ring-line" label="Open as usual" />
            <LegendSwatch className="bg-accent-soft ring-1 ring-accent/40" label="Special hours" />
            <LegendSwatch className="bg-bad-soft ring-1 ring-bad/40" label="Closed" />
            <LegendSwatch className="bg-warn-soft ring-1 ring-warn/40" label="Busy, no new appointments" />
            <LegendSwatch className="bg-soft ring-1 ring-line" label="Usual day off" />
          </div>
        </Card>

        <div className="grid gap-5 md:grid-cols-2">
          <DotKnows changes={changes} weekly={p.weekly} />
          <AutoBooking bookingsOn={p.bookingsOn} />
        </div>
      </div>

      <div className="lg:sticky lg:top-4 lg:self-start">
        {notice && (
          <p role="status" className={cn("mb-3 flex items-center gap-2 rounded-xl px-3 py-2 text-[13.5px] font-medium", notice.tone === "good" ? "bg-good-soft text-good" : "bg-bad-soft text-bad")}>
            {notice.tone === "good" ? <Check className="size-4" /> : <X className="size-4" />}{notice.text}
          </p>
        )}
        {selected.length === 0 ? (
          <Card className="p-5 text-[14px] text-ink-3"><ListChecks className="mb-2 size-5 text-accent" />Click each day you want to change, then choose what happens on them.</Card>
        ) : (
          <DayPanel
            key={selected.join(",")}
            days={selected} siteId={siteId} tz={tz} today={today} weekly={p.weekly} overrides={overrides} editable={editable}
            appointments={selected.length === 1 ? byDay[selected[0]] ?? [] : []} services={p.services}
            onSaved={(saved, reset) => {
              setOverrides((o) => {
                const n = { ...o };
                for (const d of reset) delete n[d];
                for (const s of saved) n[s.day] = s;
                return n;
              });
              setNotice({ tone: "good", text: reset.length ? (reset.length > 1 ? `${reset.length} days are back to usual hours.` : "Back to usual hours.") : saved.length > 1 ? `${saved.length} days saved. Dot knows.` : "Saved. Dot knows." });
              if (multi) { setMulti(false); setSelected(saved[0] ? [saved[0].day] : reset.slice(0, 1)); }
            }}
            onError={(text) => setNotice({ tone: "bad", text })}
            onAppts={(fn) => setAppts(fn)}
          />
        )}
      </div>
    </div>
  );
}

function LegendSwatch({ className, label }: { className: string; label: string }) {
  return <span className="inline-flex items-center gap-1.5"><span className={cn("size-3 rounded", className)} />{label}</span>;
}

/* ------------------------------------------------------------ one day, or several */

function DayPanel(p: {
  days: string[]; siteId: string; tz: string; today: string; weekly: DayHours[]; overrides: Record<string, DayOverride>; editable: boolean;
  appointments: CalendarAppointment[]; services: { name: string; minutes: number }[];
  onSaved: (saved: DayOverride[], reset: string[]) => void; onError: (t: string) => void;
  onAppts: (fn: (a: CalendarAppointment[]) => CalendarAppointment[]) => void;
}) {
  const one = p.days.length === 1 ? p.days[0] : null;
  const first = p.days[0];
  const plan = planFor(first, p.weekly, p.overrides);
  const current: Choice = p.overrides[first] ? p.overrides[first].status : "usual";
  const [choice, setChoice] = useState<Choice>(p.days.length > 1 ? "closed" : current);
  const [from, setFrom] = useState(plan.from);
  const [to, setTo] = useState(plan.to);
  const [note, setNote] = useState(p.overrides[first]?.note ?? "");
  const [pending, start] = useTransition();
  const usual = p.weekly[(new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7];
  const changed = p.days.length > 1 || choice !== current || (choice !== "usual" && (note !== (p.overrides[first]?.note ?? "") || (choice === "open" && (from !== plan.from || to !== plan.to))));
  const badTimes = choice === "open" && to <= from;

  const save = () => start(async () => {
    if (choice === "usual") {
      const list = p.days.filter((d) => p.overrides[d]);
      if (!list.length) return p.onSaved([], p.days);
      const r = await resetDays(p.siteId, list);
      return r.ok ? p.onSaved([], list) : p.onError(r.error);
    }
    const r = await saveDays(p.siteId, p.days, { status: choice, from, to, note });
    return r.ok ? p.onSaved(r.saved, []) : p.onError(r.error);
  });

  const options: { id: Choice; label: string; text: string; icon: ReactNode; tone: string }[] = [
    { id: "usual", label: "Usual hours", text: p.days.length > 1 ? "Each day goes back to its usual hours" : usual.open ? `${usual.from} to ${usual.to}` : "Usually a day off", icon: <RotateCcw />, tone: "text-ink-2" },
    { id: "open", label: "Special hours", text: "Open, but at different times", icon: <Clock />, tone: "text-accent" },
    { id: "closed", label: "Closed", text: "Dot tells customers you're closed", icon: <Ban />, tone: "text-bad" },
    { id: "busy", label: "Busy", text: "Open, but no new appointments", icon: <Hourglass />, tone: "text-warn" },
  ];

  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b border-line bg-soft/50 px-5 py-4">
        {one ? (
          <>
            <p className="flex items-center gap-2 text-[12.5px] font-medium text-ink-3">
              {one === p.today ? <Badge tone="accent">Today</Badge> : one === addDays(p.today, 1) ? <Badge>Tomorrow</Badge> : null}
              <span className={KIND[plan.kind].chip}>{KIND[plan.kind].label}{plan.kind === "usual" || plan.kind === "special" ? `, ${plan.from} to ${plan.to}` : ""}</span>
            </p>
            <h3 className="mt-1 text-[19px] font-semibold tracking-tight">{fmt(one, { weekday: "long", day: "numeric", month: "long" })}</h3>
          </>
        ) : (
          <>
            <p className="text-[12.5px] font-medium text-ink-3">Change them all at once</p>
            <h3 className="mt-1 text-[19px] font-semibold tracking-tight">{`${p.days.length} days selected`}</h3>
            <p className="mt-1 text-[12.5px] text-ink-3">{p.days.slice(0, 6).map((d) => fmt(d, { day: "numeric", month: "short" })).join(", ")}{p.days.length > 6 ? "…" : ""}</p>
          </>
        )}
      </div>

      <div className="space-y-4 p-5">
        <fieldset disabled={!p.editable || pending} className="space-y-4">
          <legend className="mb-2 text-[13.5px] font-semibold">{one ? "This day" : "These days"}</legend>
          <div className="grid grid-cols-2 gap-2">
            {options.map((o) => (
              <button key={o.id} type="button" onClick={() => setChoice(o.id)} aria-pressed={choice === o.id}
                className={cn("flex flex-col items-start gap-1 rounded-xl p-3 text-left ring-1 transition [&_svg]:size-4.5",
                  choice === o.id ? "bg-accent-soft/60 ring-2 ring-accent" : "bg-panel ring-line hover:bg-soft")}>
                <span className={cn("flex items-center gap-1.5 text-[14px] font-semibold", o.tone)}>{o.icon}{o.label}</span>
                <span className="text-[12px] leading-snug text-ink-3">{o.text}</span>
              </button>
            ))}
          </div>
          {choice === "open" && (
            <div className="grid grid-cols-2 gap-3">
              <div><Label htmlFor="cal-from">Opens</Label><Input id="cal-from" type="time" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
              <div><Label htmlFor="cal-to">Closes</Label><Input id="cal-to" type="time" value={to} onChange={(e) => setTo(e.target.value)} /></div>
              {badTimes && <p className="col-span-2 text-[12.5px] text-bad">Closing time needs to be after opening time.</p>}
            </div>
          )}
          {choice !== "usual" && (
            <div>
              <Label htmlFor="cal-note">Note for Dot <span className="font-normal text-ink-3">(optional)</span></Label>
              <Input id="cal-note" value={note} maxLength={NOTE_MAX} onChange={(e) => setNote(e.target.value)} placeholder="Like: Christmas Day, or staff training" />
              <p className="mt-1 text-[12px] text-ink-3">Dot can mention this to customers. Your website&apos;s booking form never shows it.</p>
            </div>
          )}
          {p.editable && (
            <Button className="w-full" onClick={save} disabled={!changed || badTimes || pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              {choice === "usual" ? "Use usual hours" : p.days.length > 1 ? `Save ${p.days.length} days` : "Save this day"}
            </Button>
          )}
        </fieldset>
        {!p.editable && <p className="text-[12.5px] text-ink-3">You have view-only access, so you can look but not change days.</p>}

        {one && <DayAppointments day={one} {...p} />}
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------ appointments */

function DayAppointments(p: {
  day: string; siteId: string; tz: string; weekly: DayHours[]; overrides: Record<string, DayOverride>; editable: boolean;
  appointments: CalendarAppointment[]; services: { name: string; minutes: number }[];
  onError: (t: string) => void; onAppts: (fn: (a: CalendarAppointment[]) => CalendarAppointment[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const plan = planFor(p.day, p.weekly, p.overrides);
  return (
    <div className="border-t border-line pt-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[13.5px] font-semibold"><CalendarClock className="size-4 text-accent" />Appointments</p>
        {p.editable && !adding && <Button size="sm" variant="secondary" onClick={() => setAdding(true)}><Plus className="size-4" />Add</Button>}
      </div>
      {(plan.kind === "closed" || plan.kind === "busy") && p.appointments.some((a) => a.status !== "cancelled") && (
        <p className="mb-2 rounded-lg bg-warn-soft px-3 py-2 text-[12.5px] text-warn">{plan.kind === "closed" ? "This day is marked closed but still has appointments. Move or cancel them if you need to." : "This day is marked busy. These appointments stay as they are."}</p>
      )}
      {adding && <AddAppointment {...p} plan={plan} onClose={() => setAdding(false)} />}
      {p.appointments.length === 0 && !adding ? (
        <p className="rounded-xl bg-soft/60 px-3 py-4 text-center text-[13px] text-ink-3">Nothing booked on this day.</p>
      ) : (
        <ul className="space-y-2">{p.appointments.map((a) => <AppointmentRow key={a.id} a={a} {...p} />)}</ul>
      )}
    </div>
  );
}

function AppointmentRow({ a, siteId, tz, editable, onError, onAppts }: { a: CalendarAppointment; siteId: string; tz: string; editable: boolean; onError: (t: string) => void; onAppts: (fn: (a: CalendarAppointment[]) => CalendarAppointment[]) => void }) {
  const [pending, start] = useTransition();
  const [moving, setMoving] = useState(false);
  const [date, setDate] = useState(dateIn(Date.parse(a.startsAt), tz));
  const [time, setTime] = useState(timeIn(a.startsAt, tz));
  const [minutes, setMinutes] = useState(a.minutes);
  const st = BOOKING_STATUS[a.status];
  const status = (s: BookingStatus) => start(async () => {
    const r = await setAppointmentStatus(siteId, a.id, s);
    if (!r.ok) return onError(r.error);
    onAppts((x) => x.map((b) => (b.id === a.id ? { ...b, status: s } : b)));
  });
  const remove = () => start(async () => {
    if (!window.confirm("Delete this appointment? This can't be undone.")) return;
    const r = await deleteAppointment(siteId, a.id);
    if (!r.ok) return onError(r.error);
    onAppts((x) => x.filter((b) => b.id !== a.id));
  });
  const move = () => start(async () => {
    const r = await moveAppointment(siteId, a.id, date, time, minutes);
    if (!r.ok) return onError(r.error);
    onAppts((x) => x.map((b) => (b.id === a.id ? { ...b, startsAt: r.startsAt, endsAt: r.endsAt, minutes } : b)));
    setMoving(false);
  });
  return (
    <li className={cn("rounded-xl p-3 ring-1 ring-line", a.status === "cancelled" && "opacity-60")}>
      <div className="flex items-start gap-3">
        <div className="w-12 shrink-0 text-center">
          <p className="text-[15px] font-semibold tabular-nums">{timeIn(a.startsAt, tz)}</p>
          <p className="text-[11px] text-ink-3">{`${a.minutes} min`}</p>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">{a.name}</p>
          <p className="truncate text-[12.5px] text-ink-3">{a.service}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
            <span className={cn("rounded-full px-2 py-0.5 font-medium", st.tone)}>{st.label}</span>
            {a.phone && <a href={`tel:${a.phone}`} className="inline-flex items-center gap-1 text-accent hover:underline"><Phone className="size-3.5" />{a.phone}</a>}
            {a.email && <a href={`mailto:${a.email}`} className="inline-flex min-w-0 items-center gap-1 text-accent hover:underline"><Mail className="size-3.5 shrink-0" /><span className="truncate">{a.email}</span></a>}
          </div>
          {a.note && <p className="mt-1.5 line-clamp-3 text-[12.5px] text-ink-2">{a.note}</p>}
        </div>
      </div>
      {editable && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {a.status === "pending" && <SmallBtn onClick={() => status("confirmed")} disabled={pending}><Check />Confirm</SmallBtn>}
          {(a.status === "pending" || a.status === "confirmed") && <SmallBtn onClick={() => setMoving((m) => !m)} disabled={pending}><MoveRight />Move</SmallBtn>}
          {a.status === "confirmed" && <SmallBtn onClick={() => status("completed")} disabled={pending}><Check />Done</SmallBtn>}
          {a.status !== "cancelled" && a.status !== "completed" && <SmallBtn onClick={() => status("cancelled")} disabled={pending}><X />Cancel</SmallBtn>}
          {(a.status === "cancelled" || a.status === "completed") && <SmallBtn onClick={() => status("confirmed")} disabled={pending}><RotateCcw />Restore</SmallBtn>}
          <SmallBtn onClick={remove} disabled={pending} danger><Trash2 />Delete</SmallBtn>
          {pending && <Loader2 className="size-4 animate-spin self-center text-ink-3" />}
        </div>
      )}
      {moving && (
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-soft/60 p-2.5">
          <div className="col-span-3 sm:col-span-1"><Label htmlFor={`mv-d-${a.id}`}>Day</Label><Input id={`mv-d-${a.id}`} type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div><Label htmlFor={`mv-t-${a.id}`}>Time</Label><Input id={`mv-t-${a.id}`} type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
          <div className="col-span-2 sm:col-span-1"><Label htmlFor={`mv-m-${a.id}`}>Length</Label>
            <Select id={`mv-m-${a.id}`} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              {[...new Set([...LENGTHS, a.minutes])].sort((x, y) => x - y).map((m) => <option key={m} value={m}>{`${m} min`}</option>)}
            </Select>
          </div>
          <Button size="sm" className="col-span-3" onClick={move} disabled={pending || !date || !time}><MoveRight className="size-4" />Move appointment</Button>
        </div>
      )}
    </li>
  );
}

function SmallBtn({ children, danger, ...props }: ComponentProps<"button"> & { danger?: boolean }) {
  return <button type="button" {...props} className={cn("inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] font-medium ring-1 transition disabled:opacity-50 [&_svg]:size-3.5", danger ? "text-bad ring-bad/25 hover:bg-bad-soft" : "text-ink-2 ring-line hover:bg-soft")}>{children}</button>;
}

function AddAppointment(p: { day: string; siteId: string; tz: string; plan: DayPlan; services: { name: string; minutes: number }[]; onClose: () => void; onError: (t: string) => void; onAppts: (fn: (a: CalendarAppointment[]) => CalendarAppointment[]) => void }) {
  const [pending, start] = useTransition();
  const [f, setF] = useState({ time: p.plan.open ? p.plan.from : "09:00", minutes: p.services[0]?.minutes ?? 60, service: p.services.length === 1 ? p.services[0].name : "", name: "", phone: "", email: "", note: "" });
  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await addAppointment(p.siteId, { date: p.day, ...f });
      if (!r.ok) return p.onError(r.error);
      p.onAppts((x) => [...x, r.appointment]);
      p.onClose();
    });
  };
  return (
    <form onSubmit={submit} className="mb-3 space-y-3 rounded-xl bg-soft/60 p-3 ring-1 ring-line">
      <div className="grid grid-cols-2 gap-2">
        <div><Label htmlFor="ap-time">Time</Label><Input id="ap-time" type="time" required value={f.time} onChange={(e) => set({ time: e.target.value })} /></div>
        <div><Label htmlFor="ap-len">Length</Label>
          <Select id="ap-len" value={f.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })}>
            {[...new Set([...LENGTHS, f.minutes])].sort((x, y) => x - y).map((m) => <option key={m} value={m}>{`${m} min`}</option>)}
          </Select>
        </div>
      </div>
      <div><Label htmlFor="ap-name">Customer&apos;s name</Label><Input id="ap-name" required maxLength={200} value={f.name} onChange={(e) => set({ name: e.target.value })} /></div>
      <div>
        <Label htmlFor="ap-svc">What for</Label>
        <Input id="ap-svc" list="ap-services" maxLength={80} value={f.service} placeholder="Appointment" onChange={(e) => {
          const s = p.services.find((x) => x.name === e.target.value);
          set({ service: e.target.value, ...(s ? { minutes: s.minutes } : {}) });
        }} />
        <datalist id="ap-services">{p.services.map((s) => <option key={s.name} value={s.name} />)}</datalist>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div><Label htmlFor="ap-phone">Phone</Label><Input id="ap-phone" type="tel" maxLength={50} value={f.phone} onChange={(e) => set({ phone: e.target.value })} /></div>
        <div><Label htmlFor="ap-email">Email</Label><Input id="ap-email" type="email" maxLength={254} value={f.email} onChange={(e) => set({ email: e.target.value })} /></div>
      </div>
      <div><Label htmlFor="ap-note">Note</Label><Textarea id="ap-note" rows={2} maxLength={2000} value={f.note} onChange={(e) => set({ note: e.target.value })} /></div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>{pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}Add appointment</Button>
        <Button type="button" size="sm" variant="ghost" onClick={p.onClose}>Cancel</Button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------ what Dot knows, and what's coming */

function DotKnows({ changes, weekly }: { changes: string[]; weekly: DayHours[] }) {
  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <EmployeeAvatar id="dot" className="w-[4.5rem]" />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold">What Dot knows</p>
          <p className="text-[12.5px] text-ink-3">She reads this before every reply, so she never offers a day you&apos;re closed.</p>
        </div>
      </div>
      <p className="mt-4 text-[12px] font-semibold uppercase tracking-wide text-ink-3">Usual hours</p>
      <p className="mt-1 text-[13.5px]">{hoursText({ ...DEFAULT_RECEPTION, hours: weekly })}</p>
      <p className="mt-4 text-[12px] font-semibold uppercase tracking-wide text-ink-3">Next 4 weeks</p>
      {changes.length ? (
        <ul className="mt-1.5 space-y-1.5">
          {changes.slice(0, 8).map((c) => <li key={c} className="flex gap-2 text-[13.5px]"><CalendarDays className="mt-0.5 size-4 shrink-0 text-accent" /><span>{c}</span></li>)}
          {changes.length > 8 && <li className="text-[12.5px] text-ink-3">{`and ${changes.length - 8} more`}</li>}
        </ul>
      ) : <p className="mt-1 text-[13.5px] text-ink-3">No changes. Every day is as usual.</p>}
      <Link href="/app/employees/reception" className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline">Change usual hours at Dot&apos;s desk<ChevronRight className="size-4" /></Link>
    </Card>
  );
}

function AutoBooking({ bookingsOn }: { bookingsOn: boolean }) {
  return (
    <Card className="p-5">
      <p className="flex items-center gap-2 text-[15px] font-semibold"><Sparkles className="size-4.5 text-accent" />Dot booking for you<Badge tone="neutral">Coming soon</Badge></p>
      <p className="mt-1.5 text-[13.5px] text-ink-2">Once Dot is connected to your phone line and chat, she&apos;ll put appointments straight into this calendar, only on days and times you&apos;re open. Nothing is connected yet, so for now you add appointments yourself.</p>
      <div className="mt-4 rounded-xl bg-soft/60 p-3 ring-1 ring-line">
        {bookingsOn ? (
          <p className="flex gap-2 text-[13px]"><Check className="mt-0.5 size-4 shrink-0 text-good" /><span>Your website&apos;s booking form is on. Bookings show up here, and it never offers closed or busy days.</span></p>
        ) : (
          <>
            <p className="text-[13px] text-ink-2">Let customers book on your website too. Their bookings land in this calendar.</p>
            <Link href="/app/apps/bookings" className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline">Turn on Bookings<ChevronRight className="size-4" /></Link>
          </>
        )}
      </div>
    </Card>
  );
}
