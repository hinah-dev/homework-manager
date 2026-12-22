import "server-only";
import { DEFAULT_COVER, type Cover } from "@/lib/pdf/cover";
import type { Supabase } from "@/lib/supabase/server";

/** ログインしている教師の、表紙の設定 */
export async function getCover(supabase: Supabase): Promise<Cover> {
  const { data, error } = await supabase
    .from("teachers")
    .select("full_name, problem_notes, solution_notes, contact_note, question_note")
    .single();
  if (error) throw error;
  return {
    fullName: data.full_name,
    problemNotes: data.problem_notes ?? DEFAULT_COVER.problemNotes,
    solutionNotes: data.solution_notes ?? DEFAULT_COVER.solutionNotes,
    contactNote: data.contact_note ?? DEFAULT_COVER.contactNote,
    questionNote: data.question_note ?? DEFAULT_COVER.questionNote,
  };
}
