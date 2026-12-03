import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  // Only show known messages; never echo text from the URL.
  const messages: Record<string, string> = {
    guest_unavailable: "Guest access isn't switched on yet. In Supabase, go to Authentication → Sign In / Providers and turn on “Allow anonymous sign-ins”. Until then, please log in or sign up.",
    auth: "That sign-in link is invalid or has expired. Please log in again.",
  };
  return <LoginForm next={sp.next} error={sp.error ? messages[sp.error] ?? "Something went wrong. Please try again." : undefined} />;
}
