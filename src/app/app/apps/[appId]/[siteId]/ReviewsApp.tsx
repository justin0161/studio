"use client";

import { TEAM_ON } from "@/lib/features";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, EyeOff, Inbox, Loader2, MessageSquareReply, Settings2, Sparkles, Star, Trash2 } from "lucide-react";
import { Button, buttonClass, Card, Input, Label, Select, Textarea } from "@/components/ui";
import { REVIEW_STATUS, type ReviewSettings, type ReviewStatus } from "@/lib/apps/reviews";
import { deleteReview, replyToReview, setReviewStatus } from "@/app/actions/app-data";
import { cn } from "@/lib/utils";
import { appById } from "@/lib/apps/catalog";
import { Empty, fmtDate, Hint, InstalledApp, SaveBar, Switch, useAppSettings, type TabDef } from "./InstalledApp";

export type ReviewRow = { id: string; rating: number; name: string; email: string | null; body: string; reply: string | null; status: ReviewStatus; created_at: string };
type Tab = "pending" | "approved" | "hidden" | "settings";

function Stars({ n, size = "text-[15px]" }: { n: number; size?: string }) {
  return <span className={cn("tracking-[1px]", size)} aria-label={`${n} stars`}>{[1, 2, 3, 4, 5].map((i) => <span key={i} aria-hidden className={i <= n ? "text-[#f59e0b]" : "text-ink/15"}>★</span>)}</span>;
}

