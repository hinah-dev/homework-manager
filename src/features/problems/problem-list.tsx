"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { draftKeys, readDraft, removeDraft, useHydrated } from "@/lib/draft";
import { formatDateTime } from "@/lib/format";
import type { ProblemInput } from "./actions";
import { EMPTY_FILTER, filterProblems } from "./filter";
import { FilterFields } from "./filter-fields";
import { newDraftKey, newDraftName, newProblemUrl } from "./new-draft";
import { ProblemBadges } from "./problem-badges";
import type { ProblemRow } from "./queries";
import { TrashButton } from "./trash-button";

const DISCARD_WARNING = "まだ保存していない内容が消えます。元には戻せません。破棄しますか？";

export function ProblemList({ problems }: { problems: ProblemRow[] }) {
  const [filter, setFilter] = useState(EMPTY_FILTER);
  const [showTrash, setShowTrash] = useState(false);
  const [, refresh] = useState(0);
  const drafts = useHydrated() ? draftKeys() : [];
  const newDrafts = drafts.flatMap((key) => newDraftName(key) ?? []);
  const trashCount = problems.filter((p) => p.trashed).length;
  const visible = problems.filter((p) => p.trashed === showTrash);
  const rows = filterProblems(visible, filter);

  function discard(key: string) {
    if (!confirm(DISCARD_WARNING)) return;
    removeDraft(key);
    refresh((n) => n + 1);
  }

  return (
    <div className="space-y-4">
      <div className="card">
        <FilterFields problems={visible} value={filter} onChange={setFilter} />
      </div>
      <div className="flex items-center justify-between">
        <span className="font-bold">
          {showTrash ? "ゴミ箱　" : ""}
          {rows.length}問
        </span>
        <button
          type="button"
          className="btn btn-small"
          onClick={() => {
            setFilter(EMPTY_FILTER);
            setShowTrash(!showTrash);
          }}
        >
          <Icon name={showTrash ? "back" : "trash"} />
          {showTrash ? "問題の一覧へ戻る" : `ゴミ箱を見る（${trashCount}）`}
        </button>
      </div>
      {rows.length === 0 && (showTrash || newDrafts.length === 0) && (
        <p className="card">
          {showTrash
            ? "ゴミ箱は空か、該当する問題がありません。"
            : visible.length === 0
              ? "まだ問題がありません。「新しい問題」から登録してください。"
              : "該当する問題はありません。"}
        </p>
      )}
      <ul className="space-y-3">
        {!showTrash &&
          newDrafts.map((name) => {
            const draft = readDraft<ProblemInput>(newDraftKey(name));
            const place = [draft?.subject, draft?.unit].filter(Boolean).join(" / ");
            return (
              <li key={name} className="card card-draft row-card">
                <Link className="row-link" href={newProblemUrl(name)}>
                  <span className="block text-lg font-bold">
                    {draft?.title?.trim() || "（題名なし）"}
                  </span>
                  {place && <span className="badge">{place}</span>}
                </Link>
                <span className="badge badge-draft">まだ保存していません</span>
                <span className="row-actions">
                  <button
                    type="button"
                    className="btn btn-small btn-danger"
                    onClick={() => discard(newDraftKey(name))}
                  >
                    下書きを破棄
                  </button>
                  <span className="font-bold text-amber-900">続きを書く</span>
                </span>
              </li>
            );
          })}
        {rows.map((p) => {
          const editing = drafts.includes(`problem:${p.id}`);
          return (
            <li key={p.id} className={`card row-card ${editing ? "card-draft" : ""}`}>
              <Link className="row-link" href={`/problems/${p.id}`}>
                <span className="block text-lg font-bold">{p.title}</span>
                <ProblemBadges problem={p} />
              </Link>
              {editing && <span className="badge badge-draft">編集途中です（未保存）</span>}
              <span className="hint">更新 {formatDateTime(p.updatedAt)}</span>
              <span className="row-actions">
                {editing ? (
                  <button
                    type="button"
                    className="btn btn-small btn-danger"
                    onClick={() => discard(`problem:${p.id}`)}
                  >
                    変更を破棄
                  </button>
                ) : (
                  <TrashButton small id={p.id} title={p.title} trashed={p.trashed} />
                )}
                <span className={`font-bold ${editing ? "text-amber-900" : "text-accent"}`}>
                  {editing ? "続きを編集" : p.trashed ? "見る" : "編集"}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
