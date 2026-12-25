import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { Composer } from "@/features/assignments/composer";
import { listAssignments } from "@/features/assignments/queries";
import { listProblems } from "@/features/problems/queries";
import { getProfile } from "@/features/settings/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "宿題を編集する" };
// PDF の作り直しはこのページから呼ばれる
export const maxDuration = 120;

export default async function EditAssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [assignments, allProblems, profile] = await Promise.all([
    listAssignments(supabase),
    listProblems(supabase),
    getProfile(supabase),
  ]);
  const assignment = assignments.find((a) => a.id === id && !a.trashed);
  if (assignment?.students.length !== 1) notFound();
  const [student] = assignment.students;
  const problems = allProblems.filter((p) => !p.trashed);
  const usable = new Set(problems.map((p) => p.id));
  const missing = assignment.problems.filter((p) => !usable.has(p.id));

  return (
    <div className="space-y-5">
      <BackLink href={`/assignments/${id}`}>{assignment.title}</BackLink>
      <h1 className="title">宿題を編集する</h1>
      {missing.length > 0 && (
        <p className="notice">
          削除した問題（{missing.map((p) => p.title).join("、")}
          ）は使えないため、保存するとこの宿題から外れます。残すときは、先にゴミ箱から戻してください。
        </p>
      )}
      <Composer
        editing={id}
        draftKey={`edit:${id}`}
        students={[{ ...student, course: null }]}
        problems={problems}
        named={profile.fullName !== ""}
        // この宿題のほかに出したものだけを「出題済み」とする。新しい順なので、初めの1つが最後に出した日
        issued={assignments
          .filter((a) => a.id !== id && !a.trashed && a.students.some((s) => s.id === student.id))
          .flatMap((a) =>
            a.problems.map((p) => ({
              studentId: student.id,
              problemId: p.id,
              lastIssuedAt: a.issuedOn,
            })),
          )
          .filter((i, n, all) => all.findIndex((x) => x.problemId === i.problemId) === n)}
        initial={{
          issuedOn: assignment.issuedOn,
          dueOn: assignment.dueOn ?? "",
          studentIds: [student.id],
          problemIds: assignment.problems.map((p) => p.id).filter((p) => usable.has(p)),
        }}
      />
    </div>
  );
}
