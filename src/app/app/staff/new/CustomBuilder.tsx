"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Loader2, Plus, Sparkles, Trash2, XCircle } from "lucide-react";
import { CustomGhost } from "@/components/employees/CustomGhost";
import { deleteCustomEmployee, saveCustomEmployee } from "@/app/actions/custom-employees";
import {
  ACCESSORIES, ACCESSORY_CHOICES, COLORS, COLOR_IDS, DEFAULT_LOOK, EXPRESSIONS, EXPRESSION_IDS, SKILLS, customHref, introFor, lookFrom, planJob, skillName, titleFor,
  type Alternative, type CustomEmployee, type CustomLook, type SkillId,
} from "@/lib/employees/custom";
import { cn } from "@/lib/utils";

const JOB_IDEAS = ["Take bookings and collect reviews", "Send quotes and take deposits", "Help me get found on Google and get more customers", "Answer the phone and post on Instagram"];
const NAMES = ["Bea", "Finn", "Ruby", "Alfie", "Nova", "Otis", "Ivy", "Rex", "Mabel", "Jude"];

export function CustomBuilder({ editing, canEdit, full }: { editing: CustomEmployee | null; canEdit: boolean; full: boolean }) {
  const router = useRouter();
  const [brief, setBrief] = useState(editing?.brief ?? "");
  const [skills, setSkills] = useState<SkillId[]>(editing?.skills ?? []);
  const [touchedSkills, setTouchedSkills] = useState(Boolean(editing));
  const [lookText, setLookText] = useState("");
  const [look, setLook] = useState<CustomLook>(editing?.look ?? DEFAULT_LOOK);
  const [name, setName] = useState(editing?.name ?? "");
  const [job, setJob] = useState(editing?.job ?? "");
  const [touchedJob, setTouchedJob] = useState(Boolean(editing));
  const [personality, setPersonality] = useState(editing?.personality ?? "");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const plan = useMemo(() => planJob(brief), [brief]);
  // Until they pick skills by hand, the skills follow what they wrote.
  const chosen = touchedSkills ? skills : plan.skills;
  const title = touchedJob ? job : titleFor(chosen);
  const shownName = name.trim() || "Your employee";
  const intro = introFor(shownName, chosen);
  const c = COLORS[look.color];

  const toggle = (id: SkillId) => {
    setTouchedSkills(true);
    setSkills(() => {
      const base = touchedSkills ? skills : plan.skills;
      return base.includes(id) ? base.filter((s) => s !== id) : [...base, id].slice(0, 6);
    });
  };
  const describeLook = (v: string) => { setLookText(v); setLook((l) => ({ ...l, ...lookFrom(v) })); };

  const save = () => start(async () => {
    setError("");
    const r = await saveCustomEmployee({ id: editing?.id, name: name.trim() || NAMES[Math.floor(Math.random() * NAMES.length)], job: title, brief, look, skills: chosen, personality });
    if (!r.ok) { setError(r.error); return; }
    router.push(customHref(r.id));
    router.refresh();
  });
  const remove = () => {
    if (!editing || !confirm(`Let ${editing.name} go? Their chats will be deleted too.`)) return;
    start(async () => {
      const r = await deleteCustomEmployee(editing.id);
      if (!r.ok) { setError(r.error); return; }
      router.push("/app/staff");
      router.refresh();
    });
  };

  const ready = chosen.length > 0 && canEdit && (!full || Boolean(editing));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      <div className="space-y-5">
        {/* 1. The job */}
        <Section n={1} title="What should they do?" hint="In your own words. We'll match it to what Maxxe can really do, and tell you straight if something isn't possible yet.">
          <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={3} maxLength={600} aria-label="What should they do?"
            placeholder="e.g. Take bookings for my salon, collect reviews and help me get more customers"
            className="w-full resize-none rounded-2xl border border-line bg-panel px-4 py-3 text-[15px] leading-relaxed outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10" />
          {!brief && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {JOB_IDEAS.map((j) => <button key={j} type="button" onClick={() => setBrief(j)} className="rounded-full bg-soft px-3 py-1.5 text-[12.5px] font-medium text-ink-2 transition hover:text-ink">{j}</button>)}
            </div>
          )}

          {brief.trim() && (
            <div className="mt-4 space-y-3" aria-live="polite">
              {plan.skills.length > 0 && (
                <div className="rounded-2xl bg-[#ecfdf5] p-4 ring-1 ring-[#a7f3d0]">
                  <p className="flex items-center gap-2 text-[13.5px] font-semibold text-[#065f46]"><Check className="size-4" />{`${shownName} can do this`}</p>
                  <ul className="mt-2 space-y-1">
                    {plan.skills.map((s) => <li key={s} className="text-[13.5px] text-[#065f46]"><b>{skillName(s)}</b>{`: ${SKILLS.find((x) => x.id === s)!.does}`}</li>)}
                  </ul>
                </div>
              )}
              {plan.cant.map((h) => <CantCard key={h.topic} topic={h.topic} reason={h.reason} alternatives={h.alternatives} chosen={chosen} onAdd={toggle} />)}
              {plan.unknown && <CantCard topic="That isn't something we can do yet" reason={plan.unknown.reason} alternatives={plan.unknown.alternatives} chosen={chosen} onAdd={toggle} />}
            </div>
          )}

          <div className="mt-4">
            <p className="text-[12.5px] font-semibold text-ink-2">Their skills <span className="font-normal text-ink-3">(tap to add or remove, up to 6)</span></p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SKILLS.map((s) => {
                const on = chosen.includes(s.id);
                return (
                  <button key={s.id} type="button" onClick={() => toggle(s.id)} aria-pressed={on} title={s.does}
                    className={cn("inline-flex h-8 items-center gap-1 rounded-full px-3 text-[12.5px] font-medium ring-1 ring-inset transition", on ? "bg-ink text-on-ink ring-ink" : "bg-panel text-ink-2 ring-line hover:text-ink")}>
                    {on ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}{skillName(s.id)}
                  </button>
                );
              })}
            </div>
          </div>
        </Section>

        {/* 2. The look */}
        <Section n={2} title="What do they look like?" hint="Describe them, or pick below.">
          <input value={lookText} onChange={(e) => describeLook(e.target.value)} maxLength={160} aria-label="Describe their look"
            placeholder="e.g. Navy, with glasses and a cheeky grin"
            className="h-12 w-full rounded-2xl border border-line bg-panel px-4 text-[15px] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10" />
          <p className="mt-4 text-[12.5px] font-semibold text-ink-2">Colour</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {COLOR_IDS.map((id) => (
              <button key={id} type="button" onClick={() => setLook((l) => ({ ...l, color: id }))} aria-pressed={look.color === id} aria-label={COLORS[id].label} title={COLORS[id].label}
                className={cn("size-9 rounded-full ring-offset-2 ring-offset-panel transition", look.color === id ? "ring-2 ring-ink" : "hover:scale-105")}
                style={{ background: `linear-gradient(150deg, ${COLORS[id].sheen}, ${COLORS[id].body} 55%, ${COLORS[id].line})` }} />
            ))}
          </div>
          <p className="mt-4 text-[12.5px] font-semibold text-ink-2">Wearing</p>
          <div className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-9">
            {ACCESSORY_CHOICES.map((id) => (
              <button key={id} type="button" onClick={() => setLook((l) => ({ ...l, accessory: id }))} aria-pressed={look.accessory === id} title={ACCESSORIES[id]}
                className={cn("flex flex-col items-center gap-0.5 rounded-xl p-1.5 text-[10.5px] font-medium ring-1 ring-inset transition", look.accessory === id ? "bg-soft text-ink ring-ink" : "text-ink-3 ring-line hover:text-ink")}>
                <CustomGhost look={{ ...look, accessory: id }} name={name} still className="size-10" />
                <span className="truncate">{ACCESSORIES[id]}</span>
              </button>
            ))}
          </div>
          <p className="mt-4 text-[12.5px] font-semibold text-ink-2">Expression</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {EXPRESSION_IDS.map((id) => (
              <button key={id} type="button" onClick={() => setLook((l) => ({ ...l, expression: id }))} aria-pressed={look.expression === id}
                className={cn("h-8 rounded-full px-3 text-[12.5px] font-medium ring-1 ring-inset transition", look.expression === id ? "bg-ink text-on-ink ring-ink" : "text-ink-2 ring-line hover:text-ink")}>{EXPRESSIONS[id]}</button>
            ))}
          </div>
        </Section>

        {/* 3. Name and job */}
        <Section n={3} title="Name and job title">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block"><span className="text-[12.5px] font-semibold text-ink-2">Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="e.g. Bea"
                className="mt-1 h-11 w-full rounded-xl border border-line bg-panel px-3.5 text-[15px] outline-none focus:border-accent focus:ring-4 focus:ring-accent/10" />
            </label>
            <label className="block"><span className="text-[12.5px] font-semibold text-ink-2">Job title</span>
              <input value={title} onChange={(e) => { setTouchedJob(true); setJob(e.target.value); }} maxLength={40}
                className="mt-1 h-11 w-full rounded-xl border border-line bg-panel px-3.5 text-[15px] outline-none focus:border-accent focus:ring-4 focus:ring-accent/10" />
            </label>
          </div>
          {!name && <div className="mt-2 flex flex-wrap gap-1.5">{NAMES.slice(0, 6).map((n) => <button key={n} type="button" onClick={() => setName(n)} className="rounded-full bg-soft px-3 py-1 text-[12.5px] font-medium text-ink-2 hover:text-ink">{n}</button>)}</div>}
          <label className="mt-3 block"><span className="text-[12.5px] font-semibold text-ink-2">How should they talk? <span className="font-normal text-ink-3">(optional)</span></span>
            <input value={personality} onChange={(e) => setPersonality(e.target.value)} maxLength={160} placeholder="e.g. Friendly and straight to the point"
              className="mt-1 h-11 w-full rounded-xl border border-line bg-panel px-3.5 text-[15px] outline-none focus:border-accent focus:ring-4 focus:ring-accent/10" />
          </label>
        </Section>
      </div>

      {/* Live preview */}
      <aside className="lg:sticky lg:top-24">
        <div className="overflow-hidden rounded-[26px] bg-panel shadow-card ring-1 ring-line">
          <div className="relative grid h-56 place-items-center" style={{ background: `radial-gradient(120% 90% at 30% 15%, #fff, ${c.soft} 50%, ${c.from}55)` }}>
            <CustomGhost look={look} name={name} className="size-44" title={`${shownName}'s look`} />
          </div>
          <div className="p-5">
            <p className="text-[20px] font-bold tracking-[-0.02em] text-ink">{shownName}</p>
            <p className="text-[13.5px] font-semibold" style={{ color: c.rim }}>{title}</p>
            <div className="mt-3 rounded-2xl rounded-tl-md bg-soft px-4 py-3 text-[14px] leading-relaxed text-ink-2">
              {chosen.length ? intro.intro : "Tell me what you'd like me to do, and I'll show you what I can take on."}
            </div>
            {chosen.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{chosen.map((s) => <span key={s} className="rounded-full px-2.5 py-1 text-[11.5px] font-semibold" style={{ background: c.soft, color: c.rim }}>{skillName(s)}</span>)}</div>}
            {error && <p role="alert" className="mt-3 text-[13px] font-medium text-bad">{error}</p>}
            {full && !editing && <p className="mt-3 text-[13px] text-ink-3">{"You have 12 of your own employees, the most there's room for. Let one go to make another."}</p>}
            {!canEdit && <p className="mt-3 text-[13px] text-ink-3">{"You have view-only access, so you can't add employees."}</p>}
            <button type="button" onClick={save} disabled={!ready || pending}
              className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-ink text-[15px] font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-40">
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}{editing ? "Save changes" : `Hire ${name.trim() || "them"}`}
            </button>
            {!chosen.length && <p className="mt-2 text-center text-[12px] text-ink-3">Give them at least one skill first.</p>}
            {editing && (
              <button type="button" onClick={remove} disabled={pending} className="mt-2 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-[13px] font-medium text-ink-3 transition hover:bg-soft hover:text-bad">
                <Trash2 className="size-4" />{`Let ${editing.name} go`}
              </button>
            )}
          </div>
        </div>
        <p className="mt-3 px-2 text-[12px] leading-relaxed text-ink-3">They work like the rest of your team: chat with them on any of your websites, and they switch on and run the tools for their skills. Free on every plan.</p>
      </aside>
    </div>
  );
}

