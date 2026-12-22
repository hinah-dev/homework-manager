import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { AssignmentTable } from "@/features/assignments/assignment-table";
import { listAssignments } from "@/features/assignments/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "宿題管理" };

type Props = { searchParams: Promise<{ closed?: string }> };

export default async function AssignmentsPage({ searchParams }: Props) {
  const showClosed = (await searchParams).closed !== undefined;
  const assignments = await listAssignments(await createClient());
  const count = (closed: boolean) => assignments.filter((a) => a.closed === closed).length;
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
        <nav aria-label="宿題の状態" className="flex gap-2">
          {[false, true].map((closed) => (
            <Link
              key={String(closed)}
              className="chip"
              href={closed ? "/assignments?closed" : "/assignments"}
              aria-current={closed === showClosed ? "page" : undefined}
            >
              {closed ? "取り扱い終了" : "取り扱い中"}（{count(closed)}）
            </Link>
          ))}
        </nav>
        <AssignmentTable assignments={assignments.filter((a) => a.closed === showClosed)} />
      </div>
    </div>
  );
}
