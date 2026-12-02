"use client";

import { useState } from "react";

export function ContactForm({
  siteId, path, title, submitLabel, showPhone, live,
}: { siteId: string | null; path: string; title: string; submitLabel: string; showPhone: boolean; live: boolean }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!live || !siteId) return;
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setState("sending");
    try {
      const res = await fetch("/api/forms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ siteId, path, ...data }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Something went wrong");
      setState("sent");
      form.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setState("error");
    }
  }

  const field =
    "w-full rounded-[calc(var(--s-radius)*0.7)] border border-[var(--s-border)] bg-[var(--s-bg)] px-4 py-3 text-[15px] text-[var(--s-text)] outline-none transition focus:border-[var(--s-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--s-primary)_25%,transparent)]";

  if (state === "sent") {
    return (
      <div className="rounded-[var(--s-radius)] border border-[var(--s-border)] bg-[var(--s-bg)] p-8 text-center">
        <p className="text-lg font-semibold [font-family:var(--s-heading)]">Thank you!</p>
        <p className="mt-2 text-[var(--s-muted)]">Your message has been sent. We&apos;ll be in touch soon.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-[var(--s-radius)] border border-[var(--s-border)] bg-[var(--s-bg)] p-6 shadow-sm @2xl:p-8">
      <p className="text-lg font-semibold [font-family:var(--s-heading)]">{title}</p>
      <input className={field} name="name" placeholder="Your name" required maxLength={200} autoComplete="name" />
      <input className={field} name="email" type="email" placeholder="Email address" required maxLength={254} autoComplete="email" />
      {showPhone && <input className={field} name="phone" placeholder="Phone (optional)" maxLength={50} autoComplete="tel" />}
      <textarea className={field + " min-h-32"} name="message" placeholder="How can we help?" required maxLength={5000} />
      {/* honeypot */}
      <input type="text" name="company_website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <button
        type="submit"
        disabled={state === "sending" || !live}
        className="w-full rounded-[calc(var(--s-radius)*0.7)] bg-[var(--s-primary)] px-5 py-3 font-semibold text-[var(--s-on-primary)] transition hover:opacity-90 disabled:opacity-60"
      >
        {state === "sending" ? "Sending…" : submitLabel}
      </button>
      {!live && <p className="text-center text-xs text-[var(--s-muted)]">Preview only. The form accepts enquiries once the site is published.</p>}
      {state === "error" && <p className="text-center text-sm text-red-600">{error}</p>}
    </form>
  );
}
