"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { draftKeys, readDraft, removeDraft, useHydrated } from "@/lib/draft";
import { formatDateTime } from "@/lib/format";
import { useSessionState } from "@/lib/session-state";
import type { ProblemInput } from "./actions";
import { buildVarietyPrompt } from "./ai-import";
import { EMPTY_FILTER, filterProblems } from "./filter";
import { splitGenres } from "./genres";
import { FilterFields } from "./filter-fields";
import { newDraftKey, newDraftName, newProblemUrl } from "./new-draft";
import { ProblemDetails, ProblemIntent, ProblemPlace } from "./problem-badges";
import { ProblemPreview } from "./problem-preview";
import { PurgeButton } from "./purge-button";
import type { ProblemRow } from "./queries";
import { sortProblems, type Sort } from "./sort";
import { ShareButton } from "./share-button";
import { SortFields } from "./sort-fields";
import { subjectColor } from "./subject-color";
import { TrashButton } from "./trash-button";

/** 問題を開いて戻っても、同じ見え方にする */
const INITIAL_VIEW = {
  filter: EMPTY_FILTER,
  sort: { key: "updatedAt", descending: true } as Sort,
  showTrash: false,
  /** 長い問題文を下まで出している問題 */
  opened: [] as string[],
};
const DISCARD_WARNING = "まだ保存していない内容が消えます。元には戻せません。破棄しますか？";

