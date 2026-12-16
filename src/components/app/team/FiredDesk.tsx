"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeft, Loader2, UserPlus } from "lucide-react";
import { EmployeeAvatar } from "@/components/employees/EmployeeAvatar";
import { setHired } from "@/app/actions/employees";
import type { Member } from "@/lib/employees/roster";

/** A fired teammate's desk: closed, with one button to hire them back. */
export function FiredDesk({ member, canEdit }: { member: Member; canEdit: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const hire = () => start(async () => {
    const r = await setHired(member.id, true);
    if (!r.ok) { setError(r.error); return; }
    router.refresh();
  });
  return (
    <div className="mx-auto max-w-lg animate-fade-up py-10 text-center">
      <EmployeeAvatar id={member.id} still className="mx-auto size-28 opacity-70 grayscale" />
      <h1 className="mt-4 text-[1.6rem] font-semibold tracking-[-0.03em]">{`${member.name} is off the team`}</h1>
      <p className="mx-auto mt-2 max-w-sm text-[14.5px] text-ink-3">{`This desk is closed. Hire ${member.name} back and the desk opens again, with everything just as it was.`}</p>
      {error && <p role="alert" className="mt-4 text-[13px] text-bad">{error}</p>}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        {canEdit && (
          <button onClick={hire} disabled={pending} className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-[14px] font-semibold text-white transition hover:brightness-110 disabled:opacity-60" style={{ background: member.colors.to }}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />}{`Hire ${member.name} back`}
          </button>
        )}
        <Link href="/app" className="inline-flex h-11 items-center gap-1.5 rounded-xl px-4 text-[14px] font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-soft"><ArrowLeft className="size-4 rtl:rotate-180" />Back to Home</Link>
      </div>
    </div>
  );
}
