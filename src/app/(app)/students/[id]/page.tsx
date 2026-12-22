import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { AssignmentTable } from "@/features/assignments/assignment-table";
import { listAssignments } from "@/features/assignments/queries";
import { CourseBadge } from "@/features/students/course";
import { StudentForm } from "@/features/students/student-form";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "生徒の詳細" };

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [student, assignments] = await Promise.all([
    supabase.from("students").select("*").eq("id", id).maybeSingle(),
    listAssignments(supabase),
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
        <h2 className="card-title">出した宿題</h2>
        <AssignmentTable
          assignments={assignments.filter((a) => a.students.some((s) => s.id === id))}
          studentName={student.data.display_name}
        />
      </section>
      <details className="card">
        <summary className="card-title cursor-pointer">登録内容を変更する</summary>
        <div className="mt-4">
          <StudentForm key={JSON.stringify(student.data)} student={student.data} />
        </div>
      </details>
    </div>
  );
}
