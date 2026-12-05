import type { Metadata } from "next";
import { Card, Logo } from "@/components/ui";
import { getContext } from "@/lib/data";
import { AcceptButton } from "./AcceptButton";
import { ThemeScope } from "@/components/theme/ThemeToggle";

export const metadata: Metadata = { title: "Join workspace" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ctx = await getContext();
  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <ThemeScope />
      <Card className="w-full max-w-md p-8 text-center">
        <Logo className="justify-center text-lg" />
        <h1 className="mt-6 text-xl font-semibold">You&apos;ve been invited to a workspace</h1>
        <p className="mt-2 text-sm text-ink-2">Accept to collaborate on its websites. You&apos;re signed in as <strong>{ctx.email}</strong>; the invitation must have been sent to this address.</p>
        <AcceptButton token={token} />
      </Card>
    </div>
  );
}
