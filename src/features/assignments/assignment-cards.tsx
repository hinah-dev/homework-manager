import Link from "next/link";
import { formatDay } from "@/lib/format";
import { AssignmentActions } from "./assignment-actions";
import { AssignmentStatus, statusCard } from "./assignment-status";
import { LessonNotes } from "./lesson-notes";
import { PdfDownloads } from "./pdf-downloads";
import type { AssignmentRow } from "./queries";
import { StudentMessagePanel } from "./student-message-panel";
import { countUnderstanding } from "./understanding";

/** 宿題を、新しい順に並べる。studentId を渡すと、その生徒の分だけを見せる */
export function AssignmentCards({
  assignments,
  studentId,
}: {
  assignments: AssignmentRow[];
  studentId?: string;
}) {
  if (assignments.length === 0) return <p className="card">宿題はありません。</p>;
  return (
    <ul className="space-y-3">
      {assignments.map((a) => {
        const students = a.students.filter((s) => !studentId || s.id === studentId);
        const results = a.results.filter((r) => !studentId || r.studentId === studentId);
        return (
          <li
            key={a.id}
            className={`space-y-3 rounded-lg border border-l-6 p-4 shadow-sm sm:p-5 ${statusCard(a.closed)}`}
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <AssignmentStatus closed={a.closed} />
              <Link className="link text-lg font-bold" href={`/assignments/${a.id}`}>
                {a.title}
              </Link>
              {!studentId &&
                students.map((s) => (
                  <span key={s.id} className="font-bold">
                    {s.name}
                  </span>
                ))}
              <span className="hint">
                出題日 {formatDay(a.issuedOn)}
                {a.dueOn && `　期限 ${formatDay(a.dueOn)}`}
              </span>
            </div>
            <p>{a.problems.map((p, i) => `第${i + 1}問 ${p.title}`).join("　")}</p>
            <p className="flex flex-wrap gap-2">
              {countUnderstanding(results, a.problems.length * students.length).map((row) => (
                <span key={row.label} className={`badge ${row.badge}`}>
                  {row.label} {row.count}問
                </span>
              ))}
            </p>
            {students.map((s) => (
              <div key={s.id} className="rounded border border-line bg-white p-3">
                {students.length > 1 && <p className="mb-2 font-bold">{s.name}</p>}
                <LessonNotes assignmentId={a.id} student={s} />
              </div>
            ))}
            {!a.trashed &&
              students.map((s) => (
                <StudentMessagePanel key={s.id} assignment={a} studentName={s.name} />
              ))}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              {students.length === 1 ? (
                <PdfDownloads
                  compact
                  assignmentId={a.id}
                  studentName={students[0].name}
                  issuedOn={a.issuedOn}
                />
              ) : (
                <Link className="link text-sm" href={`/assignments/${a.id}`}>
                  PDFを生徒ごとに保存
                </Link>
              )}
              <AssignmentActions small assignment={a} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
