import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { AssignmentActions } from "@/features/assignments/assignment-actions";
import { AssignmentStatus } from "@/features/assignments/assignment-status";
import { LessonNotes } from "@/features/assignments/lesson-notes";
import { PdfDownloads } from "@/features/assignments/pdf-downloads";
import { getAssignment } from "@/features/assignments/queries";
import { ResultList } from "@/features/assignments/result-list";
import { StudentMessagePanel } from "@/features/assignments/student-message-panel";
import { formatDay } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "宿題" };

export default async function AssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const assignment = await getAssignment(await createClient(), id);
  if (!assignment) notFound();
  return (
    <div className="max-w-3xl space-y-5">
      <div className="space-y-2">
        <BackLink href="/assignments">宿題管理</BackLink>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="title">{assignment.title}</h1>
          <AssignmentStatus closed={assignment.closed} />
        </div>
        <p>
          出題日 {formatDay(assignment.issuedOn)}
          {assignment.dueOn && `　提出期限 ${formatDay(assignment.dueOn)}`}
        </p>
        {assignment.trashed && <p className="notice">この宿題はゴミ箱に入っています。</p>}
        {!assignment.trashed && assignment.studentTrashed && (
          <p className="notice">この宿題の生徒はゴミ箱に入っています。</p>
        )}
        <AssignmentActions assignment={assignment} />
      </div>
      <section className="card space-y-4">
        <h2 className="card-title">PDFのダウンロード</h2>
        {assignment.students.map((s) => (
          <div key={s.id} className="space-y-1">
            {assignment.students.length > 1 && <p>{s.name}</p>}
            <PdfDownloads assignmentId={id} studentName={s.name} issuedOn={assignment.issuedOn} />
            {!assignment.trashed && (
              <div className="pt-2">
                <StudentMessagePanel assignment={assignment} studentName={s.name} />
              </div>
            )}
          </div>
        ))}
        <p className="hint">
          後から問題を直しても、このPDFは作ったときの内容のままです。「編集」から保存し直すと、今の内容で作り直します。
        </p>
      </section>
      {assignment.students.map((s) => (
        <section key={s.id} className="card space-y-3">
          <h2 className="card-title">
            <Link className="link" href={`/students/${s.id}`}>
              {s.name}
            </Link>
            さんの理解度と学習状況
          </h2>
          <p className="hint">押すとすぐに保存します。もう一度押すと、未入力に戻ります。</p>
          <ResultList assignment={assignment} student={s} />
          <LessonNotes assignmentId={id} student={s} />
        </section>
      ))}
      <Link className="btn" href={`/assignments/new?from=${id}`}>
        複製して新しい宿題を作る
      </Link>
    </div>
  );
}
