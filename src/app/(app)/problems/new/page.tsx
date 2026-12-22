import type { Metadata } from "next";
import { ProblemEditor } from "@/features/problems/problem-editor";
import { listTags, listUnits } from "@/features/problems/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "問題を作る" };

export default async function NewProblemPage() {
  const supabase = await createClient();
  const [units, tags] = await Promise.all([listUnits(supabase), listTags(supabase)]);
  return (
    <div className="space-y-5">
      <h1 className="title">問題を作る</h1>
      <ProblemEditor units={units} tags={tags} />
    </div>
  );
}
