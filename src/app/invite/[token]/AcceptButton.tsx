"use client";

import { useState, useTransition } from "react";
import { Alert, Button } from "@/components/ui";
import { acceptInvite } from "@/app/actions/workspace";

export function AcceptButton({ token }: { token: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <div className="mt-6 space-y-3">
      <Button className="w-full" size="lg" disabled={pending} onClick={() => start(async () => { const r = await acceptInvite(token); if (r && !r.ok) setError(r.error); })}>{pending ? "Joining…" : "Accept invitation"}</Button>
      {error && <Alert tone="bad">{error}</Alert>}
    </div>
  );
}
