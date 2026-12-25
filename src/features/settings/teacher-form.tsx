"use client";

import { useActionState } from "react";
import { Spinner } from "@/components/loading";
import { addTeacher } from "./actions";

export function TeacherForm() {
  const [state, action, pending] = useActionState(addTeacher, null);
  // 追加できたら空にし、失敗したら入力を残す
  const kept = state?.error ? state : null;
  return (
    <form action={action} autoComplete="off" className="space-y-4 border-t border-line pt-5">
      <h3 className="font-bold">先生を追加する</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">先生の名前（PDFに作成者として載ります）</span>
          <input className="field" name="fullName" defaultValue={kept?.fullName} required />
        </label>
        <label className="block">
          <span className="label">先生のメールアドレス</span>
          <input className="field" type="email" name="email" defaultValue={kept?.email} required />
        </label>
      </div>
      {state?.error && (
        <p role="alert" className="error">
          {state.error}
        </p>
      )}
      <button className="btn btn-main" disabled={pending}>
        {pending && <Spinner />}
        追加する
      </button>
      {state?.password && (
        <div role="status" className="notice block space-y-2">
          <p>
            <strong>{state.fullName}さんを追加しました。</strong>
            次の2つを本人に伝えてください。メールは送られません。
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt>メールアドレス</dt>
            <dd className="font-bold break-all">{state.email}</dd>
            <dt>初めのパスワード</dt>
            <dd className="font-mono font-bold break-all">{state.password}</dd>
          </dl>
          <p>
            パスワードは、この画面を離れると二度と表示されません。ログインしたら、設定で変えてもらってください。
          </p>
        </div>
      )}
    </form>
  );
}
