import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { Content } from "@/components/content/content";
import { ProblemBadges } from "@/features/problems/problem-badges";
import { ProblemEditor } from "@/features/problems/problem-editor";
import { listCandidates, listProblems, listUnits } from "@/features/problems/queries";
import { formatDateTime, formatDay } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "問題の編集" };

export default async function ProblemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [problem, history, units, candidates, problems] = await Promise.all([
    supabase
      .from("problems")
      .select("*, units (name, subjects (name)), solutions (body_md)")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("assignment_problems")
      .select(
        "assignments (id, title, issued_on, archived_at, assignment_students (students (id, display_name)))",
      )
      .eq("problem_id", id),
    listUnits(supabase),
    listCandidates(supabase),
    listProblems(supabase),
  ]);
  if (problem.error) throw problem.error;
  if (history.error) throw history.error;
  if (!problem.data) notFound();
  const p = problem.data;
  const row = problems.find((x) => x.id === id);
  const issued = history.data
    .map((h) => h.assignments)
    .filter((a) => a.archived_at === null)
    .sort((a, b) => b.issued_on.localeCompare(a.issued_on));

  return (
    <div className="space-y-8">
      <div className="space-y-5">
        <BackLink href="/problems">問題の一覧</BackLink>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h1 className="title">
            <span className="mr-3 text-lg font-normal text-neutral-600">No.{p.number}</span>
            {p.purged_at || !row?.mine ? p.title : "問題の編集"}
          </h1>
          <p className="hint">
            作成 {formatDateTime(p.created_at)}　更新 {formatDateTime(p.updated_at)}
          </p>
        </div>
        {p.purged_at ? (
          <p className="notice">
            この問題は {formatDateTime(p.purged_at)}{" "}
            に完全に削除しました。出したPDFは、下の宿題から開けます。
          </p>
        ) : row && !row.mine ? (
          <>
            <section className="card space-y-3">
              <ProblemBadges problem={row} />
              <p>ほかの先生が作った問題です。宿題に使えますが、直せるのは作った先生だけです。</p>
            </section>
            <section className="card space-y-4">
              <h2 className="card-title">問題文</h2>
              <Content markdown={p.body_md} />
            </section>
            <section className="card space-y-4">
              <h2 className="card-title">解答</h2>
              <Content markdown={p.solutions?.body_md ?? ""} solution />
            </section>
          </>
        ) : (
          <ProblemEditor
            key={id}
            id={id}
            trashed={p.archived_at !== null}
            shared={p.shared}
            units={units}
            tags={candidates.problemTags}
            initial={{
              subject: p.units.subjects.name,
              unit: p.units.name,
              title: p.title,
              body: p.body_md,
              solution: p.solutions?.body_md ?? "",
              intent: p.intent,
              difficulty: p.difficulty,
              tags: p.tags,
              sourceSchool: p.source_school,
              sourceYear: p.source_year,
              adapted: p.adapted,
            }}
          />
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
