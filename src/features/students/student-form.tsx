"use client";

import { useActionState } from "react";
import { Spinner } from "@/components/loading";
import { saveStudent } from "./actions";

type Student = {
  id: string;
  display_name: string;
  discord_name: string | null;
  memo: string;
  is_active: boolean;
};

export function StudentForm({ student }: { student?: Student }) {
  const [error, action, pending] = useActionState(
    saveStudent.bind(null, student?.id ?? null),
    null,
  );
  return (
    <form action={action} className="max-w-xl space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className="label">名前</span>
          <input
            className="field"
            name="display_name"
            defaultValue={student?.display_name}
            required
          />
        </label>
        <label>
          <span className="label">Discord名</span>
          <input className="field" name="discord_name" defaultValue={student?.discord_name ?? ""} />
        </label>
      </div>
      <label className="block">
        <span className="label">メモ</span>
        <textarea className="field" name="memo" rows={3} defaultValue={student?.memo} />
      </label>
      {student && (
        <label className="flex items-center gap-1.5">
          <input type="checkbox" name="is_active" defaultChecked={student.is_active} />
          指導中（外すと、課題を作るときの一覧に出なくなります）
        </label>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="btn btn-main" disabled={pending}>
        {pending && <Spinner />}
        {student ? "保存" : "登録"}
      </button>
    </form>
  );
}
