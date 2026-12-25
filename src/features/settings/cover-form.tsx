"use client";

import { useActionState, useState } from "react";
import { Spinner } from "@/components/loading";
import { COPYRIGHT_NOTE, type Cover } from "@/lib/pdf/cover";
import { saveCover } from "./actions";

export function CoverForm({ cover, fullName }: { cover: Cover; fullName: string }) {
  const [state, action, pending] = useActionState(saveCover, null);
  // 保存に失敗しても入力が消えないように、画面の側で持つ
  const [value, setValue] = useState({ ...cover, fullName });
  const field = (name: keyof typeof value) => ({
    className: "field",
    name,
    value: value[name],
    onChange: (e: { target: { value: string } }) => setValue({ ...value, [name]: e.target.value }),
  });
  return (
    <form action={action} className="space-y-5">
      <label className="block">
        <span className="label">名前（あなたの問題と解答の各問に、作成者として載ります）</span>
        <input {...field("fullName")} autoComplete="name" />
        <span className="hint mt-1.5 block">
          表紙には名前を出さず、次の文を載せます: {COPYRIGHT_NOTE}
        </span>
      </label>
      <label className="block">
        <span className="label">連絡のお願い（宿題の表紙に、枠で囲んで載ります）</span>
        <textarea {...field("contactNote")} rows={2} />
      </label>
      <label className="block">
        <span className="label">質問のお願い（解答の表紙に、枠で囲んで載ります）</span>
        <textarea {...field("questionNote")} rows={2} />
      </label>
      <label className="block">
        <span className="label">宿題の注意事項（1行に1つ。著作権の文の後に載ります）</span>
        <textarea {...field("problemNotes")} rows={5} />
      </label>
      <label className="block">
        <span className="label">解答の注意事項（1行に1つ。著作権の文の後に載ります）</span>
        <textarea {...field("solutionNotes")} rows={5} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-main" disabled={pending}>
          {pending && <Spinner />}
          保存
        </button>
        {state && (
          <span role="status" className={state.error ? "text-red-700" : "text-accent"}>
            {state.text}
          </span>
        )}
      </div>
    </form>
  );
}
