import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Menu, PenLine, Rss, Search } from "lucide-react";
import { ButtonLink } from "@/components/ui";
import { AppIcon } from "@/components/app/AppIcon";
import { getCurrentSite } from "@/lib/current-site";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { appById } from "@/lib/apps/catalog";
import { StartBlog } from "./StartBlog";

export const metadata: Metadata = { title: "Blog" };

const HOW = [
  { icon: Menu, t: "A Blog page on your menu", d: "Added to your website straight away. You can rename it or take it off the menu in the blog's settings." },
  { icon: PenLine, t: "Write it like an email", d: "A title, your words and a photo. Your writing saves itself, and nothing goes live until you press Publish." },
  { icon: Search, t: "Found on Google", d: "Every post gets its own address, title and description, and is added to your sitemap." },
  { icon: Rss, t: "Easy to follow", d: "Readers can follow your posts with the RSS feed made for you." },
];

/**
 * The blog, one click from the menu. With a blog already on the website this opens it; without
 * one it says what happens and starts it in one click. Connected websites (built elsewhere)
 * can't show it, so they're told so rather than offered a button that does nothing.
 */
export default async function BlogPage() {
  const site = await getCurrentSite();
  if (!site) redirect("/app");
  const ctx = await getContext();
  const supabase = await createClient();
  const { data: install } = await supabase.from("site_apps").select("app_id").eq("site_id", site.id).eq("app_id", "blog").maybeSingle();
  if (install) redirect(`/app/apps/blog/${site.id}`);
  const app = appById("blog")!;

  return (
    <div className="mx-auto max-w-3xl animate-fade-up py-4 sm:py-10">
      <div className="flex items-center gap-4">
        <AppIcon app={app} size={64} />
        <div>
          <h1 className="text-[1.9rem] font-bold leading-tight tracking-[-0.03em]">Start a blog</h1>
          <p className="mt-1 text-[15px] text-ink-3">{`Share news, tips and offers on ${site.name}.`}</p>
        </div>
      </div>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2">
        {HOW.map((h) => (
          <li key={h.t} className="flex gap-3 rounded-2xl bg-panel p-5 shadow-card">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><h.icon className="size-[18px]" /></span>
            <span><span className="block text-[15px] font-semibold">{h.t}</span><span className="mt-1 block text-[13.5px] leading-snug text-ink-2">{h.d}</span></span>
          </li>
        ))}
      </ul>

      <div className="mt-8">
        {site.external ? (
          <div className="rounded-2xl bg-soft p-5 text-[14px] text-ink-2">
            <p>{"The blog shows on websites made with Maxxe. Your website is built somewhere else, so add a blog there, or let Maxxe redesign your website to use this one."}</p>
            <ButtonLink href="/app/create?mode=url" variant="secondary" size="sm" className="mt-4">Redesign my website</ButtonLink>
          </div>
        ) : canEdit(ctx.role) ? (
          <>
            <StartBlog siteId={site.id} />
            <p className="mt-3 text-[13px] text-ink-3">Free on every plan. You can remove it any time, and your posts are kept.</p>
          </>
        ) : (
          <p className="rounded-2xl bg-soft p-5 text-[14px] text-ink-2">Ask the owner of this website to start the blog. You need edit access to do it.</p>
        )}
      </div>
    </div>
  );
}
