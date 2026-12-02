"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Alert, Button, Input, Label } from "@/components/ui";

export function safeNext(next?: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/app";
}

export function LoginForm({ next, error: initialError }: { next?: string; error?: string }) {
  const router = useRouter();
  const [error, setError] = useState(initialError ?? "");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    setError("");
    const { error } = await createClient().auth.signInWithPassword({ email: String(fd.get("email")), password: String(fd.get("password")) });
    if (error) {
      setLoading(false);
      setError(error.message === "Email not confirmed" ? "Please confirm your email address first. Check your inbox for the link." : error.message);
      return;
    }
    router.replace(safeNext(next));
    router.refresh();
  }

  return (
    <div className="animate-fade-up">
      <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-1.5 text-sm text-ink-2">Log in to manage your websites.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" required autoComplete="email" autoFocus /></div>
        <div>
          <div className="flex items-center justify-between"><Label htmlFor="password">Password</Label><Link href="/forgot-password" className="mb-1.5 text-[13px] text-accent hover:underline">Forgot password?</Link></div>
          <Input id="password" name="password" type="password" required autoComplete="current-password" />
        </div>
        {error && <Alert tone="bad">{error}</Alert>}
        <Button type="submit" className="w-full" size="lg" disabled={loading}>{loading ? "Logging in…" : "Log in"}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-2">New to Studio? <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-accent hover:underline">Create a free account</Link></p>
    </div>
  );
}
