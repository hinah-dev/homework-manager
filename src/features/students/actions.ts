"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { removePdfs } from "@/features/assignments/remove-pdfs";
import { isCourse } from "./course";

export async function saveStudent(
  id: string | null,
  _: string | null,
  form: FormData,
): Promise<string | null> {
  const name = String(form.get("display_name") ?? "").trim();
  if (!name) return "名前を入力してください。";
  const course = String(form.get("course") ?? "");
  const list = (field: string) => form.getAll(field).map(String).filter(Boolean);
  const lessons = String(form.get("weekly_lessons") ?? "").trim();
  if (lessons !== "" && !(Number(lessons) >= 0 && Number(lessons) < 100)) {
    return "週のコマ数は、0以上の数字で入力してください。";
  }
  const values = {
    display_name: name,
    course: isCourse(course) ? course : null,
    teaching_subjects: list("teaching_subjects"),
    weekly_lessons: lessons === "" ? null : Number(lessons),
    tags: list("tags"),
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

/** 生徒と、その生徒に出した宿題、PDF、理解度の記録を消し、一覧へ戻る */
export async function deleteStudent(id: string): Promise<boolean> {
  const supabase = await createClient();
  const { data: paths, error } = await supabase.rpc("delete_student", { p_id: id });
  if (error) {
    console.error("deleteStudent", error);
    return false;
  }
  await removePdfs(supabase, paths);
  revalidatePath("/", "layout");
  redirect("/students");
}
