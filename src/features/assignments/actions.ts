"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { sourceLabel } from "@/features/problems/source";
import { getCover } from "@/features/settings/queries";
import { ContentError, PDF_KINDS } from "@/lib/pdf/document";
import { generatePdfs } from "@/lib/pdf/generate";
import { createClient } from "@/lib/supabase/server";
import type { Understanding } from "./understanding";

export type AssignmentInput = {
  title: string;
  dueOn: string | null;
  studentId: string;
  problemIds: string[];
  onePerPage: boolean;
};

/** 1人の生徒に出すPDFを作って保存し、宿題として履歴に残す */
export async function createAssignment(
  input: AssignmentInput,
): Promise<{ id: string } | { error: string }> {
  if (!input.title.trim() || !input.studentId || input.problemIds.length === 0) {
    return { error: "宿題名を入力し、生徒と問題を1つ以上選んでください。" };
  }
  const supabase = await createClient();
  const [{ data: problems, error }, { data: student, error: studentError }, cover] =
    await Promise.all([
      supabase
        .from("problems")
        .select("id, title, body_md, source_school, source_year, adapted, solutions (body_md)")
        .in("id", input.problemIds)
        .is("archived_at", null),
      supabase.from("students").select("display_name").eq("id", input.studentId).maybeSingle(),
      getCover(supabase),
    ]);
  if (error || studentError) {
    console.error("createAssignment: load", error ?? studentError);
    return { error: "問題か生徒を読み込めませんでした。" };
  }
  if (!student) return { error: "選んだ生徒が見つかりません。画面を読み込み直してください。" };
  const byId = new Map(problems.map((p) => [p.id, p]));
  const ordered = input.problemIds.flatMap((id) => byId.get(id) ?? []);
  if (ordered.length !== input.problemIds.length) {
    return { error: "選んだ問題が見つかりません。画面を読み込み直してください。" };
  }

  const id = crypto.randomUUID();
  const uploaded: string[] = [];
  try {
    const pdfs = await generatePdfs(
      {
        title: input.title.trim(),
        studentName: student.display_name,
        dueOn: input.dueOn,
        cover,
        issuedOn: new Date().toISOString(),
        onePerPage: input.onePerPage,
        siteUrl: (await headers()).get("origin") ?? "",
        problems: ordered.map((p) => ({
          title: p.title,
          source: sourceLabel({
            sourceSchool: p.source_school,
            sourceYear: p.source_year,
            adapted: p.adapted,
          }),
          body: p.body_md,
          solution: p.solutions?.body_md ?? "",
        })),
      },
      PDF_KINDS,
      async (name) => {
        const { data } = await supabase.storage.from("images").download(name);
        return data && { body: await data.bytes(), contentType: data.type };
      },
    );
    const paths: Record<string, string> = {};
    for (const kind of PDF_KINDS) {
      const path = `${id}/${kind}.pdf`;
      const { error } = await supabase.storage
        .from("pdfs")
        .upload(path, pdfs[kind], { contentType: "application/pdf" });
      if (error) throw error;
      uploaded.push(path);
      paths[kind] = path;
    }
    const { error } = await supabase.rpc("create_assignment", {
      p_id: id,
      p_title: input.title,
      p_due_on: input.dueOn ?? undefined,
      p_problem_ids: input.problemIds,
      p_student_ids: [input.studentId],
      p_pdfs: paths,
    });
    if (error) throw error;
  } catch (error) {
    if (uploaded.length > 0) await supabase.storage.from("pdfs").remove(uploaded);
    if (error instanceof ContentError) return { error: error.message };
    console.error("createAssignment", error);
    return { error: "PDFを作れませんでした。宿題は記録していません。もう一度試してください。" };
  }
  revalidatePath("/", "layout");
  return { id };
}

/** 生徒がどのくらい分かったかを記録する。understanding が null なら未入力に戻す */
export async function saveResult({
  assignmentId,
  studentId,
  problemId,
  understanding,
}: {
  assignmentId: string;
  studentId: string;
  problemId: string;
  understanding: Understanding | null;
}): Promise<{ error: string } | null> {
  const results = (await createClient()).from("assignment_results");
  const key = { assignment_id: assignmentId, student_id: studentId, problem_id: problemId };
  const { error } =
    understanding === null
      ? await results.delete().match(key)
      : await results.upsert({ ...key, understanding, updated_at: new Date().toISOString() });
  if (error) {
    console.error("saveResult", error);
    return { error: "保存できませんでした。もう一度押してください。" };
  }
  revalidatePath("/", "layout");
  return null;
}
