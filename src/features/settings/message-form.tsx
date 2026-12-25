"use client";

import { useActionState, useState } from "react";
import { Spinner } from "@/components/loading";
import { saveMessageNote } from "./actions";

export function MessageForm({ note }: { note: string }) {
  const [state, action, pending] = useActionState(saveMessageNote, null);
  // 保存に失敗しても入力が消えないように、画面の側で持つ
  const [value, setValue] = useState(note);
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="label">終わりに添える文</span>
        <textarea
          className="field"
          name="note"
          rows={5}
          maxLength={4000}
          placeholder={
            "例: 分からない所があれば、いつでもこのチャットで聞いてください。\n次の授業で、つまずいた所を一緒に確かめます。"
          }
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <span className="hint mt-1.5 block">
          宿題管理にある、宿題の形式を説明するメッセージの終わりに入ります。PDFの説明と、動かせる図の使い方は、初めから入っています。
        </span>
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-main" disabled={pending}>
          {pending && <Spinner />}
          メッセージを保存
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
