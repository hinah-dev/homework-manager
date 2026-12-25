"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { EMPTY_FILTER, filterProblems } from "@/features/problems/filter";
import { Icon } from "@/components/icon";
import { sortProblems, type Sort } from "@/features/problems/sort";
import { SortFields } from "@/features/problems/sort-fields";
import { FilterFields } from "@/features/problems/filter-fields";
import { ProblemIntent } from "@/features/problems/problem-badges";
import { ProblemCardBody } from "@/features/problems/problem-card-body";
import { subjectColor } from "@/features/problems/subject-color";
import type { ProblemRow } from "@/features/problems/queries";
import { CourseBadge, courseBorder } from "@/features/students/course";
import { BusyDialog } from "@/components/busy-dialog";
import { Loading } from "@/components/loading";
import { useDraft, useHydrated } from "@/lib/draft";
import { formatDate, today } from "@/lib/format";
import { useSessionState } from "@/lib/session-state";
import { saveAssignment } from "./actions";
import { downloadPdfs } from "./pdf-downloads";

/** サーバーは2分で打ち切る。返事が来ないまま、画面を止め続けない */
const SAVE_LIMIT_MS = 150_000;
const giveUp = () =>
  new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), SAVE_LIMIT_MS));

const INITIAL_VIEW = {
  filter: EMPTY_FILTER,
  sort: { key: "updatedAt", descending: true } as Sort,
  hideIssued: false,
  /** 下まで開いた問題 */
  opened: [] as string[],
};

type Props = {
  draftKey: string;
  students: { id: string; name: string; course: string | null }[];
  problems: ProblemRow[];
  /** 作成者として載せる名前を登録してあるか */
  named: boolean;
  issued: { studentId: string; problemId: string; lastIssuedAt: string }[];
  /** 直す宿題の番号。なければ新しく作る */
  editing?: string;
  initial: {
    /** 出題日。null なら、作る日 */
    issuedOn: string | null;
    dueOn?: string;
    studentIds: string[];
    problemIds: string[];
  };
};

export function Composer(props: Props) {
  return useHydrated() ? <Form {...props} /> : <Loading />;
}

