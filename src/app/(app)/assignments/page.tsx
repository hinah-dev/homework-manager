import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { AssignmentTable } from "@/features/assignments/assignment-table";
import { listAssignments } from "@/features/assignments/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "宿題管理" };

export default async function AssignmentsPage() {
  const assignments = await listAssignments(await createClient());
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="title">宿題管理</h1>
        <Link className="btn btn-main" href="/assignments/new">
          <Icon name="plus" />
          宿題を作る
        </Link>
      </div>
      <div className="card space-y-3">
        <h2 className="card-title">これまでに出した宿題</h2>
        <AssignmentTable assignments={assignments} />
      </div>
    </div>
  );
}
