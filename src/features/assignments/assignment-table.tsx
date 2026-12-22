import Link from "next/link";
import { formatDate, formatDay } from "@/lib/format";
import { AssignmentActions } from "./assignment-actions";
import { PdfDownloads } from "./pdf-downloads";
import type { AssignmentRow } from "./queries";
import { UNDERSTANDING, UNDERSTANDING_KEYS } from "./understanding";

/** どの段階が何問あるか。0問の段階は出さない */
function ResultSummary({
  assignment: a,
  studentId,
}: {
  assignment: AssignmentRow;
  studentId?: string;
}) {
  const results = a.results.filter((r) => !studentId || r.studentId === studentId);
  const total = a.problems.length * (studentId ? 1 : a.students.length);
  const rows = [
    ...UNDERSTANDING_KEYS.map((key) => ({
      label: UNDERSTANDING[key].label,
      count: results.filter((r) => r.understanding === key).length,
    })),
    { label: "未入力", count: total - results.length },
  ].filter((row) => row.count > 0);
  return rows.map((row) => (
    <span key={row.label} className="block">
      {row.label} {row.count}問
    </span>
  ));
}

export function AssignmentTable({
  assignments,
  student,
}: {
  assignments: AssignmentRow[];
  /** 1人の生徒の履歴として見せるときの、その生徒 */
  student?: { id: string; name: string };
}) {
  if (assignments.length === 0) return <p>宿題はありません。</p>;
  return (
    <div className="overflow-x-auto">
      <table className="list">
        <thead>
          <tr>
            <th>作成日</th>
            <th>宿題</th>
            <th>{student ? "問題" : "生徒"}</th>
            <th>理解度</th>
            <th>期限</th>
            <th>PDF</th>
            {!student && <th>操作</th>}
          </tr>
        </thead>
        <tbody>
          {assignments.map((a) => (
            <tr key={a.id}>
              <td className="whitespace-nowrap">{formatDate(a.createdAt)}</td>
              <td>
                <Link className="link" href={`/assignments/${a.id}`}>
                  {a.title}
                </Link>
                {student && a.closed && <span className="badge ml-2">取り扱い終了</span>}
              </td>
              <td>
                {student
                  ? a.problems.map((p) => p.title).join("、")
                  : a.students.map((s) => s.name).join("、")}
              </td>
              <td className="whitespace-nowrap">
                <ResultSummary assignment={a} studentId={student?.id} />
              </td>
              <td className="whitespace-nowrap">{a.dueOn && formatDay(a.dueOn)}</td>
              <td className="whitespace-nowrap">
                {student || a.students.length === 1 ? (
                  <PdfDownloads
                    compact
                    assignmentId={a.id}
                    studentName={(student ?? a.students[0]).name}
                    issuedAt={a.createdAt}
                  />
                ) : (
                  <Link className="link text-sm" href={`/assignments/${a.id}`}>
                    生徒ごとに保存
                  </Link>
                )}
              </td>
              {!student && (
                <td className="min-w-52">
                  <AssignmentActions small assignment={a} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
