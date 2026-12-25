import "server-only";
import type { LessonNote } from "./lesson-note";
import type { Understanding } from "./understanding";
import { fetchAll, type Supabase } from "@/lib/supabase/server";

export type AssignmentRow = {
  id: string;
  title: string;
  dueOn: string | null;
  /** 出題日。例: 2026-12-22 */
  issuedOn: string;
  /** 授業で解説し終えたか */
  closed: boolean;
  trashed: boolean;
  /** 出した生徒が全員ゴミ箱にいるか */
  studentTrashed: boolean;
  students: ({ id: string; name: string } & LessonNote)[];
  problems: { id: string; title: string }[];
  /** 入力した分だけ */
  results: { studentId: string; problemId: string; understanding: Understanding }[];
};

const COLUMNS = `id, title, due_on, issued_on, closed_at, archived_at,
  assignment_students (progress, next_plan, students (id, display_name, archived_at), assignment_results (problem_id, understanding)),
  assignment_problems (position, problems (id, title))` as const;

/** 新しい順の全宿題。ゴミ箱のものも含む */
export async function listAssignments(supabase: Supabase): Promise<AssignmentRow[]> {
  const rows = await fetchAll((from, to) =>
    supabase
      .from("assignments")
      .select(COLUMNS)
      .order("issued_on", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
  return rows.map(toRow);
}

export async function getAssignment(supabase: Supabase, id: string) {
  const { data, error } = await supabase
    .from("assignments")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data && toRow(data);
}

function toRow(row: {
  id: string;
  title: string;
  due_on: string | null;
  issued_on: string;
  closed_at: string | null;
  archived_at: string | null;
  assignment_students: {
    progress: string;
    next_plan: string;
    students: { id: string; display_name: string; archived_at: string | null };
    assignment_results: { problem_id: string; understanding: string }[];
  }[];
  assignment_problems: { position: number; problems: { id: string; title: string } }[];
}): AssignmentRow {
  return {
    id: row.id,
    title: row.title,
    dueOn: row.due_on,
    issuedOn: row.issued_on,
    closed: row.closed_at !== null,
    trashed: row.archived_at !== null,
    studentTrashed: row.assignment_students.every((s) => s.students.archived_at !== null),
    students: row.assignment_students.map(({ students: s, progress, next_plan }) => ({
      id: s.id,
      name: s.display_name,
      progress,
      nextPlan: next_plan,
    })),
    problems: row.assignment_problems
      .toSorted((a, b) => a.position - b.position)
      .map((p) => p.problems),
    results: row.assignment_students.flatMap((s) =>
      s.assignment_results.map((r) => ({
        studentId: s.students.id,
        problemId: r.problem_id,
        understanding: r.understanding as Understanding,
      })),
    ),
  };
}
