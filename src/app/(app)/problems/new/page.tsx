import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { newProblemUrl } from "@/features/problems/new-draft";
import { ProblemEditor } from "@/features/problems/problem-editor";
import { listCandidates, listUnits } from "@/features/problems/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "新しい問題" };

type Props = { searchParams: Promise<{ draft?: string | string[] }> };

export default async function NewProblemPage({ searchParams }: Props) {
  const { draft } = await searchParams;
  if (typeof draft !== "string" || !draft) redirect(newProblemUrl());
  const supabase = await createClient();
  const [units, candidates] = await Promise.all([listUnits(supabase), listCandidates(supabase)]);
  return (
    <div className="space-y-5">
      <BackLink href="/problems">問題の一覧</BackLink>
      <h1 className="title">新しい問題</h1>
      <ProblemEditor
        key={draft}
        draftName={draft}
        units={units}
        tags={candidates.problemTags}
        sourceSchools={candidates.sourceSchools}
      />
    </div>
  );
}
