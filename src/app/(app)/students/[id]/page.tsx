import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { AssignmentTable } from "@/features/assignments/assignment-table";
import { listAssignments } from "@/features/assignments/queries";
import { ResultList } from "@/features/assignments/result-list";
import { unique } from "@/features/problems/filter";
import { listCandidates, listGenres } from "@/features/problems/queries";
import { CourseBadge, StudentTags } from "@/features/students/course";
import { StudentActions } from "@/features/students/student-actions";
import { StudentForm } from "@/features/students/student-form";
import { formatDay } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "生徒の詳細" };

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [student, assignments, candidates, genres] = await Promise.all([
    supabase.from("students").select("*").eq("id", id).maybeSingle(),
    listAssignments(supabase),
    listCandidates(supabase),
    listGenres(supabase),
  ]);
  if (student.error) throw student.error;
  if (!student.data) notFound();
  const self = { id, name: student.data.display_name };
  const issued = assignments.filter((a) => !a.trashed && a.students.some((s) => s.id === id));
  return (
    <div className="space-y-5">
      <BackLink href="/students">生徒管理</BackLink>
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="title">{student.data.display_name}</h1>
          <CourseBadge course={student.data.course} />
          {!student.data.is_active && <span className="badge">担当終了</span>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <StudentActions
            student={{
              ...self,
              active: student.data.is_active,
              trashed: student.data.archived_at !== null,
            }}
          />
          {student.data.is_active && !student.data.archived_at && (
            <Link className="btn btn-main" href={`/assignments/new?student=${id}`}>
              宿題を作る
            </Link>
          )}
        </div>
      </div>
      {student.data.archived_at && (
        <p className="notice">
          この生徒はゴミ箱に入っています。出した宿題も、宿題管理には出ません。
        </p>
      )}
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
        <AssignmentTable assignments={issued} student={self} />
      </section>
      {issued.length > 0 && (
        <section className="card space-y-4">
          <h2 className="card-title">問題ごとの理解度</h2>
          <p className="hint">押すとすぐに保存します。もう一度押すと、未入力に戻ります。</p>
          {issued.map((a, i) => (
            <details key={a.id} open={i === 0} className="rounded border border-line px-4 py-3">
              <summary className="cursor-pointer font-bold">
                {a.title}
                <span className="ml-3 text-sm font-normal text-neutral-600">
                  {formatDay(a.issuedOn)}
                </span>
              </summary>
              <ResultList assignment={a} student={self} />
            </details>
          ))}
        </section>
      )}
      <details className="card">
        <summary className="card-title cursor-pointer">登録内容を変更する</summary>
        <div className="mt-4">
          <StudentForm
            key={JSON.stringify(student.data)}
            student={student.data}
            candidates={{
              subjects: unique([...candidates.teachingSubjects, ...genres.map((g) => g.subject)]),
              tags: candidates.studentTags,
            }}
          />
        </div>
      </details>
    </div>
  );
}
