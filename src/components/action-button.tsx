"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "./icon";
import { Spinner } from "./loading";

/** 押すとサーバーの処理を呼ぶボタン。元に戻せない処理は、confirmMessage で先に確かめる */
export function ActionButton({
  action,
  label,
  ariaLabel,
  icon,
  confirmMessage,
  small = false,
}: {
  /** 成功すれば true */
  action: () => Promise<boolean>;
  label: string;
  ariaLabel?: string;
  icon?: Parameters<typeof Icon>[0]["name"];
  confirmMessage?: string;
  small?: boolean;
}) {
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <>
      {failed && (
        <span role="alert" className="text-sm text-red-700">
          できませんでした。もう一度押してください。
        </span>
      )}
      <button
        type="button"
        className={`btn ${small ? "btn-small" : ""} ${confirmMessage ? "btn-danger" : ""}`}
        aria-label={ariaLabel}
        disabled={pending}
        onClick={() => {
          if (confirmMessage && !confirm(confirmMessage)) return;
          start(async () => {
            try {
              setFailed(!(await action()));
            } catch (error) {
              // 画面の移動は、例外の形で届く
              unstable_rethrow(error);
              setFailed(true);
            }
          });
        }}
      >
        {pending ? <Spinner /> : icon && <Icon name={icon} />}
        {label}
      </button>
    </>
  );
}
