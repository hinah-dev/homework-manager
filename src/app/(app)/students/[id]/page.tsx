import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { AssignmentTable } from "@/features/assignments/assignment-table";
import { listAssignments } from "@/features/assignments/queries";
import { unique } from "@/features/problems/filter";
import { listCandidates, listUnits } from "@/features/problems/queries";
import { CourseBadge, StudentTags } from "@/features/students/course";
import { StudentForm } from "@/features/students/student-form";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "生徒の詳細" };

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [student, assignments, candidates, units] = await Promise.all([
    supabase.from("students").select("*").eq("id", id).maybeSingle(),
    listAssignments(supabase),
    listCandidates(supabase),
    listUnits(supabase),
  ]);
  if (student.error) throw student.error;
  if (!student.data) notFound();
  return (
    <div className="space-y-5">
      <BackLink href="/students">生徒登録</BackLink>
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="title">{student.data.display_name}</h1>
          <CourseBadge course={student.data.course} />
        </div>
        {student.data.is_active && (
          <Link className="btn btn-main" href={`/assignments/new?student=${id}`}>
            宿題を作る
          </Link>
        )}
      </div>
      <section className="card space-y-4">
        <h2 className="card-title">基本情報</h2>
        <dl className="grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="label">担当科目</dt>
            <dd>{student.data.teaching_subjects.join("、") || "未登録"}</dd>
          </div>
          <div>
            <dt className="label">週のコマ数</dt>
            <dd>{student.data.weekly_lessons ?? "未登録"}</dd>
          </div>
          <div>
            <dt className="label">志望校と目標</dt>
            <dd>
              {student.data.tags.length > 0 ? <StudentTags tags={student.data.tags} /> : "未登録"}
            </dd>
          </div>
        </dl>
      </section>
      <section className="card space-y-4">
        <h2 className="card-title">出した宿題</h2>
        <AssignmentTable
          assignments={assignments.filter((a) => a.students.some((s) => s.id === id))}
          studentName={student.data.display_name}
        />
      </section>
      <details className="card">
        <summary className="card-title cursor-pointer">登録内容を変更する</summary>
        <div className="mt-4">
          <StudentForm
            key={JSON.stringify(student.data)}
            student={student.data}
            candidates={{
              subjects: unique([...candidates.teachingSubjects, ...units.map((u) => u.subject)]),
              tags: candidates.studentTags,
            }}
          />
        </div>
      </details>
    </div>
  );
}
