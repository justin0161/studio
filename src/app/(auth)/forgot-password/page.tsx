"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Alert, Button, Input, Label } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const email = String(new FormData(e.currentTarget).get("email"));
    const { error } = await createClient().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/callback?next=/reset-password` });
    setLoading(false);
    if (error) setError(error.message); else setSent(true);
  }
  return (
    <div className="animate-fade-up">
      <h1 className="text-2xl font-semibold tracking-tight">Reset your password</h1>
      {sent ? (
        <Alert tone="good" className="mt-6">If an account exists for that email, a reset link is on its way.</Alert>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <p className="text-sm text-ink-2">Enter your email and we&apos;ll send you a link to choose a new password.</p>
          <div><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" required autoFocus /></div>
          {error && <Alert tone="bad">{error}</Alert>}
          <Button className="w-full" size="lg" disabled={loading}>{loading ? "Sending…" : "Send reset link"}</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link href="/login" className="text-accent hover:underline">Back to log in</Link></p>
    </div>
  );
}
