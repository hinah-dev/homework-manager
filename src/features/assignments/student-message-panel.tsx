"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Icon } from "@/components/icon";
import { Spinner } from "@/components/loading";
import { loadMessageParts } from "./actions";
import {
  buildStudentMessage,
  MESSAGE_KINDS,
  type MessageKind,
  type MessageParts,
} from "./student-message";

/** 無料のDiscordで、1回に送れる文字数 */
const DISCORD_LIMIT = 2000;

/** 生徒へ送る文を作り、コピーする。開いたときに初めて、問題と設定を読み込む */
export function StudentMessagePanel({
  assignment,
  studentName,
}: {
  assignment: { id: string; issuedOn: string; dueOn: string | null };
  studentName: string;
}) {
  const [parts, setParts] = useState<MessageParts | null>(null);
  const [kind, setKind] = useState<MessageKind>("both");
  const [text, setText] = useState("");
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function show(parts: MessageParts, kind: MessageKind) {
    setParts(parts);
    setKind(kind);
    setText(
      buildStudentMessage(kind, {
        ...parts,
        issuedOn: assignment.issuedOn,
        dueOn: assignment.dueOn,
        studentName,
        siteUrl: window.location.origin,
      }),
    );
    setStatus(null);
  }

  function open() {
    setStatus(null);
    startTransition(async () => {
      const loaded = await loadMessageParts(assignment.id).catch(() => null);
      if (loaded) show(loaded, "both");
      else setStatus({ error: true, text: "文を作れませんでした。もう一度押してください。" });
    });
  }

  const message = status && (
    <span role="status" className={status.error ? "text-red-700" : "font-bold text-green-800"}>
      {status.text}
    </span>
  );

  if (!parts) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-small"
          aria-label={`${studentName}さんへ送るメッセージを作る`}
          disabled={pending}
          onClick={open}
        >
          {pending ? <Spinner /> : <Icon name="message" />}
          生徒へ送るメッセージ
        </button>
        {message}
      </div>
    );
  }
  return (
    <section
      aria-label={`${studentName}さんへ送るメッセージ`}
      className="space-y-3 rounded border border-accent bg-white p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto font-bold">生徒へ送るメッセージ</h3>
        {(Object.keys(MESSAGE_KINDS) as MessageKind[]).map((key) => (
          <button
            key={key}
            type="button"
            className="chip"
            aria-pressed={key === kind}
            onClick={() => show(parts, key)}
          >
            {MESSAGE_KINDS[key]}
          </button>
        ))}
      </div>
      <textarea
        className="field text-sm"
        aria-label="送る文"
        rows={14}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setStatus(null);
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-main"
          onClick={() =>
            navigator.clipboard.writeText(text).then(
              () => setStatus({ error: false, text: "コピーしました。" }),
              () =>
                setStatus({
                  error: true,
                  text: "コピーできませんでした。文を選んでコピーしてください。",
                }),
            )
          }
        >
          <Icon name="copy" />
          コピー
        </button>
        <button type="button" className="btn" onClick={() => setParts(null)}>
          閉じる
        </button>
        {message}
      </div>
      {text.length > DISCORD_LIMIT && (
        <p className="text-sm text-amber-900">
          {text.length}文字あります。Discordは1回に{DISCORD_LIMIT}
          文字までなので、分けて送ってください。
        </p>
      )}
      <p className="hint">
        ここで直した文は、今回のコピーだけに使います。毎回添える文は、
        <Link className="link" href="/settings#message">
          設定
        </Link>
        で決められます。
      </p>
    </section>
  );
}
