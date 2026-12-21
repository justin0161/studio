"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookmarkPlus, CalendarClock, Check, CheckCircle2, Copy, Crown, Download, Hash, ImagePlus, Images, Layers, Link2, Loader2, MessageCircleQuestion, Palette, Scissors, Send, Smile, Sparkles, Undo2, Wand2, X, XCircle } from "lucide-react";
import { PlatformIcon, platformBg } from "./PlatformIcon";
import { PostPreview, type PreviewWho } from "./PostPreview";
import { PieceThumb } from "../WeekView";
import { DESIGNS, SIZES, canvasBlob, drawFrame, fileSlug, loadAssets, loadPhoto, saveBlob, type Design } from "../render";
import { PLATFORMS, platformInfo, type AccountPlatform, type SocialAccount } from "@/lib/social/platforms";
import type { BrandKit, SocialPiece, SocialPlan } from "@/lib/employees/social";
import { dateKey, daysBetween } from "@/lib/employees/social-calendar";
import { NEEDS_AI, type ComposeMode } from "@/lib/social/compose";
import { AI_TEAM_PLAN } from "@/lib/employees/roster";
import { createClient } from "@/lib/supabase/client";
import type { SocialPhoto } from "@/lib/social/library";
import { uploadToLibrary } from "@/lib/social/upload";
import { localZone } from "@/lib/social/schedule";
import { cn } from "@/lib/utils";

type Media = { kind: "none" } | { kind: "library"; url: string } | { kind: "upload"; blob: Blob; url: string } | { kind: "photo"; index: number } | { kind: "design"; design: Design; photo: number };
export type Added = { id: string; created_at: string; plan: SocialPlan };
type Result = { id: string; ok: boolean; url?: string; error?: string };

type Props = {
  accounts: SocialAccount[];
  /** The platforms the business posts on. */
  platforms: AccountPlatform[];
  kit: BrandKit | null;
  siteId: string | null; workspaceId: string;
  canEdit: boolean; locked: boolean; live: boolean;
  /** A post went into the calendar. */
  onAdded: (row: Added) => void;
  onOpenAccounts: () => void;
  /** Everything in the content library. */
  library?: SocialPhoto[];
  /** Start with this library picture. */
  initialMedia?: SocialPhoto | null;
  /** A picture was kept in the content library. */
  onSaved?: (item: SocialPhoto) => void;
  onOpenLibrary?: () => void;
  /** Automatic posting is switched on for the app. */
  autoReady?: boolean;
};

const HELP: { mode: ComposeMode; label: string; icon: typeof Wand2 }[] = [
  { mode: "shorter", label: "Shorter", icon: Scissors },
  { mode: "hashtags", label: "Hashtags", icon: Hash },
  { mode: "question", label: "Ask a question", icon: MessageCircleQuestion },
  { mode: "emojis", label: "Emojis", icon: Smile },
  { mode: "fun", label: "More fun", icon: Sparkles },
  { mode: "pro", label: "More professional", icon: Wand2 },
];

/** The words for Ziggy's designed picture: the first line as the headline, then a short line. */
function designWords(text: string): { headline: string; sub: string } {
  const clean = text.replace(/#[\p{L}\p{N}_]+/gu, "").replace(/https?:\/\/\S+/g, "").trim();
  const lines = clean.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const first = (lines[0] ?? "").replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "").trim();
  const words = first.split(/\s+/);
  const headline = (words.length > 8 ? `${words.slice(0, 7).join(" ")}…` : first).slice(0, 90) || "Something new";
  const sub = (lines[1] ?? "").split(/(?<=[.!?])\s/)[0]?.slice(0, 120) ?? "";
  return { headline, sub };
}

