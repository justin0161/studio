"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { Alert, Button } from "@/components/ui";
import { UserAvatar } from "@/components/app/UserAvatar";
import { createClient } from "@/lib/supabase/client";
import { setProfilePhoto } from "@/app/actions/workspace";

/** Crops the middle square of a photo and shrinks it to 320px, so uploads are small and always look right. */
async function squareWebp(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const out = 320;
  const canvas = document.createElement("canvas");
  canvas.width = out; canvas.height = out;
  const g = canvas.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, out, out);
  bmp.close();
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/webp", 0.9));
}

export function PhotoForm({ userId, name, photo, guest }: { userId: string; name: string; photo: string | null; guest: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  async function choose(file: File) {
    setMsg(null);
    if (!/^image\/(jpeg|png|webp|heic|heif|gif|avif)$/.test(file.type)) return setMsg({ tone: "bad", text: "Please choose a photo (JPG, PNG or WebP)." });
    if (file.size > 15 * 1024 * 1024) return setMsg({ tone: "bad", text: "That photo is over 15 MB. Please choose a smaller one." });
    setBusy(true);
    try {
      const blob = await squareWebp(file);
      const supabase = createClient();
      const path = `${userId}/${Date.now()}.webp`;
      const { error } = await supabase.storage.from("avatars").upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });
      if (error) throw error;
      const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      const r = await setProfilePhoto(url);
      if (!r.ok) throw new Error(r.error);
      setMsg({ tone: "good", text: "Photo updated." });
      router.refresh();
    } catch (e) {
      setMsg({ tone: "bad", text: e instanceof Error && e.message && !/encode|fetch/i.test(e.message) ? e.message : "Couldn't use that photo. Please try another." });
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
        <button type="button" onClick={() => !guest && input.current?.click()} disabled={guest || busy} aria-label={photo ? "Change photo" : "Add a photo"}
          className="group relative rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30 disabled:cursor-default">
          <UserAvatar name={name} photo={photo} size={88} />
          {!guest && <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition group-hover:opacity-100">{busy ? <Loader2 className="size-6 animate-spin" /> : <Camera className="size-6" />}</span>}
        </button>
        <div className="min-w-0 flex-1">
          {guest ? (
            <p className="text-sm text-ink-3">Create a free account to add your photo.</p>
          ) : (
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
