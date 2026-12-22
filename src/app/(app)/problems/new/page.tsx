import type { Metadata } from "next";
import { ProblemEditor } from "@/features/problems/problem-editor";
import { listUnits } from "@/features/problems/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "問題を作る" };

export default async function NewProblemPage() {
  const units = await listUnits(await createClient());
  return (
    <div className="space-y-5">
      <h1 className="title">問題を作る</h1>
      <ProblemEditor units={units} />
    </div>
  );
}
