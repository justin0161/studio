"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Maximize2, X } from "lucide-react";
import Link from "next/link";
import { TeamChat } from "@/components/employees/chat/TeamChat";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import type { ChatMessage } from "@/lib/employees/chat";

const OPEN = "maxxe:open";
/** Opens the Maxxe panel from anywhere in the app. */
export const openMaxxe = () => window.dispatchEvent(new Event(OPEN));

/**
 * Maxxe, sliding in from the right over whatever page you're on. It's the same conversation as
 * the full chat page (Maxxe keeps one thread for the whole account), loaded fresh each time.
 */
export function MaxxePanel({ canEdit, guest, siteId }: { canEdit: boolean; guest: boolean; siteId: string | null }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [error, setError] = useState(false);
  const path = usePathname();

  useEffect(() => {
    const show = () => { setOpen(true); setError(false); setMessages(null); };
    window.addEventListener(OPEN, show);
    return () => window.removeEventListener(OPEN, show);
  }, []);
  // Load the conversation each time it opens.
  useEffect(() => {
    if (!open || messages) return;
    let live = true;
    fetch(`/api/employees/chat?member=maxxe${siteId ? `&site=${encodeURIComponent(siteId)}` : ""}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : Promise.reject())).then((j) => { if (live) setMessages(j.messages ?? []); }).catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [open, messages, siteId]);
  // Close on Escape, and when moving to another page.
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);
  const [seenPath, setSeenPath] = useState(path);
  if (seenPath !== path) { setSeenPath(path); if (open) setOpen(false); }

  return (
    <div aria-hidden={!open} className={`fixed inset-0 z-[70] ${open ? "" : "pointer-events-none"}`}>
      <button type="button" tabIndex={open ? 0 : -1} aria-label="Close chat" onClick={() => setOpen(false)}
        className={`absolute inset-0 bg-[rgba(9,9,20,.28)] backdrop-blur-[2px] transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />
      <aside role="dialog" aria-modal="true" aria-label="Chat with Maxxe"
        className={`absolute inset-y-0 right-0 flex w-full flex-col bg-canvas shadow-[-30px_0_60px_-30px_rgba(15,23,42,.45)] transition-transform duration-300 ease-[cubic-bezier(.3,.8,.3,1)] sm:inset-y-2 sm:right-2 sm:w-[440px] sm:overflow-hidden sm:rounded-[26px] sm:ring-1 sm:ring-line ${open ? "translate-x-0" : "translate-x-[105%]"}`}>
        <header className="flex shrink-0 items-center gap-3 border-b border-line/70 bg-panel px-4 py-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[radial-gradient(circle_at_50%_35%,var(--panel),var(--accent-soft))]"><EmployeeAvatar id="maxxe" className="size-10" /></span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block text-[15px] font-semibold">Maxxe</span>
            <span className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-ink-3"><span className="size-1.5 rounded-full bg-emerald-500" />Online · here to help</span>
          </span>
          <Link href="/app" aria-label="Open the full chat" data-tip="Full screen" className="grid size-9 place-items-center rounded-full text-ink-3 transition hover:bg-soft hover:text-ink"><Maximize2 className="size-4" /></Link>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid size-9 place-items-center rounded-full text-ink-3 transition hover:bg-soft hover:text-ink"><X className="size-5" /></button>
        </header>
        <div className="min-h-0 flex-1 px-3 pt-3">
          {open && messages ? (
            <TeamChat member="maxxe" messages={messages} unlocked={false} canEdit={canEdit} guest={guest} siteId={siteId} className="h-full" />
          ) : open && error ? (
            <p className="grid h-full place-items-center px-6 text-center text-[14px] text-ink-3">Couldn&apos;t load the chat. Check your connection and try again.</p>
          ) : open ? (
            <div className="space-y-3 pt-4" aria-busy="true">
              {[70, 45, 60].map((w, i) => <div key={i} className={`h-11 animate-pulse rounded-2xl bg-soft ${i % 2 ? "ms-auto" : ""}`} style={{ width: `${w}%` }} />)}
            </div>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
