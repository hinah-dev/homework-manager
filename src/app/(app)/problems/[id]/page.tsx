import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { Content } from "@/components/content/content";
import { ProblemBadges, ProblemIntent } from "@/features/problems/problem-badges";
import { DraftNotice } from "@/features/problems/draft-notice";
import { getProblem } from "@/features/problems/queries";
import { ShareButton } from "@/features/problems/share-button";
import { TrashButton } from "@/features/problems/trash-button";
import { formatDateTime, formatDay } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "問題のプレビュー" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string | string[] }>;
};

export default async function ProblemPage({ params, searchParams }: Props) {
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [problem, history] = await Promise.all([
    getProblem(supabase, id),
    supabase
      .from("assignment_problems")
      .select(
        "assignments (id, title, issued_on, archived_at, assignment_students (students (id, display_name)))",
      )
      .eq("problem_id", id),
  ]);
  if (history.error) throw history.error;
  if (!problem) notFound();
  const { row: p, solution, purgedAt } = problem;
  const issued = history.data
    .map((h) => h.assignments)
    .filter((a) => a.archived_at === null)
    .sort((a, b) => b.issued_on.localeCompare(a.issued_on));

  return (
    <div className="space-y-8">
      <div className="space-y-5">
        <BackLink href="/problems">問題の一覧</BackLink>
        {saved && (
          <p role="status" className="text-accent">
            「{p.title}」を保存しました。
          </p>
        )}
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div>
            <h1 className="title">
              <span className="mr-3 text-lg font-normal text-neutral-600">No.{p.number}</span>
              {p.title}
            </h1>
            <p className="hint">
              作成 {formatDateTime(p.createdAt)}　更新 {formatDateTime(p.updatedAt)}
            </p>
          </div>
          {p.mine && !purgedAt && (
            <div className="flex flex-wrap items-center gap-3">
              {!p.trashed && (
                <>
                  <ShareButton id={id} title={p.title} shared={p.shared} />
                  <TrashButton id={id} title={p.title} trashed={false} />
                </>
              )}
              <Link className="btn btn-main" href={`/problems/${id}/edit`}>
                編集する
              </Link>
            </div>
          )}
        </div>
        {purgedAt ? (
          <p className="notice">
            この問題は {formatDateTime(purgedAt)}{" "}
            に完全に削除しました。出したPDFは、下の宿題から開けます。
          </p>
        ) : (
          <>
            {p.mine && <DraftNotice id={id} />}
            {p.trashed && (
              <div role="status" className="notice">
                <span>この問題はゴミ箱に入っています。宿題を作る画面には出ません。</span>
                {p.mine && <TrashButton id={id} title={p.title} trashed />}
              </div>
            )}
            <section className="card space-y-3" aria-label="分類">
              <ProblemBadges all problem={p} />
              <ProblemIntent problem={p} />
              {!p.mine && (
                <p>ほかの先生が作った問題です。宿題に使えますが、直せるのは作った先生だけです。</p>
              )}
            </section>
            <section className="card space-y-4">
              <h2 className="card-title">問題文</h2>
              <Content markdown={p.body} />
            </section>
            <section className="card space-y-4">
              <h2 className="card-title">解答</h2>
              {solution.trim() ? (
                <Content markdown={solution} solution />
              ) : (
                <p>解答は登録されていません。</p>
              )}
            </section>
          </>
        )}
      </div>
      <section className="card space-y-3">
        <h2 className="card-title">この問題を出した記録</h2>
        {issued.length === 0 ? (
          <p>まだ出していません。</p>
        ) : (
          <table className="list">
            <thead>
              <tr>
                <th>出題日</th>
                <th>宿題</th>
                <th>生徒</th>
              </tr>
            </thead>
            <tbody>
              {issued.map((a) => (
                <tr key={a.id}>
                  <td className="whitespace-nowrap">{formatDay(a.issued_on)}</td>
                  <td>
                    <Link className="link" href={`/assignments/${a.id}`}>
                      {a.title}
                    </Link>
                  </td>
                  <td>{a.assignment_students.map((s) => s.students.display_name).join("、")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
