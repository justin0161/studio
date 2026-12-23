"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { Alert, Button } from "@/components/ui";
import { UserAvatar } from "@/components/app/UserAvatar";
import { createClient } from "@/lib/supabase/client";
import { setProfilePhoto } from "@/app/actions/workspace";

/** Opens a photo, even where createImageBitmap can't (some phones and HEIC photos): an <img> decodes what the browser can show. */
async function open(file: File): Promise<{ src: CanvasImageSource; w: number; h: number; done: () => void }> {
  try {
    const bmp = await createImageBitmap(file);
    return { src: bmp, w: bmp.width, h: bmp.height, done: () => bmp.close() };
  } catch {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    try { await img.decode(); } catch { URL.revokeObjectURL(url); throw new Error("decode"); }
    return { src: img, w: img.naturalWidth, h: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
  }
}

/** Crops the middle square of a photo and shrinks it to 320px, so uploads are small and always look right. */
async function squarePhoto(file: File): Promise<Blob> {
  const pic = await open(file);
  const side = Math.min(pic.w, pic.h);
  const out = 320;
  const canvas = document.createElement("canvas");
  canvas.width = out; canvas.height = out;
  const g = canvas.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(pic.src, (pic.w - side) / 2, (pic.h - side) / 2, side, side, 0, 0, out, out);
  pic.done();
  // Older Safari can't make WebP and quietly makes PNG instead; JPEG works everywhere and stays small.
  const as = (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.9));
  const webp = await as("image/webp");
  const blob = webp?.type === "image/webp" ? webp : await as("image/jpeg");
  if (!blob) throw new Error("encode");
  return blob;
}

const PHOTO = /\.(jpe?g|png|webp|heic|heif|gif|avif)$/i;

export function PhotoForm({ userId, name, photo }: { userId: string; name: string; photo: string | null; guest?: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  async function choose(file: File) {
    setMsg(null);
    if (!(file.type.startsWith("image/") || (!file.type && PHOTO.test(file.name)))) return setMsg({ tone: "bad", text: "Please choose a photo (JPG, PNG or WebP)." });
    if (file.size > 15 * 1024 * 1024) return setMsg({ tone: "bad", text: "That photo is over 15 MB. Please choose a smaller one." });
    setBusy(true);
    try {
      const blob = await squarePhoto(file);
      const supabase = createClient();
      const path = `${userId}/${Date.now()}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
      const { error } = await supabase.storage.from("avatars").upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
      if (error) throw error;
      const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      const r = await setProfilePhoto(url);
      if (!r.ok) throw new Error(r.error);
      setMsg({ tone: "good", text: "Photo updated." });
      router.refresh();
    } catch (e) {
      setMsg({ tone: "bad", text: e instanceof Error && e.message && !/encode|decode|fetch|mime|bucket|policy|security/i.test(e.message) ? e.message : "Couldn't use that photo. Please try another, like a JPG or PNG." });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true); setMsg(null);
    const r = await setProfilePhoto(null);
    setBusy(false);
    if (r.ok) { setMsg({ tone: "good", text: "Photo removed." }); router.refresh(); } else setMsg({ tone: "bad", text: r.error });
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-5">
        <button type="button" onClick={() => input.current?.click()} disabled={busy} aria-label={photo ? "Change photo" : "Add a photo"}
          className="group relative rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30 disabled:cursor-default">
          <UserAvatar name={name} photo={photo} size={88} />
          {<span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition group-hover:opacity-100">{busy ? <Loader2 className="size-6 animate-spin" /> : <Camera className="size-6" />}</span>}
        </button>
        <div className="min-w-0 flex-1">
          {(
            <>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" disabled={busy} onClick={() => input.current?.click()}>{busy ? <Loader2 className="size-3.5 animate-spin" /> : <Camera className="size-3.5" />}{photo ? "Change photo" : "Upload a photo"}</Button>
                {photo && <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={remove}><Trash2 className="size-3.5" />Remove</Button>}
              </div>
              <p className="mt-2 text-[12.5px] text-ink-3">A square photo works best. We crop the middle and keep it small. Your team can see it.</p>
            </>
          )}
        </div>
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) choose(f); }} />
      {msg && <Alert tone={msg.tone} className="mt-4">{msg.text}</Alert>}
    </div>
  );
}
