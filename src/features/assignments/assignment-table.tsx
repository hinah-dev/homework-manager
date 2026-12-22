import Link from "next/link";
import { formatDate, formatDay } from "@/lib/format";
import type { AssignmentRow } from "./queries";

export function AssignmentTable({
  assignments,
  showProblems = false,
}: {
  assignments: AssignmentRow[];
  showProblems?: boolean;
}) {
  if (assignments.length === 0) return <p>まだ課題を出していません。</p>;
  return (
    <div className="overflow-x-auto">
      <table className="list">
        <thead>
          <tr>
            <th>作成日</th>
            <th>課題</th>
            <th>{showProblems ? "問題" : "生徒"}</th>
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
                {showProblems
                  ? a.problems.map((p) => p.title).join("、")
                  : a.students.map((s) => s.name).join("、")}
              </td>
              <td className="whitespace-nowrap">{a.dueOn && formatDay(a.dueOn)}</td>
              <td className="space-x-3 whitespace-nowrap">
                <a className="link" href={`/api/pdfs/${a.id}/problems`}>
                  問題
                </a>
                <a className="link" href={`/api/pdfs/${a.id}/solutions`}>
                  解答
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
