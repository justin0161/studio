"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/client";
import { Alert, Button, Input, Label } from "@/components/ui";
import { safeNext } from "@/lib/utils";
import { REFERRAL_COOKIE, REFERRAL_RE } from "@/lib/points";
import { POINTS_ON } from "@/lib/features";

/** The friend invite code from the link (?ref=) or the cookie /r/<code> set. */
function referralCode(fromUrl: string | null): string | undefined {
  const c = (fromUrl || document.cookie.split("; ").find((x) => x.startsWith(`${REFERRAL_COOKIE}=`))?.split("=")[1] || "").toLowerCase();
  return REFERRAL_RE.test(c) ? c : undefined;
}

function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const invited = REFERRAL_RE.test((params.get("ref") || "").toLowerCase());
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email")).trim();
    const password = String(fd.get("password"));
    if (password.length < 8) return setError("Use at least 8 characters for your password.");
    setLoading(true);
    setError("");
    const { data, error } = await createClient().auth.signUp({
      email, password,
      options: { data: { full_name: String(fd.get("name")).trim(), referral: referralCode(params.get("ref")) }, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    setLoading(false);
    if (error) return setError(error.message);
    if (data.session) { router.replace(next); router.refresh(); return; }
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="animate-fade-up">
        <div className="mb-6 flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-2xl">✉️</div>
        <h1 className="text-2xl font-semibold tracking-tight">Check your email</h1>
        <p className="mt-2 text-ink-2">We sent a confirmation link to <strong className="text-ink">{sentTo}</strong>. Click it to activate your account and you&apos;ll be taken straight to your dashboard.</p>
        <p className="mt-6 text-sm text-ink-3">Didn&apos;t get it? Check your spam folder, or <button className="text-accent hover:underline" onClick={() => setSentTo("")}>try again</button>.</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <h1 className="text-2xl font-semibold tracking-tight">Create your free account</h1>
      <p className="mt-1.5 text-sm text-ink-2">Build your first website in under a minute.</p>
      {POINTS_ON && invited && <p className="mt-4 rounded-xl bg-accent-soft px-3.5 py-2.5 text-[13px] text-accent-ink">A friend invited you. Publish your first website and you&apos;ll both get bonus Work Office Points.</p>}
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div><Label htmlFor="name">Your name</Label><Input id="name" name="name" required autoComplete="name" autoFocus maxLength={100} /></div>
        <div><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" required autoComplete="email" /></div>
        <div><Label htmlFor="password">Password</Label><Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" /></div>
        {error && <Alert tone="bad">{error}</Alert>}
        <Button type="submit" className="w-full" size="lg" disabled={loading}>{loading ? "Creating account…" : "Create account"}</Button>
        <p className="text-center text-xs text-ink-3">By signing up you agree to our terms of service and privacy policy.</p>
      </form>
      <p className="mt-6 text-center text-sm text-ink-2">Already have an account? <Link href="/login" className="font-medium text-accent hover:underline">Log in</Link></p>
    </div>
  );
}

export default function SignupPage() {
  return <Suspense><SignupForm /></Suspense>;
}