export function ProblemList({ problems }: { problems: ProblemRow[] }) {
  const [{ filter, sort, showTrash, opened }, setView] = useSessionState("problems", INITIAL_VIEW);
  const [copied, setCopied] = useState<{ error: boolean; text: string } | null>(null);
  const [, refresh] = useState(0);
  const drafts = useHydrated() ? draftKeys() : [];
  const newDrafts = drafts.flatMap((key) => newDraftName(key) ?? []);
  const trash = problems.filter((p) => p.trashed && p.mine);
  const visible = showTrash ? trash : problems.filter((p) => !p.trashed);
  const rows = sortProblems(filterProblems(visible, filter), sort);

  /** 絞り込んで見えている問題だけを、並んでいる順に入れる */
  function copyForAi() {
    const prompt = buildVarietyPrompt(rows, {
      genres: splitGenres(problems),
    });
    navigator.clipboard.writeText(prompt).then(
      () =>
        setCopied({
          error: false,
          text: `${rows.length}問の内容と難易度を入れたプロンプトをコピーしました。AIへ送ると、これらと違う型の問題を1問ずつ作ります。返ってきた文は「新しい問題」で取り込んでください。`,
        }),
      () =>
        setCopied({
          error: true,
          text: "コピーできませんでした。ブラウザの設定で、クリップボードの使用を許可してください。",
        }),
    );
  }

  function discard(key: string) {
    if (!confirm(DISCARD_WARNING)) return;
    removeDraft(key);
    refresh((n) => n + 1);
  }

  return (
    <div className="space-y-4">
      <div className="card">
        <FilterFields
          problems={visible}
          value={filter}
          onChange={(filter) => setView({ filter })}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-bold">
          {showTrash ? "ゴミ箱　" : ""}
          {rows.length}問
        </span>
        <span className="mr-auto">
          <SortFields value={sort} onChange={(sort) => setView({ sort })} />
        </span>
        {!showTrash && rows.length > 0 && (
          <button type="button" className="btn btn-small" onClick={copyForAi}>
            <Icon name="copy" />
            この{rows.length}問と違う型の問題をAIで作る
          </button>
        )}
        {showTrash && <PurgeButton ids={trash.map((p) => p.id)} />}
        <button
          type="button"
          className="btn btn-small"
          onClick={() => setView({ filter: EMPTY_FILTER, showTrash: !showTrash })}
        >
          <Icon name={showTrash ? "back" : "trash"} />
          {showTrash ? "問題の一覧へ戻る" : `ゴミ箱を見る（${trash.length}）`}
        </button>
      </div>
      {copied && (
        <p role="status" className={copied.error ? "text-red-700" : "text-accent"}>
          {copied.text}
        </p>
      )}
      {rows.length === 0 && (showTrash || newDrafts.length === 0) && (
        <p className="card">
          {showTrash
            ? "ゴミ箱は空か、該当する問題がありません。"
            : visible.length === 0
              ? "まだ問題がありません。「新しい問題」から登録してください。"
              : "該当する問題はありません。"}
        </p>
      )}
      <ul className="grid gap-4">
        {!showTrash &&
          newDrafts.map((name) => {
            const draft = readDraft<ProblemInput>(newDraftKey(name));
            const place = [draft?.subject, ...(draft?.genres ?? [])].filter(Boolean).join(" / ");
            return (
              <li key={name} className="card card-draft row-card">
                <Link className="row-link" href={newProblemUrl(name)}>
                  <span className="block text-sm font-bold">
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
        {rows.map((p) => (
          <ProblemCard
            key={p.id}
            problem={p}
            editing={drafts.includes(`problem:${p.id}`)}
            opened={opened.includes(p.id)}
            onToggle={() =>
              setView({
                opened: opened.includes(p.id)
                  ? opened.filter((id) => id !== p.id)
                  : [...opened, p.id],
              })
            }
            onDiscard={() => discard(`problem:${p.id}`)}
          />
        ))}
      </ul>
    </div>
  );
}

/** 1つの問題。題名は一覧では目立たせず、読み上げと確認の文にだけ使う */
function ProblemCard({
  problem: p,
  editing,
  opened,
  onToggle,
  onDiscard,
}: {
  problem: ProblemRow;
  editing: boolean;
  opened: boolean;
  onToggle: () => void;
  onDiscard: () => void;
}) {
  return (
    <li
      className={`card relative min-w-0 space-y-4 border-l-6 py-4 hover:border-accent ${editing ? "card-draft" : ""} ${subjectColor(p.subject).border}`}
    >
      <div className="grid gap-x-6 gap-y-3 md:grid-cols-[minmax(12rem,1fr)_4fr]">
        <div className="min-w-0 space-y-3">
          <ProblemPlace problem={p} />
          <ProblemDetails problem={p} />
          {editing && <span className="badge badge-draft">編集途中です（未保存）</span>}
        </div>
        <div className="min-w-0 border-line md:border-l md:pl-6">
          <ProblemPreview title={p.title} body={p.body} opened={opened} onToggle={onToggle} />
        </div>
      </div>
      <div className="grid items-center gap-x-8 gap-y-3 border-t border-line pt-3 md:grid-cols-[1fr_auto_auto]">
        <div className="min-w-0 max-md:empty:hidden">
          <ProblemIntent clamp problem={p} />
        </div>
        <p className="hint">
          作成 {formatDateTime(p.createdAt)}
          <br />
          更新 {formatDateTime(p.updatedAt)}
        </p>
        <div className="row-actions">
          <Link
            className={`btn btn-small font-bold after:absolute after:inset-0 ${editing ? "border-amber-700 text-amber-900" : "border-accent text-accent"}`}
            href={`/problems/${p.id}${editing ? "/edit" : ""}`}
          >
            <span className="sr-only">「{p.title}」の</span>
            {editing ? "続きを編集" : "開く"}
          </Link>
          {editing ? (
            <button type="button" className="btn btn-small btn-danger" onClick={onDiscard}>
              変更を破棄
            </button>
          ) : (
            p.mine && (
              <>
                {!p.trashed && <ShareButton small id={p.id} title={p.title} shared={p.shared} />}
                <TrashButton small id={p.id} title={p.title} trashed={p.trashed} />
                {p.trashed && <PurgeButton ids={[p.id]} title={p.title} />}
              </>
            )
          )}
        </div>
      </div>
    </li>
  );
}
