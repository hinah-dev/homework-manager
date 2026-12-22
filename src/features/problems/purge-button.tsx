"use client";

import { useState, useTransition } from "react";
import { Icon } from "@/components/icon";
import { Spinner } from "@/components/loading";
import { purgeProblems } from "./actions";

/** ゴミ箱の問題を完全に消す。元に戻せないので、押した後に確かめる */
export function PurgeButton({ ids, title }: { ids: string[]; title?: string }) {
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const target = title ? `「${title}」` : `ゴミ箱の${ids.length}問`;
  return (
    <>
      {failed && (
        <span role="alert" className="text-sm text-red-700">
          消せませんでした。
        </span>
      )}
      <button
        type="button"
        className="btn btn-small btn-danger"
        aria-label={title && `${target}を完全に削除`}
        disabled={pending || ids.length === 0}
        onClick={() => {
          const message = `${target}の問題文と解答を完全に削除します。元には戻せません。\nこれまでに出した宿題の記録とPDFは残ります。\n\n削除しますか？`;
          if (!confirm(message)) return;
          start(async () => setFailed(!(await purgeProblems(ids).catch(() => false))));
        }}
      >
        {pending ? <Spinner /> : <Icon name="trash" />}
        {title ? "完全に削除" : "ゴミ箱を空にする"}
      </button>
    </>
  );
}
