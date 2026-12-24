import type { Metadata } from "next";
import { NewProblemButton } from "@/features/problems/new-problem-button";
import { ProblemList } from "@/features/problems/problem-list";
import { listProblems } from "@/features/problems/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "問題管理" };

export default async function ProblemsPage() {
  const problems = await listProblems(await createClient());
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="title">問題管理</h1>
        <NewProblemButton />
      </div>
      <ProblemList problems={problems} />
    </div>
  );
}
