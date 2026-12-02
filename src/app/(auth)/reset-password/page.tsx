"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Alert, Button, Input, Label } from "@/components/ui";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password"));
    if (password.length < 8) return setError("Use at least 8 characters.");
    setLoading(true);
    const { error } = await createClient().auth.updateUser({ password });
    setLoading(false);
    if (error) return setError(error.message.includes("session") ? "This reset link has expired. Request a new one." : error.message);
    router.replace("/app");
  }
  return (
    <div className="animate-fade-up">
      <h1 className="text-2xl font-semibold tracking-tight">Choose a new password</h1>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div><Label htmlFor="password">New password</Label><Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" autoFocus /></div>
        {error && <Alert tone="bad">{error}</Alert>}
        <Button className="w-full" size="lg" disabled={loading}>{loading ? "Saving…" : "Update password"}</Button>
      </form>
    </div>
  );
}
