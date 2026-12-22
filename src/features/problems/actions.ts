"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ProblemInput = {
  subject: string;
  unit: string;
  title: string;
  body: string;
  solution: string;
  difficulty: number | null;
  tags: string[];
};

type Result = { id: string } | { error: string };

export async function saveProblem(id: string | null, input: ProblemInput): Promise<Result> {
  if (!input.subject.trim() || !input.unit.trim() || !input.title.trim()) {
    return { error: "題名、科目、単元を入力してください。" };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_problem", {
    p_id: id ?? undefined,
    p_subject: input.subject,
    p_unit: input.unit,
    p_title: input.title,
    p_body: input.body,
    p_solution: input.solution,
    p_difficulty: input.difficulty ?? undefined,
    p_tags: input.tags,
  });
  if (error) {
    console.error("save_problem", error);
    return { error: "保存できませんでした。入力した内容は画面に残っています。" };
  }
  revalidatePath("/", "layout");
  return { id: data };
}

/** 削除はゴミ箱へ移すだけにする。出題の記録から参照されていて、戻したいこともあるため */
export async function setTrashed(id: string, trashed: boolean): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("problems")
    .update({ archived_at: trashed ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) {
    console.error("setTrashed", error);
    return false;
  }
  revalidatePath("/", "layout");
  return true;
}
