"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ProblemSource } from "./source";

export type ProblemInput = ProblemSource & {
  subject: string;
  genres: string[];
  title: string;
  body: string;
  solution: string;
  /** 出題意図。教師だけが見る */
  intent: string;
  difficulty: number | null;
  tags: string[];
};

type Result = { id: string } | { error: string };

export async function saveProblem(id: string | null, input: ProblemInput): Promise<Result> {
  if (!input.subject.trim() || input.genres.length === 0 || !input.title.trim()) {
    return { error: "題名、科目、ジャンルを入れてしてください。" };
  }
  const year = input.sourceYear;
  if (year !== null && !(Number.isInteger(year) && year >= 1900 && year <= 2200)) {
    return { error: "参考元の年度は、2026のような西暦で入力してください。" };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_problem_with_genres", {
    p_intent: input.intent,
    p_id: id ?? undefined,
    p_subject: input.subject,
    p_genres: input.genres,
    p_title: input.title,
    p_body: input.body,
    p_solution: input.solution,
    p_difficulty: input.difficulty ?? undefined,
    p_tags: input.tags,
    p_source_school: input.sourceSchool,
    p_source_year: input.sourceYear ?? undefined,
    p_adapted: input.adapted,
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
    .eq("id", id)
    .is("purged_at", null);
  if (error) {
    console.error("setTrashed", error);
    return false;
  }
  revalidatePath("/", "layout");
  return true;
}

/** ほかの先生と共有する、またはやめる。やめても、すでに宿題に使った先生は続けて使える */
export async function setShared(id: string, shared: boolean): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("problems")
    .update({ shared })
    .eq("id", id)
    .select("id");
  if (error || data.length === 0) {
    console.error("setShared", error);
    return false;
  }
  revalidatePath("/", "layout");
  return true;
}

/** ゴミ箱の問題を完全に消す。出題の記録がある問題は、記録に要る題名と番号だけを残す */
export async function purgeProblems(ids: string[]): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("purge_own_problems", { p_ids: ids });
  if (error) {
    console.error("purgeProblems", error);
    return false;
  }
  revalidatePath("/", "layout");
  return true;
}
