"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Input, Label } from "@/components/ui";
import { renameWorkspace, updateProfile } from "@/app/actions/workspace";
import { createClient } from "@/lib/supabase/client";

function useResult() {
  const [msg, setMsg] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  return { msg, ok: (text: string) => setMsg({ tone: "good", text }), fail: (text: string) => setMsg({ tone: "bad", text }) };
}

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [value, setValue] = useState(name);
  const [pending, start] = useTransition();
  const r = useResult();
  const router = useRouter();
  return (
    <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); start(async () => { const res = await updateProfile(value); if (res.ok) { r.ok("Profile updated."); router.refresh(); } else r.fail(res.error); }); }}>
      <div><Label>Name</Label><Input value={value} onChange={(e) => setValue(e.target.value)} maxLength={100} /></div>
      <div><Label>Email</Label><Input value={email} disabled /></div>
      {r.msg && <Alert tone={r.msg.tone}>{r.msg.text}</Alert>}
      <Button disabled={pending}>Save profile</Button>
    </form>
  );
}

export function PasswordForm() {
  const [pending, setPending] = useState(false);
  const r = useResult();
  return (
    <form className="mt-4 space-y-4" onSubmit={async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const pw = String(new FormData(form).get("password"));
      if (pw.length < 8) return r.fail("Use at least 8 characters.");
      setPending(true);
      const { error } = await createClient().auth.updateUser({ password: pw });
      setPending(false);
      if (error) r.fail(error.message); else { r.ok("Password updated."); form.reset(); }
    }}>
      <div><Label>New password</Label><Input name="password" type="password" minLength={8} autoComplete="new-password" required /></div>
      {r.msg && <Alert tone={r.msg.tone}>{r.msg.text}</Alert>}
      <Button disabled={pending} variant="secondary">Change password</Button>
    </form>
  );
}

export function WorkspaceForm({ name, canEdit }: { name: string; canEdit: boolean }) {
  const [value, setValue] = useState(name);
  const [pending, start] = useTransition();
  const r = useResult();
  const router = useRouter();
  return (
    <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); start(async () => { const res = await renameWorkspace(value); if (res.ok) { r.ok("Workspace renamed."); router.refresh(); } else r.fail(res.error); }); }}>
      <div><Label>Workspace name</Label><Input value={value} onChange={(e) => setValue(e.target.value)} disabled={!canEdit} maxLength={80} /></div>
      {r.msg && <Alert tone={r.msg.tone}>{r.msg.text}</Alert>}
      {canEdit && <Button disabled={pending}>Save workspace</Button>}
    </form>
  );
}
