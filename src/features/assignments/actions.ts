"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { sourceLabel } from "@/features/problems/source";
import { getProfile } from "@/features/settings/queries";
import { ContentError, PDF_KINDS } from "@/lib/pdf/document";
import { generatePdfs } from "@/lib/pdf/generate";
import { createClient } from "@/lib/supabase/server";
import type { LessonNote } from "./lesson-note";
import { getAssignment } from "./queries";
import { removePdfs } from "./remove-pdfs";
import type { MessageParts } from "./student-message";
import type { Understanding } from "./understanding";

export type AssignmentInput = {
  /** 出題日。例: 2026-12-22 */
  issuedOn: string;
  dueOn: string | null;
  studentId: string;
  problemIds: string[];
  onePerPage: boolean;
  /** 解答のPDFに問題文も入れるか */
  withQuestions: boolean;
};

const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(Date.parse(value));

/** 例: 宿題（12月22日出題） */
function assignmentTitle(issuedOn: string) {
  const [, month, day] = issuedOn.split("-").map(Number);
  return `宿題（${month}月${day}日出題）`;
}

/**
 * 1人の生徒に出すPDFを作って保存し、宿題として記録する。
 * editing に宿題の番号を渡すと、その宿題の内容とPDFを置き換える
 */
export async function saveAssignment(
  input: AssignmentInput,
  editing?: string,
): Promise<{ id: string } | { error: string }> {
  if (!isDay(input.issuedOn) || !input.studentId || input.problemIds.length === 0) {
    return { error: "出題日を入力し、生徒と問題を1つ以上選んでください。" };
  }
  const title = assignmentTitle(input.issuedOn);
  const supabase = await createClient();
  const [{ data: problems, error }, { data: student, error: studentError }, { cover }, before] =
    await Promise.all([
      supabase
        .from("problems")
        .select(
          "id, title, body_md, source_school, source_year, adapted, solutions (body_md), teachers (full_name)",
        )
        .in("id", input.problemIds)
        .is("archived_at", null),
      supabase.from("students").select("display_name").eq("id", input.studentId).maybeSingle(),
      getProfile(supabase),
      editing ? getAssignment(supabase, editing) : null,
    ]);
  if (error || studentError) {
    console.error("saveAssignment: load", error ?? studentError);
    return { error: "問題か生徒を読み込めませんでした。" };
  }
  if (!student) return { error: "選んだ生徒が見つかりません。画面を読み込み直してください。" };
  if (editing && !before) return { error: "この宿題は見つかりません。すでに削除されています。" };
  const byId = new Map(problems.map((p) => [p.id, p]));
  const ordered = input.problemIds.flatMap((id) => byId.get(id) ?? []);
  if (ordered.length !== input.problemIds.length) {
    return { error: "選んだ問題が見つかりません。画面を読み込み直してください。" };
  }

  const id = editing ?? crypto.randomUUID();
  // 直すときに前のPDFを上書きしないよう、作るたびに別の場所へ置く
  const folder = `${id}/${crypto.randomUUID()}`;
  const uploaded: string[] = [];
  try {
    const pdfs = await generatePdfs(
      {
        title,
        studentName: student.display_name,
        dueOn: input.dueOn,
        cover,
        onePerPage: input.onePerPage,
        withQuestions: input.withQuestions,
        siteUrl: (await headers()).get("origin") ?? "",
        problems: ordered.map((p) => ({
          title: p.title,
          source: sourceLabel({
            sourceSchool: p.source_school,
            sourceYear: p.source_year,
            adapted: p.adapted,
          }),
          author: p.teachers.full_name,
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
      const path = `${folder}/${kind}.pdf`;
      const { error } = await supabase.storage
        .from("pdfs")
        .upload(path, pdfs[kind], { contentType: "application/pdf" });
      if (error) throw error;
      uploaded.push(path);
      paths[kind] = path;
    }
    const values = {
      p_id: id,
      p_issued_on: input.issuedOn,
      p_title: title,
      p_due_on: input.dueOn ?? undefined,
      p_problem_ids: input.problemIds,
      p_pdfs: paths,
    };
    if (editing) {
      const { data: old, error } = await supabase.rpc("update_dated_assignment", values);
      if (error) throw error;
      await removePdfs(supabase, old);
    } else {
      const { error } = await supabase.rpc("create_dated_assignment", {
        ...values,
        p_student_ids: [input.studentId],
      });
      if (error) throw error;
    }
  } catch (error) {
    if (uploaded.length > 0) await supabase.storage.from("pdfs").remove(uploaded);
    if (error instanceof ContentError) return { error: error.message };
    console.error("saveAssignment", error);
    return {
      error: `PDFを作れませんでした。${editing ? "宿題は元のままです。" : "宿題は記録していません。"}もう一度試してください。`,
    };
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

/** 生徒の学習状況と、次回の方針を書き残す */
export async function saveLessonNote({
  assignmentId,
  studentId,
  progress,
  nextPlan,
}: { assignmentId: string; studentId: string } & LessonNote): Promise<{ error: string } | null> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_lesson_note", {
    p_assignment_id: assignmentId,
    p_student_id: studentId,
    p_progress: progress.trim(),
    p_next_plan: nextPlan.trim(),
  });
  if (error) {
    console.error("saveLessonNote", error);
    return { error: "保存できませんでした。書いた内容は画面に残っています。" };
  }
  revalidatePath("/", "layout");
  return null;
}

/** 生徒へ送る文に入れる、問題の中身と先生の文を読む */
export async function loadMessageParts(assignmentId: string): Promise<MessageParts | null> {
  const supabase = await createClient();
  const [{ data, error }, profile] = await Promise.all([
    supabase
      .from("assignment_problems")
      .select("position, problems (body_md, solutions (body_md))")
      .eq("assignment_id", assignmentId)
      .order("position"),
    getProfile(supabase),
  ]);
  if (error || data.length === 0) {
    console.error("loadMessageParts", error);
    return null;
  }
  return {
    problems: data.map(({ problems: p }) => ({
      body: p.body_md,
      solution: p.solutions?.body_md ?? "",
    })),
    note: profile.messageNote,
  };
}

/** 授業で解説し終えた宿題にする、または解説前に戻す */
export async function setClosed(id: string, closed: boolean): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_assignment_closed", { p_id: id, p_closed: closed });
  if (error) {
    console.error("setClosed", error);
    return false;
  }
  revalidatePath("/", "layout");
  return true;
}

/** 宿題をゴミ箱へ移す、または元に戻す */
export async function setTrashed(id: string, trashed: boolean): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_assignment_trashed", { p_id: id, p_trashed: trashed });
  if (error) {
    console.error("setTrashed", error);
    return false;
  }
  revalidatePath("/", "layout");
  return true;
}

/** ゴミ箱の宿題を、PDFと理解度の記録ごと完全に消す。ゴミ箱にないものは消さない */
export async function purgeAssignments(ids: string[]): Promise<boolean> {
  const supabase = await createClient();
  const { data: trashed, error: loadError } = await supabase
    .from("assignments")
    .select("id")
    .in("id", ids)
    .not("archived_at", "is", null);
  if (loadError) {
    console.error("purgeAssignments: load", loadError);
    return false;
  }
  const { data: paths, error } = await supabase.rpc("delete_assignments", {
    p_ids: trashed.map((a) => a.id),
  });
  if (error) {
    console.error("purgeAssignments", error);
    return false;
  }
  await removePdfs(supabase, paths);
  revalidatePath("/", "layout");
  return true;
}
