import { NotesIc } from "@/components/app/NavIcons";
import type { Metadata } from "next";
import { Caveat } from "next/font/google";

import { Alert, PageHeader } from "@/components/ui";
import { NotesBoard } from "@/components/notes/NotesBoard";
import { getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { NOTE_COLS, NOTE_MAX, type PersonalNote } from "@/lib/notes";

export const metadata: Metadata = { title: "My notes" };

// A friendly handwriting face for what's written on the notes.
const hand = Caveat({ subsets: ["latin"], weight: ["500", "600"], display: "swap", preload: false });

export default async function NotesPage() {
  const ctx = await getContext();
  const supabase = await createClient();
  const { data, error } = await supabase.from("personal_notes").select(NOTE_COLS)
    .eq("workspace_id", ctx.workspace.id).eq("user_id", ctx.userId)
    .order("sort").order("created_at", { ascending: false }).limit(NOTE_MAX);
  return (
    <div className="animate-fade-up">
      <PageHeader icon={<NotesIc />} title="My notes" description="Sticky notes just for you. Jot it down, stick it on, find it later." />
      {error ? <Alert tone="warn">Your notes couldn&apos;t be loaded just now. Refresh the page to try again.</Alert>
        : <NotesBoard initial={(data ?? []) as PersonalNote[]} hand={hand.className} />}
    </div>
  );
}
