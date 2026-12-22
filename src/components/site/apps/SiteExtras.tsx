"use client";

import { useState, useSyncExternalStore } from "react";
import { contrastText } from "@/lib/site/theme";
import { whatsAppLink, type WhatsAppSettings } from "@/lib/apps/whatsapp";
import type { AnnouncementSettings } from "@/lib/apps/announcement";

/** The WhatsApp button in the corner. It sits above the booking button when they share a side. */
export function WhatsAppButton({ s, stacked }: { s: WhatsAppSettings; stacked: boolean }) {
  if (!s.number) return null;
  return (
    <a href={whatsAppLink(s)} target="_blank" rel="noopener" aria-label={s.label}
      className={`fixed z-[60] inline-flex h-12 items-center gap-2 rounded-full bg-[#25d366] px-4 text-[15px] font-semibold text-white shadow-[0_12px_30px_-10px_rgba(0,0,0,.45)] transition hover:-translate-y-0.5 hover:bg-[#1fbe5b] ${s.side === "left" ? "left-5" : "right-5"} ${stacked ? "bottom-20" : "bottom-5"}`}>
      <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z" />
      </svg>
      <span className="hidden sm:inline">{s.label}</span>
    </a>
  );
}

const noop = () => () => {};
const KEY = "maxxe-bar-closed";

/** One line across the top of the page. Closing it hides it for this visitor until the words change. */
export function AnnouncementBar({ s, primary }: { s: AnnouncementSettings; primary: string }) {
  const closedFor = useSyncExternalStore(noop, () => { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } }, () => "");
  const [closed, setClosed] = useState(false);
  if (closed || (s.dismissible && closedFor === s.text)) return null;
  const bg = s.tone === "dark" ? "#111114" : s.tone === "soft" ? `color-mix(in oklab, ${primary} 14%, white)` : primary;
  const fg = s.tone === "dark" ? "#fff" : s.tone === "soft" ? "#111" : contrastText(primary);
  const close = () => { setClosed(true); try { localStorage.setItem(KEY, s.text); } catch { /* storage blocked */ } };
  return (
    <div role="region" aria-label="Announcement" className="relative z-[70] flex min-h-10 items-center justify-center gap-3 px-10 py-2 text-center text-[14px] font-medium" style={{ background: bg, color: fg }}>
      <span>{s.text}</span>
      {s.linkUrl && s.linkLabel && (
        <a href={s.linkUrl} className="shrink-0 rounded-full px-3 py-1 text-[13px] font-semibold underline-offset-2 ring-1 ring-current/30 transition hover:underline" style={{ color: fg }}>{s.linkLabel}</a>
      )}
      {s.dismissible && (
        <button type="button" onClick={close} aria-label="Close" className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full opacity-70 transition hover:opacity-100">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      )}
    </div>
  );
}
