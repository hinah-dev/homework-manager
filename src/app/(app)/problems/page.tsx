import type { Metadata } from "next";
import Link from "next/link";
import { ProblemList } from "@/features/problems/problem-list";
import { listProblems } from "@/features/problems/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "問題" };

export default async function ProblemsPage() {
  const problems = await listProblems(await createClient());
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="title">問題</h1>
        <Link className="btn btn-main" href="/problems/new">
          問題を作る
        </Link>
      </div>
      <ProblemList problems={problems} />
    </div>
  );
}
