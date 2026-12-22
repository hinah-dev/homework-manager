"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Content } from "@/components/content/content";
import { filterProblems } from "@/features/problems/filter";
import { FilterFields } from "@/features/problems/filter-fields";
import type { ProblemRow } from "@/features/problems/queries";
import { formatDate } from "@/lib/format";
import { createAssignment } from "./actions";

type Props = {
  students: { id: string; name: string }[];
  problems: ProblemRow[];
  issued: { studentId: string; problemId: string; lastIssuedAt: string }[];
  initial: { title: string; studentIds: string[]; problemIds: string[] };
};

export function Composer({ students, problems, issued, initial }: Props) {
  const router = useRouter();
  const [studentIds, setStudentIds] = useState(initial.studentIds);
  const [problemIds, setProblemIds] = useState(initial.problemIds);
  const [title, setTitle] = useState(initial.title);
  const [dueOn, setDueOn] = useState("");
  const [onePerPage, setOnePerPage] = useState(false);
  const [filter, setFilter] = useState({ subject: "", unit: "", q: "" });
  const [hideIssued, setHideIssued] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const byId = new Map(problems.map((p) => [p.id, p]));
  const issuedTo = (problemId: string) =>
    issued
      .filter((i) => i.problemId === problemId && studentIds.includes(i.studentId))
      .map((i) => ({
        name: students.find((s) => s.id === i.studentId)?.name,
        date: formatDate(i.lastIssuedAt),
      }));
  const rows = filterProblems(problems, filter).filter(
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
      const result = await createAssignment({
        title,
        dueOn: dueOn || null,
        studentIds,
        problemIds,
        onePerPage,
      }).catch(() => ({
        error:
          "通信が途切れました。履歴に課題ができていないか確認してから、もう一度試してください。",
      }));
      if ("error" in result) setError(result.error);
      else router.push(`/assignments/${result.id}`);
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div className="min-w-0 space-y-8">
        <fieldset>
          <legend className="mb-2 font-bold">生徒</legend>
          {students.length === 0 && <p>先に生徒を登録してください。</p>}
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {students.map((s) => (
              <label key={s.id} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={studentIds.includes(s.id)}
                  onChange={() => setStudentIds(toggle(studentIds, s.id))}
                />
                {s.name}
              </label>
            ))}
          </div>
        </fieldset>

        <section className="space-y-3">
          <h2 className="font-bold">問題</h2>
          <FilterFields problems={problems} value={filter} onChange={setFilter} />
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={hideIssued}
              onChange={(e) => setHideIssued(e.target.checked)}
            />
            選んだ生徒に出したことのある問題を隠す
          </label>
          <ul className="border-t border-black">
            {rows.length === 0 && <li className="py-6">該当する問題はありません。</li>}
            {rows.map((p) => (
              <li key={p.id} className="border-b border-neutral-300 py-2">
                <label className="flex items-baseline gap-2">
                  <input
                    type="checkbox"
                    checked={problemIds.includes(p.id)}
                    onChange={() => setProblemIds(toggle(problemIds, p.id))}
                  />
                  <span className="font-bold">{p.title}</span>
                  <span className="text-xs">
                    {p.subject} / {p.unit}
                    {p.difficulty && `　難易度${p.difficulty}`}
                  </span>
                </label>
                {issuedTo(p.id).map((i) => (
                  <p key={i.name} className="ml-6 text-xs">
                    <span className="border border-black px-1">出題済み</span> {i.name}　{i.date}
                  </p>
                ))}
                <details className="mt-1 ml-6">
                  <summary className="cursor-pointer text-xs">問題文を見る</summary>
                  <div className="mt-2 border border-neutral-400 p-4">
                    <Content markdown={p.body} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <form
        className="space-y-4 self-start border border-black p-4 lg:sticky lg:top-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="block">
          <span className="label">課題名（PDFの表題になります）</span>
          <input
            className="field"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="第1回　宿題"
            required
          />
        </label>
        <label className="block">
          <span className="label">提出期限（なくてもよい）</span>
          <input
            className="field"
            type="date"
            value={dueOn}
            onChange={(e) => setDueOn(e.target.value)}
          />
        </label>
        <div>
          <p className="label">選んだ問題（{problemIds.length}問）</p>
          {problemIds.length === 0 && <p>まだ選んでいません。</p>}
          <ol className="border-t border-neutral-300">
            {problemIds.map((id, i) => {
              const name = byId.get(id)?.title ?? "";
              return (
                <li key={id} className="flex items-center gap-1 border-b border-neutral-300 py-1.5">
                  <span className="min-w-0 flex-1">
                    第{i + 1}問　{name}
                  </span>
                  <button
                    type="button"
                    className="btn btn-small"
                    aria-label={`${name}を上へ`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-small"
                    aria-label={`${name}を下へ`}
                    disabled={i === problemIds.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="btn btn-small"
                    aria-label={`${name}を外す`}
                    onClick={() => setProblemIds(problemIds.filter((x) => x !== id))}
                  >
                    外す
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={onePerPage}
            onChange={(e) => setOnePerPage(e.target.checked)}
          />
          1問ごとにページを変える
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button
          className="btn btn-main w-full"
          disabled={pending || !title.trim() || studentIds.length === 0 || problemIds.length === 0}
        >
          {pending ? "PDFを作っています…" : "PDFを作る"}
        </button>
      </form>
    </div>
  );
}
