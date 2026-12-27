"use client";

import { Bookmark, Globe2, Heart, MessageCircle, MoreHorizontal, Music2, Repeat2, Send, Share2, ThumbsUp, BarChart2, Plus } from "lucide-react";
import { PlatformIcon } from "./PlatformIcon";
import type { AccountPlatform } from "@/lib/social/platforms";
import { cn } from "@/lib/utils";

export type PreviewWho = { name: string; handle: string; avatar: string };

function Face({ who, className }: { who: PreviewWho; className?: string }) {
  return who.avatar
    // eslint-disable-next-line @next/next/no-img-element -- the account's own picture
    ? <img src={who.avatar} alt="" referrerPolicy="no-referrer" className={cn("shrink-0 rounded-full bg-soft object-cover", className)} />
    : <span className={cn("flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-violet-500 text-[12px] font-bold text-white", className)}>{(who.name || "?").charAt(0).toUpperCase()}</span>;
}

/** Text with #hashtags and links coloured the way the platform does. */
function Caption({ text, tag = "text-[#00376b]" }: { text: string; tag?: string }) {
  return <>{text.split(/(#[\p{L}\p{N}_]+|https?:\/\/\S+)/u).map((p, i) => (/^#|^https?:/.test(p) ? <span key={i} className={tag}>{p}</span> : p))}</>;
}

function Media({ image, className, empty }: { image: string; className?: string; empty?: string }) {
  return image
    // eslint-disable-next-line @next/next/no-img-element -- the picture being posted
    ? <img src={image} alt="" className={cn("w-full bg-black/5 object-cover", className)} />
    : <div className={cn("flex w-full items-center justify-center bg-zinc-100 text-[12px] text-zinc-400", className)}>{empty ?? "Add a picture"}</div>;
}

/** How the post will look on the platform, as close as a mock-up can get. Always light, like the apps. */
export function PostPreview({ platform, who, text, image, link }: { platform: AccountPlatform; who: PreviewWho; text: string; image: string; link?: string }) {
  const handle = who.handle || who.name.toLowerCase().replace(/[^a-z0-9_.]+/g, "") || "yourbusiness";
  const body = text || "Your words will appear here.";
  const shell = "mx-auto w-full max-w-[380px] overflow-hidden bg-white text-[#0f1419] shadow-[0_20px_50px_-24px_rgba(0,0,0,.35)] ring-1 ring-black/[.06]";

  if (platform === "instagram") return (
    <div className={cn(shell, "rounded-2xl")}>
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <span className="rounded-full bg-[linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)] p-[2px]"><Face who={who} className="size-8 ring-2 ring-white" /></span>
        <span className="flex-1 text-[13.5px] font-semibold">{handle}</span><MoreHorizontal className="size-5" />
      </div>
      <Media image={image} className="aspect-[4/5]" empty="Instagram posts need a picture" />
      <div className="flex items-center gap-4 px-3 pt-3"><Heart className="size-6" /><MessageCircle className="size-6 -scale-x-100" /><Send className="size-6" /><Bookmark className="ms-auto size-6" /></div>
      <p className="px-3 pt-2 text-[13.5px] font-semibold">Be the first to like this</p>
      <p className="line-clamp-3 whitespace-pre-line px-3 pb-1 pt-1 text-[13.5px] leading-snug"><span className="me-1 font-semibold">{handle}</span><Caption text={body} /></p>
      <p className="px-3 pb-3 text-[11px] uppercase tracking-wide text-zinc-400">Just now</p>
    </div>
  );

  if (platform === "facebook") return (
    <div className={cn(shell, "rounded-xl")}>
      <div className="flex items-center gap-2.5 px-3 pt-3">
        <Face who={who} className="size-10" />
        <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] font-semibold">{who.name || "Your business"}</span><span className="flex items-center gap-1 text-[12px] text-zinc-500">Just now · <Globe2 className="size-3" /></span></span>
        <MoreHorizontal className="size-5 text-zinc-500" />
      </div>
      <p className="whitespace-pre-line px-3 py-2.5 text-[14.5px] leading-snug"><Caption text={body} tag="text-[#1877f2]" /></p>
      {(image || !link) && image && <Media image={image} className="max-h-[420px]" />}
      {link && !image && <div className="mx-3 mb-2 rounded-lg bg-zinc-100 px-3 py-2 text-[12.5px] text-zinc-500">{link.replace(/^https?:\/\//, "")}</div>}
      <div className="mx-3 mt-1 flex justify-around border-t border-zinc-200 py-1.5 text-[13.5px] font-semibold text-zinc-500">
        <span className="flex items-center gap-1.5"><ThumbsUp className="size-[18px]" />Like</span><span className="flex items-center gap-1.5"><MessageCircle className="size-[18px]" />Comment</span><span className="flex items-center gap-1.5"><Share2 className="size-[18px]" />Share</span>
      </div>
    </div>
  );

  if (platform === "x") {
    const tweet = [text, link].filter(Boolean).join("\n\n");
    return (
      <div className={cn(shell, "rounded-2xl p-3")}>
        <div className="flex gap-2.5">
          <Face who={who} className="size-10" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14.5px]"><span className="font-bold">{who.name || "Your business"}</span> <span className="text-zinc-500">@{handle} · now</span></p>
            <p className="whitespace-pre-line text-[14.5px] leading-snug"><Caption text={tweet.slice(0, 280) || body} tag="text-[#1d9bf0]" />{tweet.length > 280 && <span className="bg-red-100 text-red-700">{tweet.slice(280)}</span>}</p>
            {image && <Media image={image} className="mt-2.5 max-h-[300px] rounded-2xl ring-1 ring-zinc-200" />}
            <div className="mt-2.5 flex justify-between pe-6 text-zinc-500"><MessageCircle className="size-[18px]" /><Repeat2 className="size-[18px]" /><Heart className="size-[18px]" /><BarChart2 className="size-[18px]" /></div>
          </div>
        </div>
      </div>
    );
  }

  if (platform === "linkedin") return (
    <div className={cn(shell, "rounded-xl")}>
      <div className="flex items-center gap-2.5 px-3 pt-3">
        <Face who={who} className="size-11" />
        <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{who.name || "Your name"}</span><span className="flex items-center gap-1 text-[12px] text-zinc-500">now · <Globe2 className="size-3" /></span></span>
        <span className="flex items-center gap-1 text-[14px] font-semibold text-[#0a66c2]"><Plus className="size-4" />Follow</span>
      </div>
      <p className="line-clamp-4 whitespace-pre-line px-3 py-2.5 text-[14px] leading-snug"><Caption text={body} tag="text-[#0a66c2] font-semibold" /></p>
      {image && <Media image={image} className="max-h-[400px]" />}
      <div className="mx-3 mt-1 flex justify-around border-t border-zinc-200 py-2 text-[13px] font-semibold text-zinc-600">
        <span className="flex items-center gap-1.5"><ThumbsUp className="size-4" />Like</span><span className="flex items-center gap-1.5"><MessageCircle className="size-4" />Comment</span><span className="flex items-center gap-1.5"><Repeat2 className="size-4" />Repost</span><span className="flex items-center gap-1.5"><Send className="size-4" />Send</span>
      </div>
    </div>
  );

  if (platform === "tiktok" || platform === "youtube") {
    const tall = platform === "tiktok";
    if (!tall) return (
      <div className={cn(shell, "rounded-xl")}>
        <Media image={image} className="aspect-video" empty="YouTube needs a video" />
        <div className="flex gap-2.5 p-3"><Face who={who} className="size-9" /><span className="min-w-0"><span className="line-clamp-2 text-[14px] font-semibold leading-snug">{body.split("\n")[0]}</span><span className="block text-[12px] text-zinc-500">{who.name || "Your channel"} · just now</span></span></div>
      </div>
    );
    return (
      <div className={cn(shell, "relative aspect-[9/16] max-w-[300px] rounded-[28px] bg-black text-white")}>
        {image
          // eslint-disable-next-line @next/next/no-img-element -- the picture being posted
          ? <img src={image} alt="" className="absolute inset-0 size-full object-cover" />
          : <div className="absolute inset-0 flex items-center justify-center text-[12px] text-white/50">TikTok needs a video or picture</div>}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 to-transparent" />
        <div className="absolute bottom-16 end-2.5 flex flex-col items-center gap-4 text-[11px] font-semibold">
          <Face who={who} className="size-10 ring-2 ring-white" /><span className="flex flex-col items-center"><Heart className="size-7 fill-white" />0</span><span className="flex flex-col items-center"><MessageCircle className="size-7 fill-white" />0</span><span className="flex flex-col items-center"><Share2 className="size-7" />0</span>
        </div>
        <div className="absolute bottom-4 start-3 end-16">
          <p className="text-[14px] font-semibold">@{handle}</p>
          <p className="mt-1 line-clamp-3 whitespace-pre-line text-[13px] leading-snug"><Caption text={body} tag="font-semibold" /></p>
          <p className="mt-1.5 flex items-center gap-1.5 text-[12px]"><Music2 className="size-3.5" />Original sound · {who.name || handle}</p>
        </div>
      </div>
    );
  }

  // Pinterest
  return (
    <div className="mx-auto w-full max-w-[260px] text-[#111]">
      <div className="overflow-hidden rounded-[22px] bg-white shadow-[0_20px_50px_-24px_rgba(0,0,0,.35)]"><Media image={image} className="aspect-[2/3]" empty="Pins need a picture" /></div>
      <p className="mt-2 line-clamp-2 px-1 text-[14px] font-semibold leading-snug">{body.split("\n")[0]}</p>
      <p className="mt-1 flex items-center gap-1.5 px-1 text-[12.5px] text-zinc-500"><Face who={who} className="size-6" />{who.name || handle}<PlatformIcon platform="pinterest" className="ms-auto size-3.5 text-[#e60023]" /></p>
    </div>
  );
}
