"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Input, Select } from "@/components/ui";
import { changeMemberRole, inviteMember, removeMember, revokeInvite } from "@/app/actions/workspace";

export function InviteForm() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "editor" | "viewer">("editor");
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); start(async () => {
      const r = await inviteMember(email, role);
      if (!r.ok) { setError(r.error); setLink(""); return; }
      setError(""); setEmail(""); setLink(`${window.location.origin}/invite/${r.token}`); router.refresh();
    }); }}>
      <Input type="email" required placeholder="colleague@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      <div className="flex gap-2">
        <Select value={role} onChange={(e) => setRole(e.target.value as typeof role)}><option value="admin">Admin</option><option value="editor">Editor</option><option value="viewer">Viewer</option></Select>
        <Button disabled={pending}>{pending ? "Inviting…" : "Create invite"}</Button>
      </div>
      {error && <Alert tone="bad">{error}</Alert>}
      {link && (
        <Alert tone="good">
          Invitation created. Send them this link:
          <div className="mt-2 flex gap-2"><input readOnly value={link} className="min-w-0 flex-1 rounded-md border border-good/20 bg-panel px-2 py-1 font-mono text-xs text-ink" onFocus={(e) => e.target.select()} />
            <button type="button" className="text-xs font-medium underline" onClick={() => navigator.clipboard.writeText(link)}>Copy</button></div>
        </Alert>
      )}
    </form>
  );
}

export function MemberControls({ userId, role }: { userId: string; role: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="flex items-center gap-2">
      <select disabled={pending} value={role} className="h-8 rounded-lg border border-line-2 px-2 text-[13px]" onChange={(e) => start(async () => { const r = await changeMemberRole(userId, e.target.value as "editor"); if (!r.ok) alert(r.error); router.refresh(); })}>
        <option value="admin">Admin</option><option value="editor">Editor</option><option value="viewer">Viewer</option>
      </select>
      <button disabled={pending} className="text-xs text-ink-3 hover:text-bad" onClick={() => { if (confirm("Remove this person from the workspace?")) start(async () => { const r = await removeMember(userId); if (!r.ok) alert(r.error); router.refresh(); }); }}>Remove</button>
    </div>
  );
}

export function RevokeInvite({ id, token }: { id: string; token: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <span className="flex gap-3">
      <button className="hover:text-ink" onClick={() => navigator.clipboard.writeText(`${window.location.origin}/invite/${token}`)}>Copy link</button>
      <button disabled={pending} className="hover:text-bad" onClick={() => start(async () => { await revokeInvite(id); router.refresh(); })}>Revoke</button>
    </span>
  );
}