function Section({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[24px] bg-panel p-5 shadow-card ring-1 ring-line sm:p-6">
      <h2 className="flex items-center gap-2.5 text-[17px] font-bold tracking-[-0.01em] text-ink"><span className="grid size-7 place-items-center rounded-full bg-ink text-[13px] text-on-ink">{n}</span>{title}</h2>
      {hint && <p className="mt-1 text-[13.5px] text-ink-3">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function CantCard({ topic, reason, alternatives, chosen, onAdd }: { topic: string; reason: string; alternatives: Alternative[]; chosen: SkillId[]; onAdd: (s: SkillId) => void }) {
  return (
    <div className="rounded-2xl bg-[#fff7ed] p-4 ring-1 ring-[#fed7aa]">
      <p className="flex items-center gap-2 text-[13.5px] font-semibold text-[#9a3412]"><XCircle className="size-4" />{`Can't do: ${topic}`}</p>
      <p className="mt-1 text-[13.5px] leading-relaxed text-[#7c2d12]">{reason}</p>
      {alternatives.length > 0 && <p className="mt-3 text-[12px] font-semibold uppercase tracking-wide text-[#9a3412]">Best alternatives</p>}
      <ul className="mt-1.5 space-y-2">
        {alternatives.map((a) => (
          <li key={a.label} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/70 px-3 py-2">
            <span className="min-w-0 flex-1 text-[13px] text-ink-2"><b className="text-ink">{a.label}</b>{` · ${a.why}`}</span>
            {a.skill && (chosen.includes(a.skill)
              ? <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#047857]"><Check className="size-3.5" />Added</span>
              : <button type="button" onClick={() => onAdd(a.skill!)} className="inline-flex h-7 items-center gap-1 rounded-full bg-ink px-2.5 text-[12px] font-semibold text-on-ink"><Plus className="size-3" />{`Add ${skillName(a.skill)}`}</button>)}
            {a.href && <Link href={a.href} className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-[12px] font-semibold text-accent hover:underline">{a.skill ? "Or chat" : "Go"}<ArrowRight className="size-3" /></Link>}
          </li>
        ))}
      </ul>
    </div>
  );
}

