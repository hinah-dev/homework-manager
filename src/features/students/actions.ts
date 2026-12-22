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

async function update(id: string, values: { is_active?: boolean; archived_at?: string | null }) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("students").update(values).eq("id", id).select("id");
  if (error || data.length === 0) {
    console.error("update student", error);
    return false;
  }
  revalidatePath("/", "layout");
  return true;
}

/** 担当を終える、または担当中に戻す。記録は残る */
export async function setActive(id: string, active: boolean): Promise<boolean> {
  return update(id, { is_active: active });
}

/** 生徒をゴミ箱へ移す、または元に戻す */
export async function setStudentTrashed(id: string, trashed: boolean): Promise<boolean> {
  return update(id, { archived_at: trashed ? new Date().toISOString() : null });
}

/** ゴミ箱の生徒を、出した宿題、PDF、理解度の記録ごと完全に消す。ゴミ箱にない生徒は消さない */
export async function purgeStudents(ids: string[]): Promise<boolean> {
  const supabase = await createClient();
  const { data: trashed, error: loadError } = await supabase
    .from("students")
    .select("id")
    .in("id", ids)
    .not("archived_at", "is", null);
  if (loadError) {
    console.error("purgeStudents: load", loadError);
    return false;
  }
  let ok = true;
  for (const { id } of trashed) {
    const { data: paths, error } = await supabase.rpc("delete_student", { p_id: id });
    if (error) {
      console.error("purgeStudents", error);
      ok = false;
    } else {
      await removePdfs(supabase, paths);
    }
  }
  revalidatePath("/", "layout");
  return ok;
}
