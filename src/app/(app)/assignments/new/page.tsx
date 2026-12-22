import type { Metadata } from "next";
import { Composer } from "@/features/assignments/composer";
import { getAssignment } from "@/features/assignments/queries";
import { listProblems } from "@/features/problems/queries";
import { createClient, fetchAll } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "課題を作る" };
// PDF の作成はこのページから呼ばれる
export const maxDuration = 120;

type Props = { searchParams: Promise<{ student?: string | string[]; from?: string | string[] }> };

export default async function NewAssignmentPage({ searchParams }: Props) {
  const { student, from } = await searchParams;
  const supabase = await createClient();
  const [students, allProblems, issued, source] = await Promise.all([
    fetchAll((a, b) =>
      supabase
        .from("students")
        .select("id, display_name")
        .eq("is_active", true)
        .order("display_name")
        .order("id")
        .range(a, b),
    ),
    listProblems(supabase),
    fetchAll((a, b) =>
      supabase
        .from("issued_problems")
        .select("student_id, problem_id, last_issued_at")
        .order("student_id")
        .order("problem_id")
        .range(a, b),
    ),
    typeof from === "string" && isUuid(from) ? getAssignment(supabase, from) : null,
  ]);
  const problems = allProblems.filter((p) => !p.archived);
  const active = new Set(students.map((s) => s.id));
  const usable = new Set(problems.map((p) => p.id));
  const studentIds = source
    ? source.students.map((s) => s.id)
    : typeof student === "string"
      ? [student]
      : [];

  return (
    <div className="space-y-5">
      <h1 className="title">課題を作る</h1>
      <Composer
        key={`${student}-${from}`}
        draftKey={source ? `from:${source.id}` : (studentIds[0] ?? "new")}
        students={students.map((s) => ({ id: s.id, name: s.display_name }))}
        problems={problems}
        issued={issued.map((i) => ({
          studentId: i.student_id,
          problemId: i.problem_id,
          lastIssuedAt: i.last_issued_at ?? "",
        }))}
        initial={{
          title: null,
          studentIds: studentIds.filter((id) => active.has(id)),
          problemIds: source ? source.problems.map((p) => p.id).filter((id) => usable.has(id)) : [],
        }}
      />
    </div>
  );
}
