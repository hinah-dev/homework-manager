import type { Metadata } from "next";
import { AssignmentTable } from "@/features/assignments/assignment-table";
import { listAssignments } from "@/features/assignments/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "履歴" };

export default async function AssignmentsPage() {
  const assignments = await listAssignments(await createClient());
  return (
    <div className="space-y-5">
      <h1 className="title">履歴</h1>
      <div className="card">
        <AssignmentTable assignments={assignments} />
      </div>
    </div>
  );
}