/** A JPEG no bigger than 2160px (Instagram only accepts JPEG). */
async function jpegFrom(src: CanvasImageSource & { width: number; height: number }, w: number, h: number): Promise<Blob> {
  const s = Math.min(1, 2160 / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.round(w * s); c.height = Math.round(h * s);
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(src, 0, 0, c.width, c.height);
  return canvasBlob(c, "image/jpeg", 0.9);
}

export function Composer(props: Props) {
  const ok = props.accounts.filter((a) => a.status === "ok");
  const [picked, setPicked] = useState<string[]>(() => ok.map((a) => a.id));
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [showLink, setShowLink] = useState(false);
  const [topic, setTopic] = useState("");
  const [media, setMedia] = useState<Media>(() => (props.initialMedia && props.initialMedia.kind === "photo" ? { kind: "library", url: props.initialMedia.url } : { kind: "none" }));
  const [savedKey, setSavedKey] = useState("");
  const libraryPics = useMemo(() => (props.library ?? []).filter((x) => x.kind === "photo").sort((a, b) => Number(!!b.favourite) - Number(!!a.favourite) || b.created_at.localeCompare(a.created_at)), [props.library]);
  const [picker, setPicker] = useState<"" | "photos" | "design">("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [date, setDate] = useState(() => dateKey(new Date()));
  const [time, setTime] = useState("18:00");
  const [busy, setBusy] = useState<"" | ComposeMode | "tailor" | "post" | "save" | "lib">("");
  /** Ziggy's version of the post for each platform, and which one is being edited ("all" is the main post). */
  const [versions, setVersions] = useState<Partial<Record<AccountPlatform, string>>>({});
  const [editing, setEditing] = useState<"all" | AccountPlatform>("all");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [copied, setCopied] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const kit = props.kit;
  const blocked = props.locked || !props.canEdit || !props.siteId;

  const chosen = props.accounts.filter((a) => picked.includes(a.id));
  const platforms = useMemo(() => [...new Set(chosen.map((a) => a.platform))], [chosen]);
  const [tab, setTab] = useState<AccountPlatform>(() => ok[0]?.platform ?? props.platforms[0] ?? "instagram");
  // The accounts picked, or with none, the platforms the business posts on.
  const previewPlatforms: AccountPlatform[] = chosen.length ? platforms : props.platforms.length ? props.platforms : PLATFORMS.map((p) => p.id);
  const on = previewPlatforms.includes(tab) ? tab : previewPlatforms[0];
  const who: PreviewWho = (() => {
    const a = chosen.find((x) => x.platform === on) ?? props.accounts.find((x) => x.platform === on);
    return a ? { name: a.name, handle: a.handle, avatar: a.avatar_url } : { name: kit?.name ?? "Your business", handle: "", avatar: kit?.logoUrl ?? "" };
  })();
  const fullText = text.trim();
  const versionOf = (p: AccountPlatform) => (versions[p] ?? text).trim();
  const vPlatforms = previewPlatforms.filter((p) => versions[p] != null);
  const editingNow: "all" | AccountPlatform = editing !== "all" && versions[editing] != null ? editing : "all";
  /** The words in the box: the main post, or one platform's version. */
  const cur = editingNow === "all" ? text : versions[editingNow] ?? "";
  const setCur = (v: string | ((t: string) => string)) => {
    if (editingNow === "all") setText(v);
    else setVersions((vs) => ({ ...vs, [editingNow]: typeof v === "function" ? v(vs[editingNow] ?? "") : v }));
  };
  const sharing = chosen.filter((a) => versions[a.platform] == null);
  const limit = editingNow !== "all" ? platformInfo(editingNow)!.max : sharing.length ? Math.min(...sharing.map((a) => platformInfo(a.platform)!.max)) : 2200;
  const tooLong = [...new Set(chosen.map((a) => a.platform))].filter((p) => versionOf(p).length > platformInfo(p)!.max);
  function edit(p: "all" | AccountPlatform) { setEditing(p); if (p !== "all") setTab(p); }

  // The piece Ziggy's designs are drawn from.
  const words = designWords(text);
  const designPiece = (design: Design, photo: number): SocialPiece => ({
    id: "compose", day: 0, format: "post", platforms: ["instagram"], idea: words.headline, hook: words.headline, caption: text || words.headline, hashtags: [],
    headline: words.headline, sub: words.sub, cta: "", slides: [], scenes: [], why: "", photo, design: DESIGNS.indexOf(design),
  });

  // The picture shown in the preview.
  const mediaKey = media.kind === "design" ? `d:${media.design}:${media.photo}:${words.headline}:${words.sub}` : media.kind === "photo" ? `p:${media.index}` : media.kind === "upload" || media.kind === "library" ? media.url : "";
  // Website photos that aren't already in the library.
  const libUrls = new Set((props.library ?? []).map((x) => x.url));
  const sitePics = (kit?.photos ?? []).map((src, i) => ({ src, i })).filter((x) => !libUrls.has(x.src));
  const kitIndex = (url: string) => Math.max(0, kit?.photos.indexOf(url) ?? 0);
  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      if (media.kind === "none") { setMediaUrl(""); return; }
      if (media.kind === "upload" || media.kind === "library") { setMediaUrl(media.url); return; }
      if (!kit) return;
      if (media.kind === "photo") { setMediaUrl(kit.photos[media.index] ?? ""); return; }
      try {
        const blob = await renderDesign(kit, designPiece(media.design, media.photo), "image/png");
        if (alive) setMediaUrl(URL.createObjectURL(blob));
      } catch { /* a photo that can't be drawn: keep the last preview */ }
    }, media.kind === "design" ? 350 : 0);
    return () => { alive = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mediaKey covers what matters
  }, [mediaKey, kit]);

  async function help(mode: ComposeMode) {
    if (blocked || busy) return;
    if (mode !== "write" && !cur.trim()) { setError("Write something first, then Ziggy can help."); return; }
    setBusy(mode); setError(""); setNote("");
    try {
      const res = await fetch("/api/employees/social", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "compose", mode, text: mode === "write" ? text : cur, topic, on: editingNow === "all" ? platforms : [editingNow] }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setError(j.error || "Ziggy couldn't help just now. Try again."); return; }
      if (mode === "write" && typeof j.text === "string") { setText(j.text); setVersions({}); setEditing("all"); }
      else if (Array.isArray(j.hashtags)) setCur((t) => `${t.trim()}\n\n${(j.hashtags as string[]).map((h) => `#${h}`).join(" ")}`);
      else if (typeof j.text === "string") setCur(j.text);
      if (mode === "write" && media.kind === "none" && kit) setMedia({ kind: "design", design: "photo", photo: 0 });
      if (!j.live) setNote(mode === "write" ? "Made from your website. Switch on live AI for posts written fresh every time." : "");
    } catch { setError("You seem to be offline."); }
    finally { setBusy(""); }
  }

  /** Ziggy rewrites the post for each platform it's going to. */
  async function tailor() {
    if (blocked || busy) return;
    if (!fullText) { setError("Write something first, then Ziggy can help."); return; }
    setBusy("tailor"); setError(""); setNote("");
    try {
      const res = await fetch("/api/employees/social", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "tailor", text: fullText, link: link || undefined, on: previewPlatforms }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.versions) { setError(j.error || "Ziggy couldn't help just now. Try again."); return; }
      const vs = j.versions as Partial<Record<AccountPlatform, string>>;
      setVersions(vs);
      const first = previewPlatforms.find((p) => vs[p] != null);
      if (first) edit(first);
      setNote(j.live ? "Ziggy made a version for each platform. Check each one, then post." : "Ziggy fitted your post to each platform: length, hashtags and links. Switch on live AI for full rewrites in each platform's style.");
    } catch { setError("You seem to be offline."); }
    finally { setBusy(""); }
  }
  function unTailor() { setVersions({}); setEditing("all"); setNote(""); }

  async function finalBlob(): Promise<Blob | null> {
    if (media.kind === "none") return null;
    if (media.kind === "upload") {
      if (media.blob.type === "image/jpeg") return media.blob;
      const img = await loadPhoto(media.url);
      if (!img) throw new Error("That picture couldn't be read. Try another one.");
      return jpegFrom(img, img.naturalWidth, img.naturalHeight);
    }
    if (media.kind === "library") {
      const img = await loadPhoto(media.url);
      if (!img) throw new Error("That picture couldn't be read. Try another one.");
      return jpegFrom(img, img.naturalWidth, img.naturalHeight);
    }
    if (!kit) return null;
    if (media.kind === "photo") {
      const img = await loadPhoto(kit.photos[media.index] ?? "");
      if (!img) throw new Error("That photo couldn't be used. Upload it from your phone instead.");
      try { return await jpegFrom(img, img.naturalWidth, img.naturalHeight); }
      catch { throw new Error("That photo is on another website, so it can't be posted from here. Choose Ziggy's design or upload the photo."); }
    }
    return renderDesign(kit, designPiece(media.design, media.photo), "image/jpeg");
  }

  /** Put the picture somewhere the platforms can fetch it. */
  async function uploadPicture(): Promise<string | undefined> {
    // Already in the library, so the platforms can fetch it as it is.
    if (media.kind === "library") return media.url;
    const blob = await finalBlob();
    if (!blob) return undefined;
    const path = `${props.workspaceId}/${props.siteId}/social/post-${crypto.randomUUID()}.jpg`;
    const sb = createClient();
    const { error: up } = await sb.storage.from("site-assets").upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (up) throw new Error("The picture didn't upload. Check your connection and try again.");
    return sb.storage.from("site-assets").getPublicUrl(path).data.publicUrl;
  }

  function piece(image: string | undefined, extra: Partial<SocialPiece>): Record<string, unknown> {
    const first = fullText.split("\n")[0].slice(0, 160) || words.headline;
    const ps = platforms.length ? platforms : props.platforms;
    return {
      day: daysBetween(dateKey(new Date()), date), format: "post", platforms: ps.length ? ps : ["instagram"], idea: words.headline.slice(0, 80), hook: first,
      caption: [fullText, link].filter(Boolean).join("\n\n"), hashtags: [], headline: words.headline, sub: words.sub, cta: "", slides: [], scenes: [], why: "", photo: 0,
      status: "approved", time, accounts: picked, pinned: true, ...(image ? { image } : {}), ...(vPlatforms.length ? { versions: Object.fromEntries(vPlatforms.map((p) => [p, versionOf(p)])) } : {}), ...extra,
    };
  }

  async function addToCalendar(p: Record<string, unknown>): Promise<boolean> {
    const res = await fetch("/api/employees/social", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ tz: localZone(), action: "add", title: words.headline, piece: p }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setError(j.error || "Couldn't save it. Try again."); return false; }
    props.onAdded({ id: j.workId, created_at: j.created_at, plan: j.plan });
    return true;
  }

  // Accounts Ziggy can post to by himself (TikTok and YouTube don't let apps post).
  const auto = chosen.filter((a) => a.status === "ok" && platformInfo(a.platform)!.canPost);
  async function schedule() {
    if (blocked || busy || !fullText) { if (!fullText) setError("Write something first."); return; }
    if (tooLong.length) { setError(`Too long for ${tooLong.map((p) => platformInfo(p)!.label).join(" and ")}. Press Shorter and Ziggy will trim it.`); return; }
    const noPic = auto.filter((a) => platformInfo(a.platform)!.needsMedia && media.kind === "none");
    if (noPic.length) { setError(`${[...new Set(noPic.map((a) => platformInfo(a.platform)!.label))].join(" and ")} posts need a picture. Add one, or untick ${noPic.length === 1 ? "that account" : "those accounts"}.`); return; }
    const when = new Date(`${date}T${time}`);
    if (auto.length && when.getTime() < new Date().getTime() - 60_000) { setError("That time has already passed. Pick a later time, or press Post now."); return; }
    setBusy("save"); setError(""); setNote(""); setResults(null);
    try {
      const image = await uploadPicture();
      if (await addToCalendar(piece(image, { accounts: auto.map((a) => a.id) }))) {
        const day = date === dateKey(new Date()) ? "today" : when.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
        const at = when.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
        setNote(auto.length && !props.autoReady
          ? "Added to your calendar. Automatic posting isn't switched on for this app yet, so post it with Post now on the day."
          : auto.length
          ? (auto.length === 1 ? `Scheduled. Ziggy will post it ${day === "today" ? "today" : `on ${day}`} at ${at}.` : `Scheduled. Ziggy will post it to ${auto.length} accounts ${day === "today" ? "today" : `on ${day}`} at ${at}.`)
          : day === "today" ? "Added to today in your calendar." : `Added to your calendar for ${day}.`);
        reset();
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong."); }
    finally { setBusy(""); }
  }

  async function postNow() {
    if (blocked || busy) return;
    if (!picked.length) { setError("Choose at least one account to post to."); return; }
    if (!fullText && media.kind === "none") { setError("Write something or add a picture first."); return; }
    if (tooLong.length) { setError(`Too long for ${tooLong.map((p) => platformInfo(p)!.label).join(" and ")}. Press Shorter and Ziggy will trim it.`); return; }
    const needs = chosen.filter((a) => platformInfo(a.platform)!.needsMedia && media.kind === "none");
    if (needs.length) { setError(`Add a picture to post on ${[...new Set(needs.map((a) => platformInfo(a.platform)!.label))].join(" and ")}, or untick it.`); return; }
    if (!window.confirm(`Post this now to ${chosen.map((a) => `${a.name || a.handle} (${platformInfo(a.platform)!.label})`).join(", ")}?`)) return;
    setBusy("post"); setError(""); setNote(""); setResults(null);
    try {
      const image = await uploadPicture();
      const res = await fetch("/api/social/accounts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "publish", ids: picked, text: fullText, versions: Object.fromEntries(vPlatforms.map((p) => [p, versionOf(p)])), image, link: link || undefined }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setError(j.error || "Posting didn't work. Try again."); return; }
      const rs = (j.results ?? []) as Result[];
      setResults(rs);
      const done = rs.filter((r) => r.ok && r.url).map((r) => ({ account: r.id, url: r.url!, at: new Date().toISOString() }));
      if (done.length) {
        await addToCalendar(piece(image, { day: 0, status: "posted", postedAt: new Date().toISOString(), published: done } as Partial<SocialPiece>));
        if (done.length === rs.length) reset();
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong."); }
    finally { setBusy(""); }
  }

  function reset() { setText(""); setVersions({}); setEditing("all"); setLink(""); setShowLink(false); setMedia({ kind: "none" }); setPicker(""); }

  async function download() {
    try { const b = await finalBlob(); if (b) saveBlob(b, `${fileSlug(words.headline)}.jpg`); }
    catch (e) { setError(e instanceof Error ? e.message : "Couldn't save the picture."); }
  }
  /** Keep this picture in the content library for later. */
  async function saveToLibrary() {
    if (!props.siteId || blocked || busy) return;
    setBusy("lib"); setError("");
    try {
      const design = media.kind === "design";
      const blob = media.kind === "upload" ? media.blob : await finalBlob();
      if (!blob) return;
      const item = await uploadToLibrary(blob, { siteId: props.siteId, workspaceId: props.workspaceId, source: design ? "design" : "upload", note: design ? words.headline : "" });
      props.onSaved?.(item);
      if (media.kind === "upload") setMedia({ kind: "library", url: item.url });
      setSavedKey(design ? mediaKey : `l:${item.url}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn't save it to your library."); }
    finally { setBusy(""); }
  }
  const saved = savedKey === mediaKey || (media.kind === "library" && savedKey === `l:${media.url}`);
  async function copy() {
    try { await navigator.clipboard.writeText([versionOf(on), on === "instagram" ? "" : link].filter(Boolean).join("\n\n")); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* blocked */ }
  }

  function onFile(f: File | undefined) {
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp|gif|avif)$/.test(f.type)) { setError("Choose a photo (JPG, PNG or WebP)."); return; }
    if (f.size > 15 * 1024 * 1024) { setError("That photo is over 15 MB. Try a smaller one."); return; }
    setError(""); setPicker("");
    setMedia({ kind: "upload", blob: f, url: URL.createObjectURL(f) });
  }

  if (props.locked) return (
    <div className="rounded-[24px] bg-panel p-6 text-center shadow-card ring-1 ring-line">
      <p className="text-[16px] font-semibold">Write, design and post from one place</p>
      <p className="mx-auto mt-1 max-w-md text-[14px] text-ink-3">Ziggy writes your posts, designs the pictures and posts them to all your accounts at once.</p>
      <Link href="/app/billing#plans" className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13.5px] font-semibold text-on-ink"><Crown className="size-4" />{`See the ${AI_TEAM_PLAN} plan`}</Link>
    </div>
  );

  const chip = "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition disabled:opacity-50";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      {/* Writing */}
      <section aria-label="Write a post" className="rounded-[24px] bg-panel shadow-card ring-1 ring-line">
        <div className="border-b border-line px-4 py-3 sm:px-5">
          <p className="text-[12.5px] font-semibold text-ink-3">Post to</p>
          {props.accounts.length ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {props.accounts.map((a) => {
                const sel = picked.includes(a.id);
                return (
                  <button key={a.id} type="button" disabled={a.status !== "ok"} aria-pressed={sel} onClick={() => setPicked((p) => (sel ? p.filter((x) => x !== a.id) : [...p, a.id]))}
                    title={a.status !== "ok" ? "Sign in again to post here" : `${a.name} · ${platformInfo(a.platform)?.label}`}
                    className={cn("relative flex items-center gap-2 rounded-full py-1 pe-3 ps-1 text-[13px] ring-1 transition disabled:opacity-40", sel ? "bg-ink text-on-ink ring-ink" : "bg-panel text-ink-2 ring-line hover:ring-ink/30")}>
                    <span className="relative">
                      {a.avatar_url
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={a.avatar_url} alt="" referrerPolicy="no-referrer" className="size-7 rounded-full object-cover" />
                        : <span className="flex size-7 items-center justify-center rounded-full bg-soft text-[12px] font-bold text-ink-2">{(a.name || "?").charAt(0)}</span>}
                      <PlatformIcon platform={a.platform} tile className="absolute -bottom-1 -end-1 size-4 text-[9px] ring-2 ring-panel" />
                    </span>
                    <span className="max-w-[9rem] truncate font-medium">{a.handle || a.name}</span>
                    {sel && <Check className="size-3.5" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="mt-1.5 text-[13.5px] text-ink-2">No accounts connected yet. Write it here and copy or download it, or <button type="button" onClick={props.onOpenAccounts} className="font-semibold text-[#db2777] underline-offset-2 hover:underline">connect your accounts</button> to post straight from Work Office App.</p>
          )}
        </div>

        <div className="px-4 pt-3 sm:px-5">
          {/* Ziggy writes it */}
          <form onSubmit={(ev) => { ev.preventDefault(); help("write"); }} className="flex items-center gap-2 rounded-2xl bg-[#fff0f7] p-1.5 ring-1 ring-[#db2777]/15 dark:bg-[#db2777]/10">
            <Sparkles className="ms-2 size-4 shrink-0 text-[#db2777]" />
            <label htmlFor="ziggy-topic" className="sr-only">What should the post be about?</label>
            <input id="ziggy-topic" value={topic} onChange={(ev) => setTopic(ev.target.value)} maxLength={300} disabled={blocked} placeholder="What's it about? e.g. our new autumn menu"
              className="h-9 min-w-0 flex-1 bg-transparent px-1 text-[14px] outline-none placeholder:text-ink-3" />
            <button type="submit" disabled={blocked || !!busy} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#db2777] px-3 text-[13px] font-semibold text-white disabled:opacity-60">
              {busy === "write" ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}<span className="hidden sm:inline">Write it for me</span><span className="sm:hidden">Write</span>
            </button>
          </form>

          {vPlatforms.length > 0 && (
            <div className="mt-3 flex items-center gap-2">
              <div className="-mx-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Which version you're editing">
                <button type="button" role="tab" aria-selected={editingNow === "all"} onClick={() => edit("all")}
                  className={cn(chip, "shrink-0 ring-1", editingNow === "all" ? "bg-ink text-on-ink ring-ink" : "bg-panel text-ink-2 ring-line")}>Main post</button>
                {vPlatforms.map((p) => (
                  <button key={p} type="button" role="tab" aria-selected={editingNow === p} onClick={() => edit(p)}
                    className={cn(chip, "shrink-0 ring-1", editingNow === p ? "text-white ring-transparent" : "bg-panel text-ink-2 ring-line", versionOf(p).length > platformInfo(p)!.max && "ring-2 ring-red-400")}
                    style={editingNow === p ? { background: platformBg(p) } : undefined}>
                    <PlatformIcon platform={p} className="size-3.5" />{platformInfo(p)?.label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={unTailor} title="Use the main post everywhere" className={cn(chip, "shrink-0 text-ink-3 hover:text-ink")}><Undo2 className="size-3.5" /><span className="hidden sm:inline">One post for all</span></button>
            </div>
          )}
          {editingNow !== "all"
            ? <p className="mt-2 text-[12.5px] text-ink-3">{`Only the ${platformInfo(editingNow)?.label} version changes here.`}</p>
            : vPlatforms.length > 0 && <p className="mt-2 text-[12.5px] text-ink-3">The main post goes to any account without its own version. Changed it? Press Make versions again.</p>}
          <label htmlFor="post-text" className="sr-only">Your post</label>
          <textarea id="post-text" value={cur} onChange={(ev) => setCur(ev.target.value)} disabled={blocked} rows={7} maxLength={5000}
            placeholder="Write your post, or let Ziggy write it…" className="mt-3 w-full resize-y rounded-xl bg-transparent text-[15.5px] leading-relaxed outline-none placeholder:text-ink-3" />
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible">
              {HELP.map((h) => (
                <button key={h.mode} type="button" onClick={() => help(h.mode)} disabled={blocked || !!busy || (!props.live && NEEDS_AI.includes(h.mode))}
                  title={!props.live && NEEDS_AI.includes(h.mode) ? "Needs live AI" : undefined} className={cn(chip, "shrink-0 bg-soft text-ink-2 hover:text-ink")}>
                  {busy === h.mode ? <Loader2 className="size-3.5 animate-spin" /> : <h.icon className="size-3.5" />}{h.label}
                </button>
              ))}
            </div>
            <span className={cn("text-[12px] tabular-nums", cur.trim().length > limit ? "font-semibold text-red-600" : "text-ink-3")}>{`${cur.trim().length} / ${limit}`}</span>
          </div>
          {tooLong.length > 0 && <p className="-mt-1 mb-3 text-[12.5px] text-red-700">{`Too long for ${tooLong.map((p) => platformInfo(p)!.label).join(" and ")}. Press Shorter and Ziggy will trim it.`}</p>}
          {/* One post, made right for every platform */}
          <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-soft px-3 py-2.5">
            <Layers className="size-4 shrink-0 text-[#db2777]" />
            <p className="min-w-0 flex-1 text-[13px] text-ink-2"><span className="font-semibold text-ink">{vPlatforms.length ? `${vPlatforms.length} versions ready` : "Make it right for each platform"}</span>{" "}<span className="text-ink-3">{vPlatforms.length ? "Check each one in its tab." : "Ziggy fits the length, tone, hashtags and links for each one."}</span></p>
            <button type="button" onClick={tailor} disabled={blocked || !!busy || !fullText} className={cn(chip, "shrink-0 bg-[#db2777] text-white")}>
              {busy === "tailor" ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}{vPlatforms.length ? "Make versions again" : "Make versions"}
            </button>
          </div>
        </div>

        {/* The picture */}
        <div className="border-t border-line px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <input ref={file} type="file" accept="image/*" className="hidden" onChange={(ev) => { onFile(ev.target.files?.[0]); ev.target.value = ""; }} />
            <button type="button" onClick={() => file.current?.click()} disabled={blocked} className={cn(chip, "bg-soft text-ink-2 hover:text-ink", media.kind === "upload" && "bg-ink text-on-ink")}><ImagePlus className="size-4" />Your picture</button>
            {(libraryPics.length > 0 || sitePics.length > 0 || props.onOpenLibrary) && <button type="button" onClick={() => setPicker(picker === "photos" ? "" : "photos")} disabled={blocked} aria-expanded={picker === "photos"} className={cn(chip, "bg-soft text-ink-2 hover:text-ink", (media.kind === "photo" || media.kind === "library") && "bg-ink text-on-ink")}><Images className="size-4" />Content library</button>}
            {kit && <button type="button" onClick={() => { setPicker(picker === "design" ? "" : "design"); if (media.kind !== "design") setMedia({ kind: "design", design: "photo", photo: media.kind === "photo" ? media.index : media.kind === "library" ? kitIndex(media.url) : 0 }); }} disabled={blocked} aria-expanded={picker === "design"}
              className={cn(chip, media.kind === "design" ? "bg-[#db2777] text-white" : "bg-[#fff0f7] text-[#be185d] hover:bg-[#ffe4f1]")}><Palette className="size-4" />Ziggy designs it</button>}
            <button type="button" onClick={() => setShowLink((s) => !s)} className={cn(chip, "bg-soft text-ink-2 hover:text-ink")}><Link2 className="size-4" />Link</button>
            {media.kind !== "none" && <button type="button" onClick={() => { setMedia({ kind: "none" }); setPicker(""); }} className={cn(chip, "text-ink-3 hover:text-red-600")}><X className="size-4" />Remove picture</button>}
          </div>
          {showLink && <input value={link} onChange={(ev) => setLink(ev.target.value)} type="url" inputMode="url" placeholder="https://" aria-label="Link" maxLength={2000} className="mt-2.5 h-10 w-full rounded-xl border border-line bg-panel px-3 text-[14px] outline-none focus:border-accent" />}
          {picker === "photos" && (
            <div className="mt-3 space-y-3">
              <div>
                <p className="mb-1.5 flex items-center gap-2 text-[12px] font-semibold text-ink-3">From your content library
                  {props.onOpenLibrary && <button type="button" onClick={props.onOpenLibrary} className="ms-auto font-semibold text-[#be185d] hover:underline">Add photos</button>}
                </p>
                {libraryPics.length ? (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {libraryPics.map((x) => (
                      <button key={x.id} type="button" onClick={() => setMedia({ kind: "library", url: x.url })} aria-label={x.note || (x.source === "design" ? "Saved design" : "Library photo")} title={x.note || undefined}
                        className={cn("relative size-20 shrink-0 overflow-hidden rounded-xl ring-2 transition", media.kind === "library" && media.url === x.url ? "ring-[#db2777]" : "ring-transparent hover:ring-line")}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={x.url} alt="" className="size-full object-cover" />
                        {x.source === "design" && <Palette className="absolute bottom-1 end-1 size-3.5 rounded bg-white/90 p-0.5 text-[#db2777]" />}
                      </button>
                    ))}
                  </div>
                ) : <p className="text-[12.5px] text-ink-3">Nothing here yet. Photos you upload and designs you save show up here.</p>}
              </div>
              {sitePics.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[12px] font-semibold text-ink-3">From your website</p>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {sitePics.map(({ src, i }) => (
                      <button key={src + i} type="button" onClick={() => setMedia({ kind: "photo", index: i })} aria-label={`Website photo ${i + 1}`}
                        className={cn("size-20 shrink-0 overflow-hidden rounded-xl ring-2 transition", media.kind === "photo" && media.index === i ? "ring-[#db2777]" : "ring-transparent hover:ring-line")}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          {picker === "design" && kit && media.kind === "design" && (
            <div className="mt-3">
              <p className="text-[12.5px] text-ink-3">Made from your words, in your brand. Pick a look, and the photo behind it:</p>
              <div className="mt-2 flex gap-2.5">
                {DESIGNS.map((d) => (
                  <button key={d} type="button" onClick={() => setMedia({ ...media, design: d })} aria-pressed={media.design === d} aria-label={`Design: ${d}`}
                    className={cn("w-24 overflow-hidden rounded-xl ring-2 transition", media.design === d ? "ring-[#db2777]" : "ring-transparent hover:ring-line")}>
                    <PieceThumb kit={kit} piece={designPiece(d, media.photo)} index={0} />
                  </button>
                ))}
              </div>
              {kit.photos.length > 1 && (
                <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
                  {kit.photos.map((src, i) => (
                    <button key={src + i} type="button" onClick={() => setMedia({ ...media, photo: i })} aria-label={`Use photo ${i + 1}`} className={cn("size-12 shrink-0 overflow-hidden rounded-lg ring-2", media.photo === i ? "ring-[#db2777]" : "ring-transparent")}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* When */}
        <div className="flex flex-wrap items-end gap-3 border-t border-line px-4 py-3 sm:px-5">
          <label className="text-[12.5px] font-semibold text-ink-3">Day
            <input type="date" value={date} min={dateKey(new Date())} onChange={(ev) => ev.target.value && setDate(ev.target.value)} className="mt-1 block h-10 rounded-xl border border-line bg-panel px-3 text-[14px] font-normal text-ink outline-none focus:border-accent" />
          </label>
          <label className="text-[12.5px] font-semibold text-ink-3">Time
            <input type="time" value={time} onChange={(ev) => ev.target.value && setTime(ev.target.value)} className="mt-1 block h-10 rounded-xl border border-line bg-panel px-3 text-[14px] font-normal text-ink outline-none focus:border-accent" />
          </label>
          <div className="ms-auto flex flex-wrap gap-2">
            <button type="button" onClick={schedule} disabled={blocked || !!busy || !fullText} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-soft px-4 text-[13.5px] font-semibold disabled:opacity-50">
              {busy === "save" ? <Loader2 className="size-4 animate-spin" /> : <CalendarClock className="size-4" />}{auto.length && props.autoReady ? "Schedule" : "Add to calendar"}
            </button>
            {props.accounts.length > 0 && (
              <button type="button" onClick={postNow} disabled={blocked || !!busy || !picked.length} className="inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[13.5px] font-semibold text-white shadow-lg disabled:opacity-50" style={{ background: "linear-gradient(135deg,#f472b6,#db2777)" }}>
                {busy === "post" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}Post now
              </button>
            )}
          </div>
        </div>
        <div className="space-y-2 px-4 pb-4 sm:px-5">
          {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-800 ring-1 ring-red-200">{error}</p>}
          {note && <p role="status" className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-[13px] text-emerald-900 ring-1 ring-emerald-200"><CheckCircle2 className="size-4 shrink-0" />{note}</p>}
          {results && (
            <ul className="space-y-1.5" aria-label="Where it was posted">
              {results.map((r) => {
                const a = props.accounts.find((x) => x.id === r.id);
                return (
                  <li key={r.id} className={cn("flex items-start gap-2 rounded-xl px-3 py-2 text-[13px] ring-1", r.ok ? "bg-emerald-50 text-emerald-900 ring-emerald-200" : "bg-amber-50 text-amber-900 ring-amber-200")}>
                    {r.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <XCircle className="mt-0.5 size-4 shrink-0" />}
                    <span className="min-w-0 flex-1"><strong>{a?.name || a?.handle} · {a && platformInfo(a.platform)?.label}</strong>{" "}{r.ok ? "Posted!" : r.error}</span>
                    {r.ok && r.url && <a href={r.url} target="_blank" rel="noopener" className="inline-flex shrink-0 items-center gap-0.5 font-semibold underline">See it<ArrowUpRight className="size-3" /></a>}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="text-[12px] text-ink-3">{!props.autoReady ? "Nothing is posted until you press Post now. Posts in your calendar wait there for you to post them on the day." : auto.length ? "Schedule and Ziggy posts it at that time to the accounts you ticked, even when you're not here." : "Pick connected accounts and Ziggy posts it by himself at the time you choose. Without them, it waits in your calendar for you."}</p>
        </div>
      </section>

      {/* How it will look */}
      <section aria-label="Preview" className="lg:sticky lg:top-20">
        <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Preview on">
          {previewPlatforms.map((p) => (
            <button key={p} type="button" role="tab" aria-selected={on === p} onClick={() => { setTab(p); if (vPlatforms.length) setEditing(versions[p] != null ? p : "all"); }}
              className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold ring-1 transition", on === p ? "text-white ring-transparent" : "bg-panel text-ink-2 ring-line hover:text-ink")}
              style={on === p ? { background: platformBg(p) } : undefined}>
              <PlatformIcon platform={p} className="size-3.5" />{platformInfo(p)?.label}
            </button>
          ))}
        </div>
        <div className="rounded-[28px] bg-[radial-gradient(120%_100%_at_50%_0%,#fdf2f8,#f4f4f5)] px-3 py-6 ring-1 ring-line dark:bg-[radial-gradient(120%_100%_at_50%_0%,#3b1530,#18181b)] sm:px-6">
          <PostPreview platform={on} who={who} text={versionOf(on)} image={mediaUrl} link={on === "instagram" ? "" : link} />
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={copy} disabled={!versionOf(on)} className={cn(chip, "bg-soft text-ink-2 hover:text-ink")}>{copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}{copied ? "Copied" : "Copy words"}</button>
          {media.kind !== "none" && <button type="button" onClick={download} className={cn(chip, "bg-soft text-ink-2 hover:text-ink")}><Download className="size-3.5" />Download picture</button>}
          {props.onSaved && (media.kind === "upload" || media.kind === "design" || saved) && (
            <button type="button" onClick={saveToLibrary} disabled={blocked || saved || !!busy} className={cn(chip, saved ? "bg-emerald-50 text-emerald-700" : "bg-[#fff0f7] text-[#be185d] hover:bg-[#ffe4f1]")}>
              {busy === "lib" ? <Loader2 className="size-3.5 animate-spin" /> : saved ? <Check className="size-3.5" /> : <BookmarkPlus className="size-3.5" />}{saved ? "In your library" : "Save to library"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

/** Draw one of Ziggy's designs at full size. */
async function renderDesign(kit: BrandKit, p: SocialPiece, type: "image/png" | "image/jpeg"): Promise<Blob> {
  const a = await loadAssets(kit, [p.photo]);
  const f = SIZES.post;
  const canvas = document.createElement("canvas");
  canvas.width = f.w; canvas.height = f.h;
  drawFrame(canvas.getContext("2d")!, kit, a, p, DESIGNS[p.design ?? 0], 0);
  return canvasBlob(canvas, type, type === "image/jpeg" ? 0.9 : undefined);
}
