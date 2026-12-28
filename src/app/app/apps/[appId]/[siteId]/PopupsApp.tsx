"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Copy, Inbox, MessageCircle, Plus, Settings2, Trash2 } from "lucide-react";
import type { SiteDoc } from "@/lib/site/schema";
import { PopupsChat, type ChatQuestion } from "./PopupsChat";
import { Card, Input, Label, Select, Textarea } from "@/components/ui";
import { PopupCard } from "@/components/site/apps/Popups";
import { MAX_POPUPS, POPUP_KINDS, newPopupId, popupFromKind, reachable, triggerLabel, type Popup, type PopupKind, type PopupSettings } from "@/lib/apps/popups";
import { cn } from "@/lib/utils";
import { InstalledApp, SaveBar, Switch, useAppSettings, type TabDef } from "./InstalledApp";

type Tab = "popups" | "chat" | "leads";
export type PopupLead = { id: string; name: string | null; email: string | null; phone: string | null; created_at: string; popup: string };

const when = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

/** Poppy's desk: make popups from ready-made ones, see exactly how they look, and see who answered. */
export function PopupsApp(props: {
  siteId: string; siteName: string; enabled: boolean; editable: boolean; published: boolean; liveUrl: string; installed: string[];
  initial: PopupSettings; primary: string; brand: string; pages: { slug: string; title: string }[]; leads: PopupLead[]; doc: SiteDoc; questions: ChatQuestion[];
}) {
  const { siteId, editable } = props;
  const s = useAppSettings("popups", siteId, props.initial);
  const [tab, setTab] = useState<Tab>("popups");
  const list = s.settings.popups;
  const [openId, setOpenId] = useState<string | null>(list[0]?.id ?? null);
  const open = list.find((p) => p.id === openId) ?? null;
  const counts = new Map<string, number>();
  for (const l of props.leads) counts.set(l.popup, (counts.get(l.popup) ?? 0) + 1);
  const tabs: TabDef<Tab>[] = [{ id: "popups", label: "Popups", icon: Settings2, count: list.length }, { id: "chat", label: "Website chat", icon: MessageCircle }, { id: "leads", label: "Leads", icon: Inbox, count: props.leads.length }];

  const setList = (popups: Popup[]) => s.patch({ popups });
  const edit = (patch: Partial<Popup>) => open && setList(list.map((p) => (p.id === open.id ? { ...p, ...patch } : p)));
  const add = (kind: PopupKind) => {
    const p = popupFromKind(kind, props.brand, newPopupId());
    // Only one shows at a time, so a new one starts switched off when another is already on.
    if (list.some((x) => x.on)) p.on = false;
    setList([...list, p]); setOpenId(p.id);
  };
  const remove = (id: string) => { const next = list.filter((p) => p.id !== id); setList(next); setOpenId(next[0]?.id ?? null); };
  const copy = (p: Popup) => { const c = { ...p, id: newPopupId(), name: `${p.name} copy`.slice(0, 40), on: false }; setList([...list, c]); setOpenId(c.id); };

  return (
    <InstalledApp appId="popups" siteId={siteId} siteName={props.siteName} enabled={props.enabled} editable={editable} published={props.published}
      liveUrl={props.liveUrl} installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={s.notice}
      removeText="Popups stop showing on your website. Leads you already have stay in Enquiries.">
      {tab === "chat" ? (
        <PopupsChat chat={s.settings.chat} onChange={(chat) => s.patch({ chat })} doc={props.doc} primary={props.primary} brand={props.brand}
          questions={props.questions} editable={editable} published={props.published} />
      ) : tab === "leads" ? (
        <Card className="overflow-hidden">
          {props.leads.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-[15px] font-semibold">No leads from popups or the chat yet</p>
              <p className="mt-1 text-[13.5px] text-ink-3">When someone answers a popup or leaves their details in the chat, they show up here and in Enquiries.</p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {props.leads.map((l) => (
                <li key={l.id} className="flex items-center gap-3 px-5 py-3">
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-[#fdf2f8] text-[13px] font-semibold text-[#be185d]">{(l.name || l.email || "?").trim()[0]?.toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium">{l.name || l.email || l.phone}</p>
                    <p className="truncate text-[12.5px] text-ink-3">{[l.name ? l.email : null, l.phone].filter(Boolean).join(" · ") || " "}</p>
                  </div>
                  <span className="hidden shrink-0 rounded-full bg-soft px-2 py-0.5 text-[11.5px] font-medium text-ink-2 sm:inline">{l.popup === "chat" ? "Website chat" : list.find((p) => p.id === l.popup)?.name ?? "Popup"}</span>
                  <span className="shrink-0 text-[12px] text-ink-3">{when(l.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-line px-5 py-3"><Link href="/app/leads" className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent">Open Enquiries<ArrowUpRight className="size-3.5" /></Link></div>
        </Card>
      ) : (
        <fieldset disabled={!editable} className="space-y-5">
          {/* Your popups */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((p) => (
              <div key={p.id} role="button" tabIndex={0} onClick={() => setOpenId(p.id)} onKeyDown={(e) => e.key === "Enter" && setOpenId(p.id)}
                className={cn("cursor-pointer rounded-2xl bg-panel p-4 text-start ring-1 transition", p.id === openId ? "ring-2 ring-accent" : "ring-line hover:ring-ink-3/40")}>
                <div className="flex items-center gap-2">
                  <p className="min-w-0 flex-1 truncate text-[14px] font-semibold">{p.name}</p>
                  <span onClick={(e) => e.stopPropagation()}><Switch checked={p.on} disabled={!editable} label={`${p.name} on or off`} onChange={() => setList(list.map((x) => (x.id === p.id ? { ...x, on: !x.on } : x)))} /></span>
                </div>
                <p className="mt-1 truncate text-[12.5px] text-ink-3">{triggerLabel(p)} · {p.pages === "all" ? "every page" : props.pages.find((x) => x.slug === (p.pages as { only: string }).only)?.title ?? "one page"}</p>
                <p className="mt-2 text-[12.5px] font-medium text-ink-2">{counts.get(p.id) ?? 0} lead{counts.get(p.id) === 1 ? "" : "s"}</p>
              </div>
            ))}
            {list.length < MAX_POPUPS && (
              <div className="rounded-2xl border border-dashed border-line p-3">
                <p className="flex items-center gap-1.5 px-1 text-[12.5px] font-semibold text-ink-2"><Plus className="size-3.5" />New popup</p>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {POPUP_KINDS.map((k) => (
                    <button key={k.id} type="button" onClick={() => add(k.id)} title={k.hint} className="rounded-xl bg-soft/70 px-2.5 py-2 text-start text-[12.5px] font-medium text-ink transition hover:bg-soft">{k.label}</button>
                  ))}
                </div>
              </div>
            )}
          </div>
          {list.filter((p) => p.on).length > 1 && <p className="rounded-xl bg-soft px-3.5 py-2.5 text-[12.5px] text-ink-2">A visitor sees one popup per visit: the first switched-on one meant for the page they&apos;re on.</p>}

          {open && (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px]">
              <div className="space-y-4">
                <Card className="p-5">
                  <div className="flex items-center gap-2">
                    <div className="flex-1"><Label htmlFor="pp-name">Name (only you see this)</Label><Input id="pp-name" maxLength={40} value={open.name} onChange={(e) => edit({ name: e.target.value })} /></div>
                  </div>
                  <div className="mt-4"><Label htmlFor="pp-head">Headline</Label><Input id="pp-head" maxLength={80} value={open.headline} onChange={(e) => edit({ headline: e.target.value })} /></div>
                  <div className="mt-4"><Label htmlFor="pp-text">A line under it</Label><Textarea id="pp-text" rows={2} maxLength={240} value={open.text} onChange={(e) => edit({ text: e.target.value })} /></div>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div><Label htmlFor="pp-btn">Button</Label><Input id="pp-btn" maxLength={30} value={open.button} onChange={(e) => edit({ button: e.target.value })} /></div>
                    <div><Label htmlFor="pp-offer">Reward code (optional)</Label><Input id="pp-offer" maxLength={40} value={open.offer} placeholder="WELCOME10" onChange={(e) => edit({ offer: e.target.value.toUpperCase() })} /></div>
                  </div>
                  <div className="mt-4"><Label htmlFor="pp-thanks">Thank-you message</Label><Input id="pp-thanks" maxLength={160} value={open.thanks} onChange={(e) => edit({ thanks: e.target.value })} /></div>
                  {open.offer && <p className="mt-3 rounded-xl bg-warn-soft px-3.5 py-2.5 text-[12.5px] text-warn">Everyone who sends their details sees this code. Make sure it works wherever customers will use it.</p>}
                </Card>

                <Card className="p-5">
                  <p className="text-[14px] font-semibold">What it asks for</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(["name", "email", "phone", "message"] as const).map((f) => {
                      const on = open.fields[f];
                      const next = { ...open.fields, [f]: !on };
                      const blocked = on && !reachable(next);
                      return (
                        <button key={f} type="button" disabled={blocked} title={blocked ? "Keep an email or phone number so you can reply" : undefined} onClick={() => edit({ fields: next })}
                          className={cn("h-9 rounded-full px-3.5 text-[13px] font-medium ring-1 transition disabled:cursor-not-allowed", on ? "bg-accent-soft text-accent ring-accent/30" : "bg-panel text-ink-2 ring-line hover:ring-ink-3/40")}>
                          {{ name: "Name", email: "Email", phone: "Phone", message: "Message" }[f]}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[12px] text-ink-3">Fewer boxes means more people fill it in. Asking for both email and phone? Either will do.</p>
                </Card>

                <Card className="p-5">
                  <p className="text-[14px] font-semibold">When and where</p>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <div><Label htmlFor="pp-trig">Show it</Label>
                      <Select id="pp-trig" value={open.trigger} onChange={(e) => edit({ trigger: e.target.value as Popup["trigger"] })}>
                        <option value="delay">After a few seconds</option><option value="scroll">Part-way down the page</option><option value="exit">When they&apos;re about to leave</option>
                      </Select></div>
                    {open.trigger === "delay" && <div><Label htmlFor="pp-delay">Seconds</Label><Input id="pp-delay" type="number" min={0} max={120} value={open.delay} onChange={(e) => edit({ delay: Math.max(0, Math.min(120, Number(e.target.value) || 0)) })} /></div>}
                    {open.trigger === "scroll" && <div><Label htmlFor="pp-scroll">How far down</Label>
                      <Select id="pp-scroll" value={String(open.scroll)} onChange={(e) => edit({ scroll: Number(e.target.value) })}>{[25, 50, 75].map((n) => <option key={n} value={n}>{n}%</option>)}</Select></div>}
                    {open.trigger === "exit" && <p className="self-end pb-2 text-[12px] text-ink-3">On phones, which have no mouse to leave with, it shows after 25 seconds.</p>}
                    <div><Label htmlFor="pp-pages">On</Label>
                      <Select id="pp-pages" value={open.pages === "all" ? "*" : open.pages.only} onChange={(e) => edit({ pages: e.target.value === "*" ? "all" : { only: e.target.value } })}>
                        <option value="*">Every page</option>{props.pages.map((p) => <option key={p.slug} value={p.slug}>Only {p.title}</option>)}
                      </Select></div>
                    <div><Label htmlFor="pp-layout">Style</Label>
                      <Select id="pp-layout" value={open.layout} onChange={(e) => edit({ layout: e.target.value === "corner" ? "corner" : "centre" })}>
                        <option value="centre">In the middle of the screen</option><option value="corner">Small, in the corner</option>
                      </Select></div>
                    <div><Label htmlFor="pp-quiet">After someone closes it</Label>
                      <Select id="pp-quiet" value={String(open.quiet)} onChange={(e) => edit({ quiet: Number(e.target.value) })}>
                        {[[1, "Ask again tomorrow"], [7, "Ask again in a week"], [30, "Ask again in a month"]].map(([n, l]) => <option key={n} value={n}>{l}</option>)}
                      </Select></div>
                  </div>
                </Card>

                <div className="flex flex-wrap gap-2">
                  {list.length < MAX_POPUPS && <button type="button" onClick={() => copy(open)} className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium text-ink-2 ring-1 ring-line hover:bg-soft"><Copy className="size-3.5" />Make a copy</button>}
                  <button type="button" onClick={() => remove(open.id)} className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium text-bad ring-1 ring-line hover:bg-bad/5"><Trash2 className="size-3.5" />Delete this popup</button>
                </div>
              </div>

              {/* Exactly what visitors will see */}
              <div className="lg:sticky lg:top-20 lg:self-start">
                <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-3">Preview</p>
                <div aria-hidden className="relative flex min-h-[460px] items-center justify-center overflow-hidden rounded-[22px] bg-[#e9eaee] p-5 ring-1 ring-line">
                  <div className="absolute inset-x-5 top-5 space-y-2 opacity-60"><div className="h-3 w-24 rounded bg-black/10" /><div className="h-20 rounded-xl bg-black/[.06]" /><div className="h-3 w-40 rounded bg-black/10" /></div>
                  {open.layout === "centre" && <div className="absolute inset-0 bg-black/25" />}
                  <div className={cn("pointer-events-none relative flex w-full", open.layout === "corner" ? "mt-auto justify-end" : "justify-center")}>
                    <PopupCard p={open} primary={props.primary} preview />
                  </div>
                </div>
                {!open.on && <p className="mt-2 text-[12.5px] text-ink-3">This popup is switched off. Turn it on above to show it on your website.</p>}
              </div>
            </div>
          )}
          {list.length === 0 && <Card className="p-8 text-center text-[14px] text-ink-3">Pick a ready-made popup above to start.</Card>}
        </fieldset>
      )}
      {tab !== "leads" && <SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} />}
    </InstalledApp>
  );
}
