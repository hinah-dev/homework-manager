"use client";

import { useState, useTransition } from "react";
import { Spinner } from "@/components/loading";
import { setTeacherDisabled } from "./actions";
import type { Teacher } from "./queries";

export function TeacherList({ teachers }: { teachers: Teacher[] }) {
  return (
    <ul aria-label="登録済みの先生" className="divide-y divide-line">
      {teachers.map((t) => (
        <li key={t.id} className="flex flex-wrap items-center gap-3 py-2.5">
          <span className="font-bold">{t.name || "（名前なし）"}</span>
          {t.isAdmin && <span className="badge">Admin</span>}
          {t.disabled && <span className="badge badge-warn">停止中</span>}
          {!t.isAdmin && <DisableButton teacher={t} />}
        </li>
      ))}
    </ul>
  );
}

function DisableButton({ teacher: { id, name, disabled } }: { teacher: Teacher }) {
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <span className="ml-auto flex items-center gap-2">
      {failed && (
        <span role="alert" className="text-sm text-red-700">
          変えられませんでした。
        </span>
      )}
      <button
        type="button"
        className={`btn btn-small ${disabled ? "" : "btn-danger"}`}
        aria-label={`${name}さんの利用を${disabled ? "再開する" : "停止する"}`}
        title={
          disabled
            ? undefined
            : "この先生はサイトを使えなくなります。作った問題や宿題は残り、後から再開できます。"
        }
        disabled={pending}
        onClick={() =>
          start(async () => {
            setFailed(!(await setTeacherDisabled(id, !disabled).catch(() => false)));
          })
        }
      >
        {pending && <Spinner />}
        {disabled ? "利用を再開する" : "利用を停止する"}
      </button>
    </span>
  );
}