export function ReviewsApp(props: {
  siteId: string; siteName: string; enabled: boolean; editable: boolean; published: boolean; liveUrl: string; installed: string[];
  initial: ReviewSettings; rows: ReviewRow[];
}) {
  const { siteId, editable } = props;
  const s = useAppSettings("reviews", siteId, props.initial);
  const [rows, setRows] = useState(props.rows);
  const [tab, setTab] = useState<Tab>(props.rows.some((r) => r.status === "pending") ? "pending" : "approved");
  const [busy, setBusy] = useState<string | null>(null);
  const [replying, setReplying] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [, start] = useTransition();

  const published = rows.filter((r) => r.status === "approved");
  const avg = published.length ? published.reduce((a, r) => a + r.rating, 0) / published.length : 0;
  const count = (st: ReviewStatus) => rows.filter((r) => r.status === st).length;

  const act = (id: string, fn: () => Promise<{ ok: boolean; error?: string }>, after: () => void) => start(async () => {
    setBusy(id);
    const r = await fn();
    setBusy(null);
    if (!r.ok) return s.setNotice({ tone: "bad", text: r.error ?? "Something went wrong." });
    after();
  });
  const setStatus = (id: string, status: ReviewStatus) => act(id, () => setReviewStatus(id, status), () => setRows((x) => x.map((r) => (r.id === id ? { ...r, status } : r))));

  const tabs: TabDef<Tab>[] = [
    { id: "pending", label: "To approve", icon: Inbox, count: count("pending") },
    { id: "approved", label: "Published", icon: Check, count: count("approved") },
    { id: "hidden", label: "Hidden", icon: EyeOff },
    { id: "settings", label: "Settings", icon: Settings2 },
  ];
  const list = rows.filter((r) => r.status === tab);

  return (
    <InstalledApp appId="reviews" siteId={siteId} siteName={props.siteName} enabled={props.enabled} editable={editable} published={props.published}
      liveUrl={props.liveUrl} installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={s.notice}
      removeText="The rating badge disappears and every review is deleted.">
      {tab === "settings" ? (
        <>
          <fieldset disabled={!editable} className="grid gap-5 lg:grid-cols-2">
            <Card className="p-5">
              <p className="text-[15px] font-semibold">On your website</p>
              <label className="mt-4 flex items-start gap-3">
                <Switch checked={s.settings.badge} onChange={() => s.patch({ badge: !s.settings.badge })} label="Show the rating badge" disabled={!editable} />
                <span><span className="block text-[13.5px] font-medium">Show the rating badge on every page</span><span className="text-[12.5px] text-ink-3">Off: only links to <code className="rounded bg-soft px-1">#reviews</code> open your reviews.</span></span>
              </label>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div><Label>Badge position</Label><Select value={s.settings.position} onChange={(e) => s.patch({ position: e.target.value === "right" ? "right" : "left" })}><option value="left">Bottom left</option><option value="right">Bottom right</option></Select></div>
                <div><Label>Button text</Label><Input value={s.settings.ask} maxLength={40} onChange={(e) => s.patch({ ask: e.target.value })} /></div>
              </div>
              <div className="mt-4"><Label>Heading</Label><Input value={s.settings.title} maxLength={80} onChange={(e) => s.patch({ title: e.target.value })} /></div>
            </Card>
            <Card className="p-5">
              <p className="text-[15px] font-semibold">Publishing</p>
              <p className="mt-0.5 text-[13px] text-ink-3">New reviews wait for you unless you choose otherwise.</p>
              <div className="mt-4 space-y-2">
                {([["none", "I'll approve every review"], ["4", "Publish 4 and 5 star reviews straight away"], ["all", "Publish every review straight away"]] as const).map(([v, label]) => (
                  <label key={v} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-[13.5px] transition", s.settings.autoApprove === v ? "border-accent bg-accent-soft/50" : "border-line hover:border-line-2")}>
                    <input type="radio" name="auto" checked={s.settings.autoApprove === v} onChange={() => s.patch({ autoApprove: v })} className="accent-[var(--accent)]" />{label}
                  </label>
                ))}
              </div>
            </Card>
          </fieldset>
          <SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} />
        </>
      ) : (
        <>
          <div className="mb-5 grid gap-3 sm:grid-cols-[auto_1fr]">
            <div className="rounded-2xl bg-panel p-5 shadow-card sm:min-w-[220px]">
              <p className="text-[12.5px] font-medium text-ink-3">Average rating</p>
              <p className="mt-1 text-[2.4rem] font-semibold leading-none tracking-tight">{published.length ? avg.toFixed(1) : "–"}</p>
              <Stars n={Math.round(avg)} size="text-[18px]" />
              <p className="mt-1 text-[12.5px] text-ink-3">{published.length} published</p>
            </div>
            <div className="rounded-2xl bg-panel p-5 shadow-card">
              {[5, 4, 3, 2, 1].map((n) => {
                const c = published.filter((r) => r.rating === n).length;
                return (
                  <div key={n} className="flex items-center gap-3 py-0.5 text-[12.5px]">
                    <span className="w-8 text-ink-3">{n} ★</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-soft"><span className="block h-full rounded-full bg-[#f59e0b] transition-all" style={{ width: `${published.length ? (c / published.length) * 100 : 0}%` }} /></span>
                    <span className="w-6 text-end tabular-nums text-ink-3">{c}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mb-5 grid gap-2">
            {appById("automations") && !props.installed.includes("automations") && <Hint href="/app/apps/automations">Use <strong>Automations</strong> to publish great reviews automatically and flag unhappy customers for a follow-up.</Hint>}
            {!props.installed.includes("seo") && <Hint href="/app/apps/seo">Add <strong>SEO Booster</strong> and your average rating is included in your business details for search engines.</Hint>}
          </div>
          {list.length === 0 ? (
            <Empty icon={Star} title={tab === "pending" ? "Nothing waiting for approval" : tab === "approved" ? "No published reviews yet" : "No hidden reviews"}
              text={tab === "approved" ? "Reviews visitors leave through the badge on your website appear under To approve first." : "You're all caught up."} />
          ) : (
            <div className="space-y-3">
              {list.map((r) => (
                <Card key={r.id} className="p-5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Stars n={r.rating} />
                    <p className="text-[14.5px] font-semibold">{r.name}</p>
                    {r.email && <a href={`mailto:${r.email}`} className="text-[12.5px] text-ink-3 hover:text-accent">{r.email}</a>}
                    <span className="ms-auto text-[12px] text-ink-3">{fmtDate(r.created_at)}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-ink-2">{r.body}</p>
                  {r.reply && replying !== r.id && <p className="mt-3 border-s-2 border-accent ps-3 text-[13px] text-ink-3"><span className="font-semibold text-ink-2">Your reply: </span>{r.reply}</p>}
                  {replying === r.id && (
                    <div className="mt-3 space-y-2">
                      <Textarea autoFocus rows={2} maxLength={2000} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Thank them, or answer their concern. Shown under the review." />
                      <div className="flex gap-2">
                        <Button size="sm" variant="primary" onClick={() => act(r.id, () => replyToReview(r.id, draft), () => { setRows((x) => x.map((y) => (y.id === r.id ? { ...y, reply: draft.trim() || null } : y))); setReplying(null); })}>Save reply</Button>
                        <Button size="sm" variant="ghost" onClick={() => setReplying(null)}>Cancel</Button>
                      </div>
                    </div>
                  )}
                  {editable && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                      {busy === r.id ? <Loader2 className="size-4 animate-spin text-ink-3" /> : (
                        <>
                          {r.status !== "approved" && <Button size="sm" variant="primary" onClick={() => setStatus(r.id, "approved")}><Check className="size-3.5" />Publish</Button>}
                          {r.status !== "hidden" && <Button size="sm" variant="secondary" onClick={() => setStatus(r.id, "hidden")}><EyeOff className="size-3.5" />Hide</Button>}
                          {replying !== r.id && <Button size="sm" variant="ghost" onClick={() => { setReplying(r.id); setDraft(r.reply ?? ""); }}><MessageSquareReply className="size-3.5" />{r.reply ? "Edit reply" : "Reply"}</Button>}
                          {TEAM_ON && replying !== r.id && !r.reply && <Link href={`/app/employees/review?review=${r.id}`} className={buttonClass("ghost", "sm")}><Sparkles className="size-3.5 text-orange-600" />Ask Millie</Link>}
                          <Button size="sm" variant="ghost" className="ms-auto text-bad" aria-label="Delete review" onClick={() => confirm("Delete this review for good?") && act(r.id, () => deleteReview(r.id), () => setRows((x) => x.filter((y) => y.id !== r.id)))}><Trash2 className="size-3.5" /></Button>
                        </>
                      )}
                      <span className={cn("rounded-full px-2 py-0.5 text-[11.5px] font-semibold", REVIEW_STATUS[r.status].tone, busy === r.id ? "" : "order-first sm:order-none")}>{REVIEW_STATUS[r.status].label}</span>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </InstalledApp>
  );
}
