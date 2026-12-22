"use client";

import { useState } from "react";
import { MessageCircle, Settings2 } from "lucide-react";
import { Card, Input, Label, Select, Textarea } from "@/components/ui";
import { cleanNumber, whatsAppLink, type WhatsAppSettings } from "@/lib/apps/whatsapp";
import { InstalledApp, SaveBar, useAppSettings, type TabDef } from "./InstalledApp";

type Tab = "setup";

/** WhatsApp Chat: the number, the first message and the button, with a live preview. */
export function WhatsAppApp(props: { siteId: string; siteName: string; enabled: boolean; editable: boolean; published: boolean; liveUrl: string; installed: string[]; initial: WhatsAppSettings }) {
  const { siteId, editable } = props;
  const s = useAppSettings("whatsapp", siteId, props.initial);
  const [tab, setTab] = useState<Tab>("setup");
  const [typed, setTyped] = useState(props.initial.number ? `+${props.initial.number}` : "");
  const number = cleanNumber(typed);
  const tabs: TabDef<Tab>[] = [{ id: "setup", label: "Set up", icon: Settings2 }];

  return (
    <InstalledApp appId="whatsapp" siteId={siteId} siteName={props.siteName} enabled={props.enabled} editable={editable} published={props.published}
      liveUrl={props.liveUrl} installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={s.notice}
      removeText="The WhatsApp button disappears from your website. Your chats stay in WhatsApp.">
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <fieldset disabled={!editable} className="space-y-5">
          <Card className="p-5">
            <Label htmlFor="wa-number">Your WhatsApp number</Label>
            <Input id="wa-number" inputMode="tel" value={typed} placeholder="+44 7700 900123"
              onChange={(e) => { setTyped(e.target.value); s.patch({ number: cleanNumber(e.target.value) }); }} />
            <p className="mt-1.5 text-[12.5px] text-ink-3">
              {typed && !number ? "That doesn't look like a phone number yet. Include the country code, like +44." : number ? <>Chats open with <strong className="font-semibold text-ink-2">+{number}</strong>. <a href={whatsAppLink({ number, message: "" })} target="_blank" rel="noopener" className="font-medium text-accent hover:underline">Test it</a></> : "Include the country code, like +44. A UK number starting with 0 works too."}
            </p>
            <div className="mt-4"><Label htmlFor="wa-msg">First message, typed in for the customer</Label>
              <Textarea id="wa-msg" rows={2} maxLength={300} value={s.settings.message} onChange={(e) => s.patch({ message: e.target.value })} /></div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><Label htmlFor="wa-label">Button text</Label><Input id="wa-label" maxLength={30} value={s.settings.label} onChange={(e) => s.patch({ label: e.target.value })} /></div>
              <div><Label htmlFor="wa-side">Corner</Label>
                <Select id="wa-side" value={s.settings.side} onChange={(e) => s.patch({ side: e.target.value === "left" ? "left" : "right" })}>
                  <option value="right">Bottom right</option><option value="left">Bottom left</option>
                </Select></div>
            </div>
          </Card>
          {!number && <p className="rounded-xl bg-warn-soft px-3.5 py-2.5 text-[13px] text-warn">The button shows on your website once you add your number and save.</p>}
        </fieldset>

        {/* Preview */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-3">Preview</p>
          <div aria-hidden className="relative h-64 overflow-hidden rounded-2xl bg-[linear-gradient(180deg,#f4f4f6,#e9e9ee)] ring-1 ring-line">
            <div className="space-y-2 p-5"><span className="block h-3 w-2/3 rounded bg-black/10" /><span className="block h-3 w-1/2 rounded bg-black/10" /><span className="block h-20 rounded-xl bg-black/[.06]" /></div>
            <span className={`absolute bottom-4 inline-flex h-11 items-center gap-2 rounded-full bg-[#25d366] px-4 text-[14px] font-semibold text-white shadow-lg ${s.settings.side === "left" ? "left-4" : "right-4"}`}>
              <MessageCircle className="size-[18px]" />{s.settings.label}
            </span>
          </div>
        </div>
        <div className="lg:col-span-2"><SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={() => { s.reset(); setTyped(props.initial.number ? `+${props.initial.number}` : ""); }} /></div>
      </div>
    </InstalledApp>
  );
}
