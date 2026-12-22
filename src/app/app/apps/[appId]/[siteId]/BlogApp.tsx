"use client";

// The Blog app's dashboard: the list of posts with the writing screen, and the blog's settings.
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FileText, Newspaper, Rss, Settings2 } from "lucide-react";
import { Input, Label, Textarea } from "@/components/ui";
import type { BlogSettings, Item } from "@/lib/apps/collections";
import { InstalledApp, SaveBar, Switch, useAppSettings, type Notice, type TabDef } from "./InstalledApp";
import { ItemsManager, type ItemsCtx } from "./ItemsManager";
import { PostEditor } from "./PostEditor";

type Tab = "posts" | "settings";

export function BlogApp(props: {
  siteId: string; siteName: string; enabled: boolean; editable: boolean; published: boolean; liveUrl: string; installed: string[];
  workspaceId: string; items: Item[]; clashes: string[]; initial: BlogSettings; ai: boolean;
}) {
  const s = useAppSettings("blog", props.siteId, props.initial);
  const [items, setItemsState] = useState(props.items);
  const setItems = (fn: (x: Item[]) => Item[]) => setItemsState(fn);
  const [tab, setTab] = useState<Tab>("posts");
  // Just started the blog (?new=1): open on the first post, then tidy the address so a reload doesn't.
  const startNew = useSearchParams().get("new") === "1";
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => { if (startNew) router.replace(pathname, { scroll: false }); }, [startNew, router, pathname]);
  const [notice, setNotice] = useState<Notice>(null);
  const st = s.settings;
  const ctx: ItemsCtx = { siteId: props.siteId, workspaceId: props.workspaceId, editable: props.editable, liveBase: props.liveUrl, published: props.published };
  const categories = useMemo(() => [...new Set(items.map((i) => (typeof i.data.category === "string" ? i.data.category : "")).filter(Boolean))].sort(), [items]);
  const live = items.filter((i) => i.status === "published").length;
  const tabs: TabDef<Tab>[] = [
    { id: "posts", label: "Posts", icon: FileText, count: items.length },
    { id: "settings", label: "Settings", icon: Settings2 },
  ];
  return (
    <InstalledApp appId="blog" siteId={props.siteId} siteName={props.siteName} enabled={props.enabled} editable={props.editable} published={props.published}
      liveUrl={`${props.liveUrl}/blog`} installed={props.installed} tabs={tabs} tab={tab} onTab={setTab} notice={notice ?? s.notice}
      removeText="The blog disappears from your website. Your posts are kept, so you can reinstall it later.">
      {props.clashes.length > 0 && (
        <p className="mb-5 rounded-xl bg-warn/10 px-4 py-3 text-[13.5px] text-ink-2">You already have a page at /blog, so that page shows instead of your posts list. Rename or delete it in the editor to use the Blog&apos;s page.</p>
      )}
      {tab === "posts" && (
        <>
          {items.length > 0 && live === 0 && <p className="mb-4 rounded-xl bg-soft px-4 py-3 text-[13px] text-ink-2">None of your posts are live yet. Open a post and press <strong>Publish</strong> to put it on your website.</p>}
          <ItemsManager kind="post" startNew={startNew && items.length === 0} ctx={ctx} items={items} setItems={setItems} onNotice={setNotice} addLabel="Write a post"
            renderEditor={({ item, onClose, onSaved }) => <PostEditor ctx={ctx} item={item} categories={categories} defaultAuthor={st.author} ai={props.ai} onClose={onClose} onSaved={onSaved} />} />
        </>
      )}
      {tab === "settings" && (
        <fieldset disabled={!props.editable} className="max-w-2xl space-y-5">
          <div className="space-y-4 rounded-2xl bg-panel p-5 shadow-card sm:p-6">
            <p className="text-[15px] font-semibold">Blog page</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label htmlFor="b-title">Page title</Label><Input id="b-title" maxLength={80} value={st.title} onChange={(e) => s.patch({ title: e.target.value })} /></div>
              <div><Label htmlFor="b-nav">Menu label</Label><Input id="b-nav" maxLength={24} value={st.navLabel} onChange={(e) => s.patch({ navLabel: e.target.value })} /></div>
            </div>
            <div><Label htmlFor="b-intro">Introduction <span className="font-normal text-ink-3">(optional)</span></Label>
              <Textarea id="b-intro" rows={3} maxLength={400} value={st.intro} onChange={(e) => s.patch({ intro: e.target.value })} />
              <p className="mt-1 text-[12px] text-ink-3">Shown at the top of your blog and in Google.</p></div>
            <label className="flex items-start justify-between gap-4">
              <span><span className="block text-[13.5px] font-medium">Show in the top menu</span><span className="block text-[12.5px] text-ink-3">When it&apos;s off, the blog is still linked in the footer.</span></span>
              <Switch checked={st.nav} onChange={() => s.patch({ nav: !st.nav })} label="Show in the top menu" disabled={!props.editable} />
            </label>
          </div>
          <div className="space-y-4 rounded-2xl bg-panel p-5 shadow-card sm:p-6">
            <p className="text-[15px] font-semibold">Authors</p>
            <div><Label htmlFor="b-author">Default author</Label><Input id="b-author" maxLength={80} value={st.author} placeholder="Your name" onChange={(e) => s.patch({ author: e.target.value })} />
              <p className="mt-1 text-[12px] text-ink-3">Filled in on new posts. You can change it on any post.</p></div>
            <label className="flex items-start justify-between gap-4">
              <span><span className="block text-[13.5px] font-medium">Show the author on posts</span></span>
              <Switch checked={st.showAuthor} onChange={() => s.patch({ showAuthor: !st.showAuthor })} label="Show the author on posts" disabled={!props.editable} />
            </label>
          </div>
          <div className="flex items-start gap-3 rounded-2xl bg-soft p-5 text-[13px] text-ink-2">
            <Rss className="mt-0.5 size-4 shrink-0 text-ink-3" />
            <p>Your blog has an RSS feed at <strong>/rss.xml</strong>, so readers can follow it in a feed reader. New posts are added to your sitemap automatically.</p>
          </div>
          <SaveBar dirty={s.dirty} saving={s.saving} onSave={() => s.save()} onReset={s.reset} />
        </fieldset>
      )}
      {tab === "posts" && items.length === 0 && (
        <p className="mt-4 flex items-center gap-2 text-[12.5px] text-ink-3"><Newspaper className="size-4" />Ideas to start: news about your business, answers to questions customers ask, tips, behind the scenes.</p>
      )}
    </InstalledApp>
  );
}

