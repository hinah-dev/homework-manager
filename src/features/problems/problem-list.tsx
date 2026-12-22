"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDate } from "@/lib/format";
import { filterProblems } from "./filter";
import { FilterFields } from "./filter-fields";
import type { ProblemRow } from "./queries";

export function ProblemList({ problems }: { problems: ProblemRow[] }) {
  const [filter, setFilter] = useState({ subject: "", unit: "", q: "" });
  const [showArchived, setShowArchived] = useState(false);
  const visible = problems.filter((p) => p.archived === showArchived);
  const rows = filterProblems(visible, filter);
  return (
    <div className="space-y-4">
      <FilterFields problems={visible} value={filter} onChange={setFilter} />
      <div className="flex items-center justify-between">
        <span>{rows.length}問</span>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
          />
          アーカイブした問題を見る
        </label>
      </div>
      {rows.length === 0 ? (
        <p className="border-t border-black py-6">該当する問題はありません。</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="list">
            <thead>
              <tr>
                <th>題名</th>
                <th>科目</th>
                <th>単元</th>
                <th>難易度</th>
                <th>更新日</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link className="link" href={`/problems/${p.id}`}>
                      {p.title}
                    </Link>
                  </td>
                  <td>{p.subject}</td>
                  <td>{p.unit}</td>
                  <td>{p.difficulty ?? ""}</td>
                  <td className="whitespace-nowrap">{formatDate(p.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
