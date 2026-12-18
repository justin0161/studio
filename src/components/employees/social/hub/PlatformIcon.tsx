import { siFacebook, siInstagram, siPinterest, siTiktok, siX, siYoutube } from "simple-icons";
import type { AccountPlatform } from "@/lib/social/platforms";
import { cn } from "@/lib/utils";

const PATHS: Partial<Record<AccountPlatform, string>> = {
  instagram: siInstagram.path, facebook: siFacebook.path, tiktok: siTiktok.path, youtube: siYoutube.path, x: siX.path, pinterest: siPinterest.path,
};
const BG: Record<AccountPlatform, string> = {
  instagram: "linear-gradient(45deg,#feda75 0%,#fa7e1e 25%,#d62976 55%,#962fbf 80%,#4f5bd5 100%)",
  facebook: "#1877f2", tiktok: "#111111", linkedin: "#0a66c2", youtube: "#ff0000", x: "#000000", pinterest: "#e60023",
};

/** The platform's logo: plain (inherits colour), or as a small app-style tile. */
export function PlatformIcon({ platform, tile = false, className }: { platform: AccountPlatform; tile?: boolean; className?: string }) {
  const path = PATHS[platform];
  const glyph = path
    ? <svg viewBox="0 0 24 24" aria-hidden className={tile ? "size-[58%]" : cn("size-4", className)} fill="currentColor"><path d={path} /></svg>
    : <span aria-hidden className={cn("font-bold leading-none tracking-tight", tile ? "text-[0.62em]" : className)} style={{ fontFamily: "Arial, sans-serif" }}>in</span>;
  if (!tile) return glyph;
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-[28%] text-white", className ?? "size-8 text-[20px]")} style={{ background: BG[platform] }}>
      {glyph}
    </span>
  );
}

export const platformBg = (p: AccountPlatform) => BG[p];
