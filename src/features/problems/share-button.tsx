"use client";

import { useState, useTransition } from "react";
import { Spinner } from "@/components/loading";
import { setShared } from "./actions";

/** 押すとすぐに、ほかの先生と共有する、またはやめる */
export function ShareButton({
  id,
  title,
  shared,
  small = false,
}: {
  id: string;
  title: string;
  shared: boolean;
  small?: boolean;
}) {
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const label = shared ? "共有をやめる" : "共有する";
  return (
    <>
      {failed && (
        <span role="alert" className="text-sm text-red-700">
          変えられませんでした。
        </span>
      )}
      <button
        type="button"
        className={`btn ${small ? "btn-small" : ""}`}
        aria-label={small ? `「${title}」の${label}` : undefined}
        title={
          shared
            ? "すでに宿題に使った先生は、続けて使えます。"
            : "ほかの先生が、この問題と解答を見て、宿題に使えるようになります。"
        }
        disabled={pending}
        onClick={() =>
          start(async () => {
            setFailed(!(await setShared(id, !shared).catch(() => false)));
          })
        }
      >
        {pending && <Spinner />}
        {label}
      </button>
    </>
  );
}
