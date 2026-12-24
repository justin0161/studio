"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { ALL_LESSON_KEYS } from "@/lib/learn/courses";
import type { ActionResult } from "./sites";

/** Marks a lesson as finished for the signed-in person. Only real lessons are accepted. */
export async function completeLesson(lesson: string): Promise<ActionResult> {
  const ctx = await getContext();
  if (typeof lesson !== "string" || !ALL_LESSON_KEYS.has(lesson)) return { ok: false, error: "Unknown lesson." };
  const supabase = await createClient();
  const { error } = await supabase.from("learn_progress").upsert({ user_id: ctx.userId, lesson }, { onConflict: "user_id,lesson", ignoreDuplicates: true });
  if (error) return { ok: false, error: "Couldn't save your progress. Please try again." };
  revalidatePath("/app/learn", "layout");
  return { ok: true };
}

/** Clears a course's progress so it can be taken again from the start. */
export async function resetCourse(course: string): Promise<ActionResult> {
  const ctx = await getContext();
  const keys = [...ALL_LESSON_KEYS].filter((k) => k.startsWith(`${course}/`));
  if (!keys.length) return { ok: false, error: "Unknown course." };
  const supabase = await createClient();
  const { error } = await supabase.from("learn_progress").delete().eq("user_id", ctx.userId).in("lesson", keys);
  if (error) return { ok: false, error: "Couldn't reset this course. Please try again." };
  revalidatePath("/app/learn", "layout");
  return { ok: true };
}
