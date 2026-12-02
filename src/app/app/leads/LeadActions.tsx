"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mail, MailOpen, Trash2 } from "lucide-react";
import { deleteLead, setLeadRead } from "@/app/actions/sites";

export function LeadActions({ id, read, canDelete }: { id: string; read: boolean; canDelete: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const btn = "rounded-lg border border-line-2 bg-panel p-1.5 text-ink-2 hover:bg-soft disabled:opacity-50";
  return (
    <div className="flex gap-1">
      <button disabled={pending} className={btn} title={read ? "Mark as unread" : "Mark as read"} onClick={() => start(async () => { await setLeadRead(id, !read); router.refresh(); })}>
        {read ? <Mail className="size-4" /> : <MailOpen className="size-4" />}
      </button>
      {canDelete && <button disabled={pending} className={btn + " hover:text-bad"} title="Delete" onClick={() => { if (confirm("Delete this enquiry permanently?")) start(async () => { await deleteLead(id); router.refresh(); }); }}><Trash2 className="size-4" /></button>}
    </div>
  );
}
