import type { Metadata } from "next";
import { BackLink } from "@/components/back-link";
import { ProblemEditor } from "@/features/problems/problem-editor";
import { listTags, listUnits } from "@/features/problems/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "新しい問題" };

export default async function NewProblemPage() {
  const supabase = await createClient();
  const [units, tags] = await Promise.all([listUnits(supabase), listTags(supabase)]);
  return (
    <div className="space-y-5">
      <BackLink href="/problems">問題の一覧</BackLink>
      <h1 className="title">新しい問題</h1>
      <ProblemEditor units={units} tags={tags} />
    </div>
  );
}
