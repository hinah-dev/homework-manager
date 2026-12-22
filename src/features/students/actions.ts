"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isCourse } from "./course";

export async function saveStudent(
  id: string | null,
  _: string | null,
  form: FormData,
): Promise<string | null> {
  const name = String(form.get("display_name") ?? "").trim();
  if (!name) return "名前を入力してください。";
  const course = String(form.get("course") ?? "");
  const values = {
    display_name: name,
    discord_name: String(form.get("discord_name") ?? "").trim() || null,
    course: isCourse(course) ? course : null,
    memo: String(form.get("memo") ?? ""),
    is_active: id === null || form.get("is_active") === "on",
  };
  const supabase = await createClient();
  const { data, error } = await (
    id
      ? supabase.from("students").update(values).eq("id", id)
      : supabase.from("students").insert(values)
  )
    .select("id")
    .single();
  if (error) {
    console.error("saveStudent", error);
    return "保存できませんでした。";
  }
  revalidatePath("/", "layout");
  redirect(`/students/${data.id}`);
}
