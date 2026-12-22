"use client";

import { useState, useTransition } from "react";
import { Download, Mail, Search, Settings2, Trash2, Users } from "lucide-react";
import { Button, Card, Input, Label, Select, Textarea } from "@/components/ui";
import type { SignupSettings } from "@/lib/apps/signups";
import { toCsv } from "@/lib/apps/contacts";
import { deleteSubscriber } from "@/app/actions/app-data";
import { cn } from "@/lib/utils";
import { appById } from "@/lib/apps/catalog";
import { contrastText } from "@/lib/site/theme";
import { downloadCsv, Empty, fmtDate, Hint, InstalledApp, SaveBar, Switch, useAppSettings, type TabDef } from "./InstalledApp";

export type SubscriberRow = { id: string; email: string; name: string | null; source: string | null; created_at: string };
type Tab = "list" | "design";

export function SignupsApp(props: {
  siteId: string; siteName: string; enabled: boolean; editable: boolean; published: boolean; liveUrl: string; installed: string[];
  initial: SignupSettings; rows: SubscriberRow[]; primary: string; now: number;
}) {
  const { siteId, editable } = props;
  const s = useAppSettings("signups", siteId, props.initial);
  const [rows, setRows] = useState(props.rows);
  const [tab, setTab] = useState<Tab>(props.rows.length ? "list" : "design");
  const [q, setQ] = useState("");
  const [, start] = useTransition();
  const shown = rows.filter((r) => !q || r.email.includes(q.toLowerCase()) || (r.name ?? "").toLowerCase().includes(q.toLowerCase()));
  const week = rows.filter((r) => Date.parse(r.created_at) > props.now - 7 * 86_400_000).length;

  const remove = (id: string) => confirm("Remove this subscriber from your list?") && start(async () => {
    const r = await deleteSubscriber(id);
    if (!r.ok) return s.setNotice({ tone: "bad", text: r.error });
    setRows((x) => x.filter((y) => y.id !== id));
  });
  const exportCsv = () => downloadCsv(`${props.siteName.replace(/[^\w-]+/g, "-").toLowerCase()}-subscribers.csv`,
    toCsv([["Email", "Name", "Signed up on page", "Date"], ...rows.map((r) => [r.email, r.name, r.source, r.created_at.slice(0, 10)])]));

  const tabs: TabDef<Tab>[] = [{ id: "list", label: "Subscribers", icon: Users, count: rows.length }, { id: "design", label: "Design", icon: Settings2 }];

  return (
    <InstalledApp appId="signups" siteId={siteId} siteName={props.siteName} enabled={props.enabled} editable={editable} published={props.published}
      liveUrl={props.liveUrl} installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={s.notice}
      removeText="The popup disappears and your subscriber list is deleted. Download it first if you want to keep it."
      actions={rows.length > 0 ? <Button variant="secondary" onClick={exportCsv}><Download className="size-4" />Download CSV</Button> : undefined}>
      {tab === "design" ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_400px]">
          <fieldset disabled={!editable} className="space-y-5">
            <Card className="p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div><Label>Style</Label><Select value={s.settings.style} onChange={(e) => s.patch({ style: e.target.value === "bar" ? "bar" : "popup" })}><option value="popup">Popup in the middle</option><option value="bar">Bar across the top</option></Select></div>
                <div><Label>Appears after</Label><Select value={s.settings.delay} onChange={(e) => s.patch({ delay: Number(e.target.value) })}>{[0, 3, 5, 8, 12, 20, 30, 60].map((d) => <option key={d} value={d}>{d === 0 ? "Straight away" : `${d} seconds`}</option>)}</Select></div>
              </div>
              <div className="mt-4"><Label>Headline</Label><Input value={s.settings.headline} maxLength={80} onChange={(e) => s.patch({ headline: e.target.value })} /></div>
              <div className="mt-4"><Label>Message</Label><Textarea rows={2} maxLength={240} value={s.settings.text} onChange={(e) => s.patch({ text: e.target.value })} /></div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div><Label>Button text</Label><Input value={s.settings.button} maxLength={30} onChange={(e) => s.patch({ button: e.target.value })} /></div>
                <div><Label>Reward code (optional)</Label><Input value={s.settings.offer} maxLength={40} placeholder="WELCOME10" onChange={(e) => s.patch({ offer: e.target.value })} /></div>
              </div>
              <div className="mt-4"><Label>Thank-you message</Label><Input value={s.settings.thanks} maxLength={160} onChange={(e) => s.patch({ thanks: e.target.value })} /></div>
              <label className="mt-4 flex items-center gap-3">
                <Switch checked={s.settings.askName} onChange={() => s.patch({ askName: !s.settings.askName })} label="Ask for a first name" disabled={!editable} />
                <span className="text-[13.5px] font-medium">Ask for a first name too (popup only)</span>
              </label>
              {s.settings.offer && <p className="mt-4 rounded-xl bg-warn-soft px-3.5 py-2.5 text-[12.5px] text-warn">The reward code is shown to everyone who signs up. Make sure it&apos;s set up wherever customers will use it.</p>}
            </Card>
            {appById("automations") && !props.installed.includes("automations") && <Hint href="/app/apps/automations">Send every new subscriber to Mailchimp, Klaviyo or Google Sheets with <strong>Automations</strong> and Zapier.</Hint>}
          </fieldset>
          <Preview s={s.settings} primary={props.primary} />
          <div className="lg:col-span-2"><SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} /></div>
        </div>
      ) : (
        <>
          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-panel p-4 shadow-card"><p className="text-[12.5px] font-medium text-ink-3">Subscribers</p><p className="mt-1 text-[1.6rem] font-semibold tabular-nums">{rows.length}</p></div>
            <div className="rounded-2xl bg-panel p-4 shadow-card"><p className="text-[12.5px] font-medium text-ink-3">Joined this week</p><p className="mt-1 text-[1.6rem] font-semibold tabular-nums">{week}</p></div>
            <div className="rounded-2xl bg-panel p-4 shadow-card"><p className="text-[12.5px] font-medium text-ink-3">Shown as</p><p className="mt-1 text-[15px] font-semibold">{s.settings.style === "bar" ? "Top bar" : "Popup"}{s.settings.offer ? " with a reward" : ""}</p></div>
          </div>
          {rows.length === 0 ? (
            <Empty icon={Mail} title="No subscribers yet" text={props.published ? "People who sign up through the popup on your website appear here." : "Publish your website and the popup starts collecting subscribers."} />
          ) : (
            <Card>
              <div className="border-b border-line p-3">
                <div className="relative max-w-xs"><Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="h-9 ps-9" aria-label="Search subscribers" /></div>
              </div>
              <ul className="divide-y divide-line">
                {shown.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-soft text-[12px] font-semibold uppercase text-ink-2">{(r.name || r.email).charAt(0)}</span>
                    <div className="min-w-0 flex-1"><p className="truncate text-[14px] font-medium">{r.email}</p><p className="truncate text-[12px] text-ink-3">{r.name ? `${r.name} · ` : ""}{r.source || "/"}</p></div>
                    <span className="hidden text-[12.5px] text-ink-3 sm:block">{fmtDate(r.created_at)}</span>
                    {editable && <button onClick={() => remove(r.id)} aria-label={`Remove ${r.email}`} className="rounded-lg p-2 text-ink-3 hover:bg-soft hover:text-bad"><Trash2 className="size-4" /></button>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </InstalledApp>
  );
}

function Preview({ s, primary }: { s: SignupSettings; primary: string }) {
  return (
    <div className="lg:sticky lg:top-24 lg:self-start">
      <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-3">Preview</p>
      <div className="overflow-hidden rounded-2xl bg-[#e9e9ee] p-4 ring-1 ring-line" aria-hidden>
        {s.style === "bar" ? (
          <div className="rounded-lg bg-[#111] px-4 py-3 text-white">
            <p className="text-[13px] font-semibold">{s.headline}</p>
            <div className="mt-2 flex gap-2"><span className="h-8 flex-1 rounded-lg bg-white/10" /><span className="flex h-8 items-center rounded-full px-3 text-[12px] font-semibold" style={{ background: primary, color: contrastText(primary) }}>{s.button}</span></div>
          </div>
        ) : (
          <div className="theme-light mx-auto max-w-[300px] overflow-hidden rounded-2xl bg-white text-[#111] shadow-xl">
            <div className="h-14" style={{ background: primary }} />
            <div className="px-5 pb-5 pt-4 text-center">
              <p className="text-[16px] font-semibold leading-tight">{s.headline}</p>
              {s.text && <p className="mt-1.5 text-[12px] leading-relaxed text-black/60">{s.text}</p>}
              {s.askName && <span className="mt-3 block h-8 rounded-lg border border-black/10" />}
              <span className={cn("block h-8 rounded-lg border border-black/10", s.askName ? "mt-2" : "mt-3")} />
              <span className="mt-2 flex h-9 items-center justify-center rounded-full text-[12.5px] font-semibold" style={{ background: primary, color: contrastText(primary) }}>{s.button}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
