"use client";

import { useState, useTransition } from "react";
import { Spinner } from "@/components/loading";
import { useDraft, useHydrated } from "@/lib/draft";
import { saveLessonNote } from "./actions";
import { MAX_NOTE_LENGTH, NOTE_FIELDS, type LessonNote } from "./lesson-note";

type Props = {
  assignmentId: string;
  student: { id: string; name: string } & LessonNote;
};

/** 1つの宿題についての、生徒の学習状況と次回の方針 */
export function LessonNotes(props: Props) {
  return useHydrated() ? <Editor {...props} /> : <NoteText note={props.student} />;
}

export function NoteText({ note }: { note: LessonNote }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {NOTE_FIELDS.map(({ key, label }) => (
        <div key={key} className="min-w-0">
          <dt className="text-sm font-bold">{label}</dt>
          <dd className="break-words whitespace-pre-wrap">
            {note[key] || <span className="hint">まだ書いていません</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Editor({ assignmentId, student }: Props) {
  const draft = useDraft<LessonNote>(`note:${assignmentId}:${student.id}`, {
    progress: student.progress,
    nextPlan: student.nextPlan,
  });
  // 書きかけがあれば、開いた状態から始める
  const [editing, setEditing] = useState(draft.dirty);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!editing) {
    return (
      <div className="space-y-2">
        <NoteText note={draft.value} />
        <button
          type="button"
          className="btn btn-small"
          aria-label={`${student.name}さんの学習状況と方針を書く`}
          onClick={() => setEditing(true)}
        >
          学習状況と方針を書く
        </button>
      </div>
    );
  }

  function save() {
    const sent = draft.value;
    setError(null);
    startTransition(async () => {
      const result = await saveLessonNote({ assignmentId, studentId: student.id, ...sent }).catch(
        () => ({ error: "通信が途切れました。もう一度押してください。" }),
      );
      if (result) return setError(result.error);
      draft.markSaved(sent);
      setEditing(false);
    });
  }

  return (
    <form
      autoComplete="off"
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {NOTE_FIELDS.map(({ key, label, placeholder }) => (
          <label key={key} className="block">
            <span className="label">{label}</span>
            <textarea
              className="field"
              rows={4}
              maxLength={MAX_NOTE_LENGTH}
              placeholder={placeholder}
              disabled={pending}
              value={draft.value[key]}
              onChange={(e) => draft.update({ [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn btn-small btn-main" disabled={pending}>
          {pending && <Spinner />}
          記録を保存
        </button>
        <button
          type="button"
          className="btn btn-small"
          disabled={pending}
          onClick={() => {
            if (draft.dirty && !confirm("書いた内容を保存せずに閉じます。よろしいですか？")) return;
            draft.discard();
            setError(null);
            setEditing(false);
          }}
        >
          やめる
        </button>
      </div>
    </form>
  );
}
