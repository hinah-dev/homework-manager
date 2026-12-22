import Link from "next/link";
import { formatDate, formatDay } from "@/lib/format";
import { PdfDownloads } from "./pdf-downloads";
import type { AssignmentRow } from "./queries";

/** 例: 「2/3問 解けた」「1/3問 解けた（未入力1）」 */
function resultSummary(a: AssignmentRow, studentId?: string) {
  const results = a.results.filter((r) => !studentId || r.studentId === studentId);
  if (results.length === 0) return "未入力";
  const total = a.problems.length * (studentId ? 1 : a.students.length);
  const rest = total - results.length;
  const solved = results.filter((r) => r.solved).length;
  return `${solved}/${total}問 解けた${rest > 0 ? `（未入力${rest}）` : ""}`;
}

export function AssignmentTable({
  assignments,
  student,
}: {
  assignments: AssignmentRow[];
  /** 1人の生徒の履歴として見せるときの、その生徒 */
  student?: { id: string; name: string };
}) {
  if (assignments.length === 0) return <p>まだ宿題を出していません。</p>;
  return (
    <div className="overflow-x-auto">
      <table className="list">
        <thead>
          <tr>
            <th>作成日</th>
            <th>宿題</th>
            <th>{student ? "問題" : "生徒"}</th>
            <th>結果</th>
            <th>期限</th>
            <th>PDF</th>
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
              </td>
              <td>
                {student
                  ? a.problems.map((p) => p.title).join("、")
                  : a.students.map((s) => s.name).join("、")}
              </td>
              <td className="whitespace-nowrap">{resultSummary(a, student?.id)}</td>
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
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
