import "server-only";
import type { Understanding } from "./understanding";
import { fetchAll, type Supabase } from "@/lib/supabase/server";

export type AssignmentRow = {
  id: string;
  title: string;
  dueOn: string | null;
  createdAt: string;
  /** 授業での取り扱いが終わったか */
  closed: boolean;
  students: { id: string; name: string }[];
  problems: { id: string; title: string }[];
  /** 入力した分だけ */
  results: { studentId: string; problemId: string; understanding: Understanding }[];
};

const COLUMNS = `id, title, due_on, created_at, closed_at,
  assignment_students (students (id, display_name), assignment_results (problem_id, understanding)),
  assignment_problems (position, problems (id, title))` as const;

/** 新しい順の全宿題 */
export async function listAssignments(supabase: Supabase): Promise<AssignmentRow[]> {
  const rows = await fetchAll((from, to) =>
    supabase
      .from("assignments")
      .select(COLUMNS)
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
  created_at: string;
  closed_at: string | null;
  assignment_students: {
    students: { id: string; display_name: string };
    assignment_results: { problem_id: string; understanding: string }[];
  }[];
  assignment_problems: { position: number; problems: { id: string; title: string } }[];
}): AssignmentRow {
  return {
    id: row.id,
    title: row.title,
    dueOn: row.due_on,
    createdAt: row.created_at,
    closed: row.closed_at !== null,
    students: row.assignment_students.map(({ students: s }) => ({
      id: s.id,
      name: s.display_name,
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
