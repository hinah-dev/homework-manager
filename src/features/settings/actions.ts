"use server";

import { revalidatePath } from "next/cache";
import { DEFAULT_COVER } from "@/lib/pdf/cover";
import { createClient } from "@/lib/supabase/server";

type State = { error: boolean; text: string } | null;

export async function saveCover(_: State, form: FormData): Promise<State> {
  const text = (name: string) =>
    String(form.get(name) ?? "")
      .replace(/\r\n?/g, "\n")
      .trim();
  // 用意した文のままなら保存せず、後で文を直したときに反映されるようにする
  const changed = (name: keyof typeof DEFAULT_COVER) =>
    text(name) === DEFAULT_COVER[name] ? null : text(name);
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: true, text: "ログインし直してください。" };
  const { data, error } = await supabase
    .from("teachers")
    .update({
      full_name: text("fullName"),
      problem_notes: changed("problemNotes"),
      solution_notes: changed("solutionNotes"),
      contact_note: changed("contactNote"),
      question_note: changed("questionNote"),
    })
    .eq("user_id", auth.user.id)
    .select("user_id");
  if (error || data.length === 0) {
    console.error("saveCover", error);
    return { error: true, text: "保存できませんでした。" };
  }
  revalidatePath("/", "layout");
  return { error: false, text: "保存しました。次に作る宿題から使います。" };
}
