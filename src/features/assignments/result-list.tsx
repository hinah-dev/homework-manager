"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { saveResult } from "./actions";
import type { AssignmentRow } from "./queries";

/** 1人の生徒の、1つの宿題の結果。押すとすぐに保存し、選んである方をもう一度押すと未入力に戻す */
export function ResultList({
  assignment,
  student,
}: {
  assignment: Pick<AssignmentRow, "id" | "problems" | "results">;
  student: { id: string; name: string };
}) {
  return (
    <ol className="divide-y divide-line">
      {assignment.problems.map((p, i) => (
        <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
          <span className="min-w-0 flex-1 basis-48">
            第{i + 1}問　
            <Link className="link" href={`/problems/${p.id}`}>
              {p.title}
            </Link>
          </span>
          <ResultButtons
            label={`${student.name}さんの第${i + 1}問の結果`}
            solved={
              assignment.results.find((r) => r.studentId === student.id && r.problemId === p.id)
                ?.solved ?? null
            }
            save={(solved) =>
              saveResult({
                assignmentId: assignment.id,
                studentId: student.id,
                problemId: p.id,
                solved,
              })
            }
          />
        </li>
      ))}
    </ol>
  );
}

function ResultButtons({
  label,
  solved,
  save,
}: {
  label: string;
  solved: boolean | null;
  save: (solved: boolean | null) => Promise<{ error: string } | null>;
}) {
  const [shown, show] = useOptimistic(solved);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function choose(value: boolean) {
    const next = shown === value ? null : value;
    setError(null);
    startTransition(async () => {
      show(next);
      const result = await save(next).catch(() => ({ error: "通信が途切れました。" }));
      if (result) setError(result.error);
    });
  }

  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      {error && (
        <span className="text-sm text-red-700" role="alert">
          {error}
        </span>
      )}
      {[true, false].map((value) => (
        <button
          key={String(value)}
          type="button"
          className={`chip ${value ? "" : "chip-unsolved"}`}
          aria-pressed={shown === value}
          disabled={pending}
          onClick={() => choose(value)}
        >
          {value ? "解けた" : "解けていない"}
        </button>
      ))}
    </div>
  );
}
