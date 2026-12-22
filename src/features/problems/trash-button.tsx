"use client";

import { useState, useTransition } from "react";
import { Icon } from "@/components/icon";
import { Spinner } from "@/components/loading";
import { setTrashed } from "./actions";

/** 問題をゴミ箱へ移す、またはゴミ箱から戻す */
export function TrashButton({
  id,
  title,
  trashed,
  small = false,
  disabled = false,
  onDone,
}: {
  id: string;
  title: string;
  trashed: boolean;
  small?: boolean;
  disabled?: boolean;
  onDone?: () => void;
}) {
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const label = trashed ? "元に戻す" : "削除";
  return (
    <>
      {failed && (
        <span role="alert" className="text-sm text-red-700">
          {trashed ? "戻せませんでした。" : "削除できませんでした。"}
        </span>
      )}
      <button
        type="button"
        className={`btn ${small ? "btn-small" : ""} ${trashed ? "" : "btn-danger"}`}
        aria-label={small ? `「${title}」を${label}` : undefined}
        title={trashed ? undefined : "ゴミ箱に移します。後から元に戻せます。"}
        disabled={pending || disabled}
        onClick={() =>
          start(async () => {
            setFailed(false);
            const ok = await setTrashed(id, !trashed).catch(() => false);
            if (ok) onDone?.();
            else setFailed(true);
          })
        }
      >
        {pending ? <Spinner /> : <Icon name={trashed ? "undo" : "trash"} />}
        {label}
      </button>
    </>
  );
}
