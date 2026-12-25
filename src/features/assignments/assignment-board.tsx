"use client";

import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { Icon } from "@/components/icon";
import { useSessionState } from "@/lib/session-state";
import { purgeAssignments } from "./actions";
import { AssignmentCards } from "./assignment-cards";
import { NoteText } from "./lesson-notes";
import type { AssignmentRow } from "./queries";
import { StudentMessagePanel } from "./student-message-panel";
import { countUnderstanding } from "./understanding";

const VIEWS = {
  all: "すべて",
  open: "解説前",
  closed: "解説済み",
  trash: "ゴミ箱",
} as const;
type View = keyof typeof VIEWS;

/** 宿題を開いて戻っても、選んだ生徒のままにする */
const INITIAL = { studentId: "", view: "all" as View };

const inView = (a: AssignmentRow, view: View) =>
  view === "trash" ? a.trashed : !a.trashed && (view === "all" || a.closed === (view === "closed"));

export function AssignmentBoard({
  assignments,
  students,
  messageNote,
}: {
  assignments: AssignmentRow[];
  messageNote: string;
  students: { id: string; name: string; active: boolean }[];
}) {
  const [state, setState] = useSessionState("assignments", INITIAL);
  // 選んだ後に、生徒がゴミ箱へ移ることもある
  const student = students.find((s) => s.id === state.studentId);
  const own = assignments.filter((a) => !student || a.students.some((s) => s.id === student.id));
  const rows = own.filter((a) => inView(a, state.view));
  // 担当を終えた生徒は、宿題の記録があるときだけ出す
  const choices = students.filter(
    (s) => s.active || assignments.some((a) => a.students.some((x) => x.id === s.id)),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="title">宿題管理</h1>
        <Link
          className="btn btn-main"
          href={student?.active ? `/assignments/new?student=${student.id}` : "/assignments/new"}
        >
          <Icon name="plus" />
          {student?.active ? `${student.name}さんの宿題を作る` : "宿題を作る"}
        </Link>
      </div>
      <StudentMessagePanel note={messageNote} />
      <div className="card space-y-4">
        <div role="group" aria-label="生徒" className="flex flex-wrap items-center gap-2">
          <span className="w-12 text-sm font-bold">生徒</span>
          {[{ id: "", name: "全員", active: true }, ...choices].map((s) => (
            <button
              key={s.id}
              type="button"
              className="chip chip-large"
              aria-pressed={s.id === (student?.id ?? "")}
              onClick={() => setState({ studentId: s.id })}
            >
              {s.name}
              {!s.active && "（担当終了）"}
            </button>
          ))}
        </div>
        <div role="group" aria-label="宿題の状態" className="flex flex-wrap items-center gap-2">
          <span className="w-12 text-sm font-bold">状態</span>
          {(Object.keys(VIEWS) as View[]).map((view) => (
            <button
              key={view}
              type="button"
              className="chip"
              aria-pressed={view === state.view}
              onClick={() => setState({ view })}
            >
              {VIEWS[view]}（{own.filter((a) => inView(a, view)).length}）
            </button>
          ))}
        </div>
      </div>
      {student && <Overview student={student} assignments={own.filter((a) => !a.trashed)} />}
      {state.view === "trash" && rows.length > 0 && (
        <ActionButton
          small
          danger
          icon="trash"
          label={student ? `${student.name}さんのゴミ箱を空にする` : "ゴミ箱を空にする"}
          confirmMessage={`ゴミ箱の宿題${rows.length}件を完全に削除します。PDF、理解度、学習状況の記録も消えます。元には戻せません。\n問題は残ります。\n\n削除しますか？`}
          action={purgeAssignments.bind(
            null,
            rows.map((a) => a.id),
          )}
        />
      )}
      <AssignmentCards assignments={rows} studentId={student?.id} />
    </div>
  );
}

/** 1人の生徒の今の進み具合。記録は、それぞれいちばん新しく書いたものを出す */
function Overview({
  student,
  assignments,
}: {
  student: { id: string; name: string };
  assignments: AssignmentRow[];
}) {
  const notes = assignments.flatMap((a) => a.students.filter((s) => s.id === student.id));
  const results = assignments.flatMap((a) => a.results.filter((r) => r.studentId === student.id));
  const total = assignments.reduce((sum, a) => sum + a.problems.length, 0);
  return (
    <section className="card space-y-3 border-accent" aria-label={`${student.name}さんの今の状況`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="card-title">
          <Link className="link" href={`/students/${student.id}`}>
            {student.name}
          </Link>
          さんの今の状況
        </h2>
        <span className="hint">
          宿題{assignments.length}回、解説済み{assignments.filter((a) => a.closed).length}回
        </span>
        {countUnderstanding(results, total).map((row) => (
          <span key={row.label} className={`badge ${row.badge}`}>
            {row.label} {row.count}問
          </span>
        ))}
      </div>
      <NoteText
        note={{
          progress: notes.find((n) => n.progress)?.progress ?? "",
          nextPlan: notes.find((n) => n.nextPlan)?.nextPlan ?? "",
        }}
      />
      <p className="hint">下の宿題に書いた記録のうち、いちばん新しいものです。</p>
    </section>
  );
}
