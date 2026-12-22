"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDate } from "@/lib/format";
import { draftKeys, useHydrated } from "@/lib/draft";
import { EMPTY_FILTER, filterProblems } from "./filter";
import { FilterFields } from "./filter-fields";
import { ProblemBadges } from "./problem-badges";
import type { ProblemRow } from "./queries";

export function ProblemList({ problems }: { problems: ProblemRow[] }) {
  const [filter, setFilter] = useState(EMPTY_FILTER);
  const [showArchived, setShowArchived] = useState(false);
  const drafts = useHydrated() ? draftKeys() : [];
  const visible = problems.filter((p) => p.archived === showArchived);
  const rows = filterProblems(visible, filter);
  return (
    <div className="space-y-4">
      {drafts.includes("problem:new") && (
        <p className="notice">
          保存していない新しい問題があります。
          <Link className="btn btn-small" href="/problems/new">
            続きを書く
          </Link>
        </p>
      )}
      <div className="card">
        <FilterFields problems={visible} value={filter} onChange={setFilter} />
      </div>
      <div className="flex items-center justify-between">
        <span className="font-bold">{rows.length}問</span>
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
        <p className="card">
          {visible.length === 0 && !showArchived
            ? "まだ問題がありません。「新しい問題」から登録してください。"
            : "該当する問題はありません。"}
        </p>
      ) : (
        <ul className="space-y-3">
          {rows.map((p) => (
            <li key={p.id}>
              <Link
                href={`/problems/${p.id}`}
                className="card flex flex-wrap items-center gap-x-4 gap-y-2 py-4 hover:border-accent sm:py-4"
              >
                <span className="min-w-0 flex-1 space-y-2">
                  <span className="block text-lg font-bold">{p.title}</span>
                  <ProblemBadges problem={p} />
                </span>
                {drafts.includes(`problem:${p.id}`) && (
                  <span className="badge badge-warn">保存していない変更あり</span>
                )}
                <span className="hint">更新 {formatDate(p.updatedAt)}</span>
                <span className="font-bold text-accent">編集</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
