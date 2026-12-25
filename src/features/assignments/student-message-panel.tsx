"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { buildStudentMessage } from "./student-message";

/** 無料のDiscordで、1回に送れる文字数 */
const DISCORD_LIMIT = 2000;

/** 宿題の形式を説明する文。コピーして、初めに一度だけ生徒へ送る */
export function StudentMessagePanel({ note }: { note: string }) {
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);
  const text = buildStudentMessage(note);
  return (
    <section className="card space-y-3 py-4" aria-label="宿題の形式を説明するメッセージ">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="mr-auto">
          <h2 className="font-bold">宿題の形式を説明するメッセージ</h2>
          <p className="hint">初めて宿題を渡す生徒に、一度だけ送る文です。</p>
        </div>
        {status && (
          <span
            role="status"
            className={status.error ? "text-red-700" : "font-bold text-green-800"}
          >
            {status.text}
          </span>
        )}
        <button
          type="button"
          className="btn"
          onClick={() =>
            navigator.clipboard.writeText(text).then(
              () => setStatus({ error: false, text: "コピーしました。" }),
              () =>
                setStatus({
                  error: true,
                  text: "コピーできませんでした。下の文を選んでコピーしてください。",
                }),
            )
          }
        >
          <Icon name="copy" />
          コピー
        </button>
      </div>
      {text.length > DISCORD_LIMIT && (
        <p className="text-sm text-amber-900">
          {text.length}文字あります。Discordは1回に{DISCORD_LIMIT}
          文字までなので、分けて送ってください。
        </p>
      )}
      <details>
        <summary className="cursor-pointer text-sm text-accent">送る文を見る</summary>
        <p className="mt-2 rounded border border-line p-4 text-sm whitespace-pre-line">{text}</p>
        <p className="hint mt-2">
          終わりに添える文は、
          <Link className="link" href="/settings#message">
            設定
          </Link>
          で決められます。
        </p>
      </details>
    </section>
  );
}
