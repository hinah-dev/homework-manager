import Link from "next/link";
import { formatDate, formatDay } from "@/lib/format";
import { PdfDownloads } from "./pdf-downloads";
import type { AssignmentRow } from "./queries";

export function AssignmentTable({
  assignments,
  studentName,
}: {
  assignments: AssignmentRow[];
  /** 1人の生徒の履歴として見せるときの、その生徒の名前 */
  studentName?: string;
}) {
  if (assignments.length === 0) return <p>まだ宿題を出していません。</p>;
  return (
    <div className="overflow-x-auto">
      <table className="list">
        <thead>
          <tr>
            <th>作成日</th>
            <th>宿題</th>
            <th>{studentName ? "問題" : "生徒"}</th>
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
                {studentName
                  ? a.problems.map((p) => p.title).join("、")
                  : a.students.map((s) => s.name).join("、")}
              </td>
              <td className="whitespace-nowrap">{a.dueOn && formatDay(a.dueOn)}</td>
              <td className="whitespace-nowrap">
                {studentName || a.students.length === 1 ? (
                  <PdfDownloads
                    compact
                    assignmentId={a.id}
                    studentName={studentName ?? a.students[0].name}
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
