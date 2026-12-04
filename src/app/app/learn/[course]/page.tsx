import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/data";
import { findCourse, lessonKey } from "@/lib/learn/courses";
import { LessonPlayer } from "./LessonPlayer";

type Props = { params: Promise<{ course: string }>; searchParams: Promise<{ lesson?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = findCourse((await params).course);
  return { title: c ? c.title : "Learn" };
}

export default async function CoursePage({ params, searchParams }: Props) {
  const [{ course: id }, { lesson }] = await Promise.all([params, searchParams]);
  const course = findCourse(id);
  if (!course) notFound();
  const ctx = await getContext();
  const supabase = await createClient();
  const { data, error } = await supabase.from("learn_progress").select("lesson").eq("user_id", ctx.userId).like("lesson", `${course.id}/%`);
  if (error) throw new Error("Couldn't load your lessons.");
  const done = (data ?? []).map((r) => r.lesson as string);
  // Open the lesson asked for, else the first one not finished yet.
  const start = course.lessons.find((l) => l.id === lesson) ?? course.lessons.find((l) => !done.includes(lessonKey(course.id, l.id))) ?? course.lessons[0];
  return <LessonPlayer courseId={course.id} startLesson={start.id} done={done} />;
}
