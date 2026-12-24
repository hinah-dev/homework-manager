import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { ProblemEditor } from "@/features/problems/problem-editor";
import { getProblem, listCandidates, listGenres } from "@/features/problems/queries";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "問題の編集" };

export default async function EditProblemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const [problem, genres, candidates] = await Promise.all([
    getProblem(supabase, id),
    listGenres(supabase),
    listCandidates(supabase),
  ]);
  if (!problem) notFound();
  const { row, solution, purgedAt } = problem;
  if (!row.mine || purgedAt) redirect(`/problems/${id}`);
  return (
    <div className="space-y-5">
      <BackLink href={`/problems/${id}`}>問題のプレビュー</BackLink>
      <h1 className="title">
        <span className="mr-3 text-lg font-normal text-neutral-600">No.{row.number}</span>
        問題の編集
      </h1>
      <ProblemEditor
        key={id}
        id={id}
        trashed={row.trashed}
        shared={row.shared}
        genres={genres}
        tags={candidates.problemTags}
        initial={{
          subject: row.subject,
          genres: row.genres,
          title: row.title,
          body: row.body,
          solution,
          intent: row.intent,
          difficulty: row.difficulty,
          tags: row.tags,
          sourceSchool: row.sourceSchool,
          sourceYear: row.sourceYear,
          adapted: row.adapted,
        }}
      />
    </div>
  );
}