function Form({ draftKey, students, problems, named, issued, editing, initial }: Props) {
  const router = useRouter();
  const draft = useDraft(`assignment:${draftKey}`, {
    ...{ dueOn: "", onePerPage: false, withQuestions: true },
    ...initial,
  });
  const { dueOn, onePerPage, withQuestions } = draft.value;
  // 書きかけている間に消えた生徒や、ゴミ箱に移した問題は外す
  const studentIds = draft.value.studentIds.filter((id) => students.some((s) => s.id === id));
  const problemIds = draft.value.problemIds.filter((id) => problems.some((p) => p.id === id));
  const issuedOn = draft.value.issuedOn ?? today();
  const [{ filter, sort, hideIssued, opened }, setView] = useSessionState(
    `composer:${draftKey}`,
    INITIAL_VIEW,
  );
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState(false);
  const [progress, setProgress] = useState("");
  const [pending, startTransition] = useTransition();
  const setStudentIds = (studentIds: string[]) => draft.update({ studentIds });
  const setProblemIds = (problemIds: string[]) => draft.update({ problemIds });

  const byId = new Map(problems.map((p) => [p.id, p]));
  const issuedTo = (problemId: string) =>
    issued
      .filter((i) => i.problemId === problemId && studentIds.includes(i.studentId))
      .map((i) => ({
        name: students.find((s) => s.id === i.studentId)?.name,
        date: formatDate(i.lastIssuedAt),
      }));
  const rows = sortProblems(filterProblems(problems, filter), sort).filter(
    (p) => !hideIssued || issuedTo(p.id).length === 0,
  );

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  function move(index: number, by: -1 | 1) {
    const next = [...problemIds];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    setProblemIds(next);
  }

  function submit() {
    setError(null);
    const label = (i: number) => (studentIds.length > 1 ? `${i + 1}/${studentIds.length}人目` : "");
    setProgress(label(0));
    startTransition(async () => {
      let lastId = "";
      // 氏名を入れるので、生徒ごとに作る
      for (const [i, studentId] of studentIds.entries()) {
        const studentName = students.find((s) => s.id === studentId)!.name;
        setProgress(label(i));
        const saving = saveAssignment(
          {
            issuedOn,
            dueOn: dueOn || null,
            studentId,
            problemIds,
            onePerPage,
            withQuestions,
          },
          editing,
        );
        const result = await Promise.race([saving, giveUp()]).catch(() => ({
          error:
            "通信が途切れました。宿題管理に宿題ができていないか確認してから、もう一度試してください。",
        }));
        if ("error" in result) {
          // 作り終えた生徒を外し、もう一度押せば残りだけ作れるようにする
          if (i > 0) setStudentIds(studentIds.slice(i));
          return setError(
            i > 0
              ? `${studentName}さんより前の${i}人分は作りました。${result.error}`
              : result.error,
          );
        }
        lastId = result.id;
        // 保存に失敗しても、次の画面から保存できる
        await downloadPdfs({ assignmentId: result.id, studentName, issuedOn }, [
          "problems",
          "solutions",
        ]).catch(() => {});
      }
      draft.discard();
      // 次の画面が出るまで、続けて押せないままにする
      startTransition(() =>
        router.push(studentIds.length === 1 ? `/assignments/${lastId}` : "/assignments"),
      );
    });
  }

  return (
    <div className="space-y-5">
      {pending && (
        <BusyDialog title="PDFを作っています…">
          {progress && <p className="mt-3">{progress}</p>}
          <p className="hint mt-3">終わるまで、このままお待ちください。</p>
        </BusyDialog>
      )}
      {!named && (
        <p className="notice text-sm">
          <span>
            <Link className="link" href="/settings">
              設定
            </Link>
            で名前を登録すると、あなたの問題に作成者として載ります。
          </span>
        </p>
      )}
      <fieldset className="card">
        <legend className="sr-only">生徒</legend>
        <h2 className="card-title mb-4 flex items-center gap-2">
          <span className="step">1</span>
          {editing ? "生徒（変えられません）" : "生徒を選ぶ"}
        </h2>
        {students.length === 0 && (
          <p>
            先に
            <Link className="link" href="/students">
              生徒管理
            </Link>
            で生徒を登録してください。
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          {students.map((s) => (
            <label
              key={s.id}
              className={`choice flex items-center gap-2 border-l-4 px-4 py-2.5 font-bold ${courseBorder(s.course)}`}
            >
              <input
                type="checkbox"
                className="size-4"
                disabled={editing !== undefined}
                checked={studentIds.includes(s.id)}
                onChange={() => setStudentIds(toggle(studentIds, s.id))}
              />
              {s.name}
              {!editing && <CourseBadge course={s.course} />}
            </label>
          ))}
        </div>
      </fieldset>

      <section className="card space-y-4">
        <h2 className="card-title flex items-center gap-2">
          <span className="step">2</span>
          問題を選ぶ
        </h2>
        <FilterFields
          problems={problems}
          value={filter}
          onChange={(filter) => setView({ filter })}
        />
        <SortFields value={sort} onChange={(sort) => setView({ sort })} />
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={hideIssued}
            onChange={(e) => setView({ hideIssued: e.target.checked })}
          />
          選んだ生徒に出したことのある問題を隠す
        </label>
        {rows.length === 0 && <p>該当する問題はありません。</p>}
        <ul className="space-y-3">
          {rows.map((p) => (
            <li
              key={p.id}
              className={`choice relative min-w-0 space-y-4 border-l-6 px-4 py-4 sm:px-6 ${subjectColor(p.subject).border}`}
            >
              <ProblemCardBody
                problem={p}
                opened={opened.includes(p.id)}
                onToggle={() => setView({ opened: toggle(opened, p.id) })}
                lead={
                  // カードのどこを押しても選べる
                  <label className="flex cursor-pointer items-center gap-2 font-bold after:absolute after:inset-0">
                    <input
                      type="checkbox"
                      className="relative z-1 size-5 scroll-my-28"
                      aria-label={p.title}
                      checked={problemIds.includes(p.id)}
                      onChange={() => setProblemIds(toggle(problemIds, p.id))}
                    />
                    {problemIds.includes(p.id)
                      ? `第${problemIds.indexOf(p.id) + 1}問に選択中`
                      : "選ぶ"}
                  </label>
                }
              >
                {issuedTo(p.id).map((i) => (
                  <p key={i.name} className="text-sm">
                    <span className="badge badge-warn">出題済み</span> {i.name}　{i.date}
                  </p>
                ))}
              </ProblemCardBody>
              {p.intent && (
                <div className="border-t border-line pt-3">
                  <ProblemIntent clamp problem={p} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* 問題文を隠さないよう、下の帯に置く。順番などは押したときだけ開く */}
      <form
        autoComplete="off"
        aria-label={editing ? "確かめて保存する" : "確かめて作る"}
        className="sticky bottom-0 z-20 -mx-4 space-y-3 border-y border-accent bg-white px-4 py-3 shadow-[0_-4px_12px_rgb(0_0_0/0.12)] sm:mx-0 sm:rounded-lg sm:border-x"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {details && (
          <div
            id="composer-details"
            className="grid max-h-[45vh] gap-x-8 gap-y-4 overflow-y-auto border-b border-line pb-3 md:grid-cols-2"
          >
            <div>
              <p className="label">選んだ問題（{problemIds.length}問）</p>
              {problemIds.length === 0 && <p className="hint">上の一覧から選んでください。</p>}
              <ol className="divide-y divide-line">
                {problemIds.map((id, i) => {
                  const name = byId.get(id)?.title ?? "";
                  return (
                    <li key={id} className="flex items-center gap-1 py-2">
                      <span className="min-w-0 flex-1">
                        第{i + 1}問　{name}
                      </span>
                      <button
                        type="button"
                        className="btn btn-small px-1.5"
                        aria-label={`${name}を上へ`}
                        disabled={i === 0}
                        onClick={() => move(i, -1)}
                      >
                        <Icon name="up" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-small px-1.5"
                        aria-label={`${name}を下へ`}
                        disabled={i === problemIds.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <Icon name="down" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-small px-1.5"
                        aria-label={`${name}を外す`}
                        onClick={() => setProblemIds(problemIds.filter((x) => x !== id))}
                      >
                        <Icon name="close" />
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
            <div className="space-y-3">
              <label className="flex items-start gap-1.5">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={withQuestions}
                  onChange={(e) => draft.update({ withQuestions: e.target.checked })}
                />
                <span>
                  解答のPDFに問題文も入れる
                  <span className="hint block">
                    小問があれば、(1)の問題、(1)の解答の順に並びます。
                  </span>
                </span>
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={onePerPage}
                  onChange={(e) => draft.update({ onePerPage: e.target.checked })}
                />
                問題も1問ごとにページを変える（解答は、いつも変わります）
              </label>
              {draft.dirty && !pending && (
                <p className="hint">
                  {draft.failed
                    ? "選んだ内容をこの端末に残せません。移動すると消えます。"
                    : "選んだ内容はこの端末に残ります。"}
                  <button
                    type="button"
                    className="ml-2 cursor-pointer text-red-700 underline underline-offset-4 hover:no-underline"
                    onClick={draft.discard}
                  >
                    選んだ内容を破棄する
                  </button>
                </p>
              )}
              <p className="hint">
                {editing
                  ? "PDFは、問題の今の内容で作り直します。前のPDFは消えます。続けて出す問題の理解度は残ります。"
                  : studentIds.length > 1
                    ? `${studentIds.length}人それぞれの氏名を入れて、宿題と回答のPDFを作ります。`
                    : "生徒の氏名を入れた、宿題と回答のPDFを作ります。"}
              </p>
            </div>
          </div>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <span className="step max-md:hidden">3</span>
          <label className={`flex items-center gap-2 ${details ? "" : "max-md:hidden"}`}>
            <span className="font-bold whitespace-nowrap">出題日</span>
            <input
              className="field w-auto py-1.5"
              type="date"
              value={issuedOn}
              onChange={(e) => draft.update({ issuedOn: e.target.value })}
              required
            />
          </label>
          <label className={`flex items-center gap-2 ${details ? "" : "max-md:hidden"}`}>
            <span className="font-bold whitespace-nowrap">
              提出期限<span className="text-sm font-normal">（任意）</span>
            </span>
            <input
              className="field w-auto py-1.5"
              type="date"
              value={dueOn}
              onChange={(e) => draft.update({ dueOn: e.target.value })}
            />
          </label>
          <div className="ml-auto flex flex-wrap items-center gap-3 max-md:w-full max-md:justify-between">
            <button
              type="button"
              className="btn"
              aria-expanded={details}
              aria-controls="composer-details"
              onClick={() => setDetails(!details)}
            >
              <Icon name={details ? "down" : "up"} />
              選んだ{problemIds.length}問と設定
            </button>
            <button
              className="btn btn-main"
              disabled={pending || !issuedOn || studentIds.length === 0 || problemIds.length === 0}
            >
              {editing ? "保存してPDFを作り直す" : "PDFを作る"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
