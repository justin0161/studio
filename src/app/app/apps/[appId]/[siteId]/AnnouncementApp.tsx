"use client";

import { useState } from "react";
import { Settings2, X } from "lucide-react";
import { Card, Input, Label, Select } from "@/components/ui";
import { cleanLink, type AnnouncementSettings } from "@/lib/apps/announcement";
import { contrastText } from "@/lib/site/theme";
import { InstalledApp, SaveBar, Switch, useAppSettings, type TabDef } from "./InstalledApp";

type Tab = "setup";

/** Announcement Bar: the message, an optional button, the colour and a last day, with a live preview. */
export function AnnouncementApp(props: { siteId: string; siteName: string; enabled: boolean; editable: boolean; published: boolean; liveUrl: string; installed: string[]; initial: AnnouncementSettings; primary: string; pages: { slug: string; title: string }[] }) {
  const { siteId, editable } = props;
  const s = useAppSettings("announcement", siteId, props.initial);
  const [tab, setTab] = useState<Tab>("setup");
  const tabs: TabDef<Tab>[] = [{ id: "setup", label: "Set up", icon: Settings2 }];
  const v = s.settings;
  const badLink = Boolean(v.linkUrl) && !cleanLink(v.linkUrl);
  const bg = v.tone === "dark" ? "#111114" : v.tone === "soft" ? `color-mix(in oklab, ${props.primary} 14%, white)` : props.primary;
  const fg = v.tone === "dark" ? "#fff" : v.tone === "soft" ? "#111" : contrastText(props.primary);

  return (
    <InstalledApp appId="announcement" siteId={siteId} siteName={props.siteName} enabled={props.enabled} editable={editable} published={props.published}
      liveUrl={props.liveUrl} installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={s.notice}
      removeText="The bar disappears from the top of your website.">
      {/* Preview */}
      <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-3">Preview</p>
      <div aria-hidden className="mb-5 overflow-hidden rounded-2xl ring-1 ring-line">
        <div className="relative flex min-h-10 items-center justify-center gap-3 px-10 py-2 text-center text-[14px] font-medium" style={{ background: bg, color: fg }}>
          <span>{v.text || "Your message"}</span>
          {v.linkLabel && v.linkUrl && <span className="rounded-full px-3 py-1 text-[13px] font-semibold ring-1 ring-current/30">{v.linkLabel}</span>}
          {v.dismissible && <X className="absolute right-3 size-4 opacity-70" />}
        </div>
        <div className="flex h-24 items-center justify-between bg-white px-6"><span className="h-3 w-24 rounded bg-black/10" /><span className="flex gap-3"><span className="h-3 w-12 rounded bg-black/10" /><span className="h-3 w-12 rounded bg-black/10" /></span></div>
      </div>

      <fieldset disabled={!editable}>
        <Card className="p-5">
          <Label htmlFor="ab-text">Message</Label>
          <Input id="ab-text" maxLength={160} value={v.text} placeholder="Closed 24 to 26 December. Merry Christmas!" onChange={(e) => s.patch({ text: e.target.value })} />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="ab-label">Button text (optional)</Label><Input id="ab-label" maxLength={30} value={v.linkLabel} placeholder="Book now" onChange={(e) => s.patch({ linkLabel: e.target.value })} /></div>
            <div><Label htmlFor="ab-url">Button goes to</Label>
              <Select id="ab-url-page" aria-label="A page on your website" value={props.pages.some((p) => `/${p.slug}` === v.linkUrl || (p.slug === "" && v.linkUrl === "/")) ? v.linkUrl : "other"}
                onChange={(e) => e.target.value !== "other" && s.patch({ linkUrl: e.target.value })}>
                {props.pages.map((p) => <option key={p.slug} value={p.slug ? `/${p.slug}` : "/"}>{p.title}</option>)}
                <option value="other">Another link…</option>
              </Select>
              <Input id="ab-url" className="mt-2" maxLength={500} value={v.linkUrl} placeholder="https://… or /contact" onChange={(e) => s.patch({ linkUrl: e.target.value })} />
              {badLink && <p className="mt-1 text-[12.5px] text-bad">Use a full link starting with https:// or a page like /contact.</p>}
            </div>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="ab-tone">Colour</Label>
              <Select id="ab-tone" value={v.tone} onChange={(e) => s.patch({ tone: e.target.value === "dark" ? "dark" : e.target.value === "soft" ? "soft" : "brand" })}>
                <option value="brand">Your main colour</option><option value="dark">Dark</option><option value="soft">Soft tint</option>
              </Select></div>
            <div><Label htmlFor="ab-until">Last day to show it (optional)</Label><Input id="ab-until" type="date" value={v.until} onChange={(e) => s.patch({ until: e.target.value })} /></div>
          </div>
          <label className="mt-4 flex items-center gap-3">
            <Switch checked={v.dismissible} onChange={() => s.patch({ dismissible: !v.dismissible })} label="Visitors can close it" disabled={!editable} />
            <span className="text-[13.5px] font-medium">Visitors can close it</span>
          </label>
        </Card>
      </fieldset>
      <SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} />
    </InstalledApp>
  );
}
