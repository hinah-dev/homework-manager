import "server-only";
import { DEFAULT_COVER, type Cover } from "@/lib/pdf/cover";
import { currentUserId, type Supabase } from "@/lib/supabase/server";

/** ログインしている先生の、名前と表紙の設定 */
export async function getProfile(supabase: Supabase) {
  const { data, error } = await supabase
    .from("teachers")
    .select(
      "full_name, is_admin, problem_notes, solution_notes, contact_note, question_note, message_note",
    )
    .eq("user_id", await currentUserId(supabase))
    .single();
  if (error) throw error;
  const cover: Cover = {
    problemNotes: data.problem_notes ?? DEFAULT_COVER.problemNotes,
    solutionNotes: data.solution_notes ?? DEFAULT_COVER.solutionNotes,
    contactNote: data.contact_note ?? DEFAULT_COVER.contactNote,
    questionNote: data.question_note ?? DEFAULT_COVER.questionNote,
  };
  return {
    fullName: data.full_name,
    isAdmin: data.is_admin,
    cover,
    messageNote: data.message_note,
  };
}

export type Teacher = { id: string; name: string; isAdmin: boolean; disabled: boolean };

export async function listTeachers(supabase: Supabase): Promise<Teacher[]> {
  const { data, error } = await supabase
    .from("teachers")
    .select("user_id, full_name, is_admin, disabled_at")
    .order("is_admin", { ascending: false })
    .order("full_name");
  if (error) throw error;
  return data.map((t) => ({
    id: t.user_id,
    name: t.full_name,
    isAdmin: t.is_admin,
    disabled: t.disabled_at !== null,
  }));
}
