"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Content } from "@/components/content/content";
import { EMPTY_FILTER, filterProblems } from "@/features/problems/filter";
import { Icon } from "@/components/icon";
import { sortProblems, type Sort } from "@/features/problems/sort";
import { SortFields } from "@/features/problems/sort-fields";
import { FilterFields } from "@/features/problems/filter-fields";
import { ProblemBadges } from "@/features/problems/problem-badges";
import type { ProblemRow } from "@/features/problems/queries";
import { CourseBadge, courseBorder } from "@/features/students/course";
import { Loading, Spinner } from "@/components/loading";
import { useDraft, useHydrated } from "@/lib/draft";
import { formatDate, today } from "@/lib/format";
import { useSessionState } from "@/lib/session-state";
import { saveAssignment } from "./actions";
import { downloadPdfs } from "./pdf-downloads";

const INITIAL_VIEW = {
  filter: EMPTY_FILTER,
  sort: { key: "updatedAt", descending: true } as Sort,
  hideIssued: false,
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
  const [{ filter, sort, hideIssued }, setView] = useSessionState(
    `composer:${draftKey}`,
    INITIAL_VIEW,
  );
  const [error, setError] = useState<string | null>(null);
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
    startTransition(async () => {
      let lastId = "";
      // 氏名を入れるので、生徒ごとに作る
      for (const [i, studentId] of studentIds.entries()) {
        const studentName = students.find((s) => s.id === studentId)!.name;
        setProgress(studentIds.length > 1 ? `（${i + 1}/${studentIds.length}人）` : "");
        const result = await saveAssignment(
          {
            issuedOn,
            dueOn: dueOn || null,
            studentId,
            problemIds,
            onePerPage,
            withQuestions,
          },
          editing,
        ).catch(() => ({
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
      router.push(studentIds.length === 1 ? `/assignments/${lastId}` : "/assignments");
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
      <div className="min-w-0 space-y-5">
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
              <li key={p.id} className="choice">
                <label className="flex cursor-pointer items-start gap-3 px-4 pt-3 pb-2">
                  <input
                    type="checkbox"
                    className="mt-1 size-4"
                    aria-label={p.title}
                    checked={problemIds.includes(p.id)}
                    onChange={() => setProblemIds(toggle(problemIds, p.id))}
                  />
                  <span className="min-w-0 space-y-2">
                    <span className="block font-bold">
                      <span className="mr-2 text-sm font-normal text-neutral-600">
                        No.{p.number}
                      </span>
                      {p.title}
                    </span>
                    <ProblemBadges problem={p} />
                    {issuedTo(p.id).map((i) => (
                      <span key={i.name} className="block text-sm">
                        <span className="badge badge-warn">出題済み</span> {i.name}　{i.date}
                      </span>
                    ))}
                  </span>
                </label>
                <details className="px-4 pb-3 pl-11">
                  <summary className="cursor-pointer text-sm text-accent">問題文を見る</summary>
                  <div className="mt-2 rounded border border-line bg-white p-4">
                    <Content markdown={p.body} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <form
        autoComplete="off"
        className="card space-y-5 self-start lg:sticky lg:top-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <h2 className="card-title flex items-center gap-2">
          <span className="step">3</span>
          {editing ? "確かめて保存する" : "確かめて作る"}
        </h2>
        <label className="block">
          <span className="label">出題日</span>
          <input
            className="field"
            type="date"
            value={issuedOn}
            onChange={(e) => draft.update({ issuedOn: e.target.value })}
            required
          />
          <span className="hint mt-1.5 block">PDFの名前と表題に入ります。</span>
        </label>
        <label className="block">
          <span className="label">提出期限（なくてもよい）</span>
          <input
            className="field"
            type="date"
            value={dueOn}
            onChange={(e) => draft.update({ dueOn: e.target.value })}
          />
        </label>
        <div>
          <p className="label">選んだ問題（{problemIds.length}問）</p>
          {problemIds.length === 0 && <p className="hint">左の一覧から選んでください。</p>}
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
        <label className="flex items-start gap-1.5">
          <input
            type="checkbox"
            className="mt-1"
            checked={withQuestions}
            onChange={(e) => draft.update({ withQuestions: e.target.checked })}
          />
          <span>
            解答のPDFに問題文も入れる
            <span className="hint block">小問があれば、(1)の問題、(1)の解答の順に並びます。</span>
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
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button
          className="btn btn-main w-full"
          disabled={pending || !issuedOn || studentIds.length === 0 || problemIds.length === 0}
        >
          {pending && <Spinner />}
          {pending
            ? `PDFを作っています…${progress}`
            : editing
              ? "保存してPDFを作り直す"
              : "PDFを作る"}
        </button>
        <p className="hint">
          {editing
            ? "PDFは、問題の今の内容で作り直します。前のPDFは消えます。続けて出す問題の理解度は残ります。"
            : studentIds.length > 1
              ? `${studentIds.length}人それぞれの氏名を入れて、宿題と回答のPDFを作ります。`
              : "生徒の氏名を入れた、宿題と回答のPDFを作ります。"}
        </p>
      </form>
    </div>
  );
}
