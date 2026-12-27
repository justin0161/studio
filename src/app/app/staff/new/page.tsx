import type { Metadata } from "next";
import { UserPlus } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { canEdit, getContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { getCustom, listCustom } from "@/lib/employees/custom-load";
import { MAX_CUSTOM } from "@/lib/employees/custom";
import { CustomBuilder } from "./CustomBuilder";

export const metadata: Metadata = { title: "Create an employee" };

/** Make your own employee: what they do (matched to what Maxxe can really do), how they look, and their name. */
export default async function NewEmployeePage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const ctx = await getContext();
  const supabase = await createClient();
  const [editing, all] = await Promise.all([edit ? getCustom(supabase, ctx.workspace.id, edit) : Promise.resolve(null), listCustom(supabase, ctx.workspace.id)]);
  return (
    <div className="mx-auto max-w-[1180px] animate-fade-up">
      <PageHeader icon={<UserPlus />} title={editing ? `Change ${editing.name}` : "Create an employee"}
        description={editing ? "Change what they do, how they look or what they're called." : "Tell us what they should do and how they look. They join your team straight away."} />
      <CustomBuilder key={editing?.id ?? "new"} editing={editing} canEdit={canEdit(ctx.role)} full={all.length >= MAX_CUSTOM} />
    </div>
  );
}
