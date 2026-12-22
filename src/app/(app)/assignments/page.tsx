import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { Icon } from "@/components/icon";
import { ViewTabs } from "@/components/view-tabs";
import { purgeAssignments } from "@/features/assignments/actions";
import { AssignmentTable } from "@/features/assignments/assignment-table";
import { listAssignments } from "@/features/assignments/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "宿題管理" };

type Props = { searchParams: Promise<{ view?: string }> };

const TABS = [
  { view: "open", label: "解説前" },
  { view: "closed", label: "解説済み" },
  { view: "trash", label: "ゴミ箱" },
] as const;

export default async function AssignmentsPage({ searchParams }: Props) {
  const { view } = await searchParams;
  const current = TABS.find((tab) => tab.view === view)?.view ?? "open";
  // ゴミ箱にいる生徒の宿題は、生徒を戻すまで出さない
  const assignments = (await listAssignments(await createClient())).filter(
    (a) => !a.studentTrashed,
  );
  const rows = (view: string) =>
    assignments.filter((a) => (a.trashed ? "trash" : a.closed ? "closed" : "open") === view);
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
        <ViewTabs
          label="宿題の状態"
          path="/assignments"
          tabs={TABS.map((tab) => ({ ...tab, count: rows(tab.view).length }))}
          current={current}
        />
        {current === "trash" && rows("trash").length > 0 && (
          <ActionButton
            small
            danger
            icon="trash"
            label="ゴミ箱を空にする"
            confirmMessage={`ゴミ箱の宿題${rows("trash").length}件を完全に削除します。PDFと理解度の記録も消えます。元には戻せません。\n問題は残ります。\n\n削除しますか？`}
            action={purgeAssignments.bind(
              null,
              rows("trash").map((a) => a.id),
            )}
          />
        )}
        <AssignmentTable assignments={rows(current)} />
      </div>
    </div>
  );
}
