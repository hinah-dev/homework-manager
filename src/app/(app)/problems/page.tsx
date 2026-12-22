import type { Metadata } from "next";
import { NewProblemButton } from "@/features/problems/new-problem-button";
import { ProblemList } from "@/features/problems/problem-list";
import { listProblems } from "@/features/problems/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "問題管理" };

type Props = { searchParams: Promise<{ saved?: string | string[] }> };

export default async function ProblemsPage({ searchParams }: Props) {
  const [{ saved }, problems] = await Promise.all([
    searchParams,
    createClient().then(listProblems),
  ]);
  const savedTitle = problems.find((p) => p.id === saved)?.title;
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="title">問題管理</h1>
        <NewProblemButton />
      </div>
      {savedTitle && (
        <p role="status" className="text-accent">
          「{savedTitle}」を保存しました。
        </p>
      )}
      <ProblemList problems={problems} />
    </div>
  );
}
