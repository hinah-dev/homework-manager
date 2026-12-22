import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { ViewTabs } from "@/components/view-tabs";
import { unique } from "@/features/problems/filter";
import { listCandidates, listUnits } from "@/features/problems/queries";
import { purgeStudents } from "@/features/students/actions";
import { CourseBadge, COURSES, StudentTags } from "@/features/students/course";
import { StudentActions } from "@/features/students/student-actions";
import { StudentForm } from "@/features/students/student-form";
import { formatDate } from "@/lib/format";
import { createClient, fetchAll } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "生徒登録" };

type Props = { searchParams: Promise<{ view?: string }> };

const TABS = [
  { view: "active", label: "担当中" },
  { view: "ended", label: "担当終了" },
  { view: "trash", label: "ゴミ箱" },
] as const;

export default async function StudentsPage({ searchParams }: Props) {
  const { view } = await searchParams;
  const current = TABS.find((tab) => tab.view === view)?.view ?? "active";
  const supabase = await createClient();
  const [candidates, units, students] = await Promise.all([
    listCandidates(supabase),
    listUnits(supabase),
    fetchAll((from, to) =>
      supabase
        .from("students")
        .select(
          "id, display_name, course, teaching_subjects, weekly_lessons, tags, is_active, archived_at, assignment_students (assignments (created_at, archived_at))",
        )
        .order("display_name")
        .order("id")
        .range(from, to),
    ),
  ]);
  // コースごとにまとめる。コースを決めていない生徒は、気付けるように先頭に置く
  const order = (course: string | null) => COURSES.findIndex((c) => c.value === course);
  const sorted = students.toSorted((a, b) => order(a.course) - order(b.course));
  const rows = (view: string) =>
    sorted.filter((s) => (s.archived_at ? "trash" : s.is_active ? "active" : "ended") === view);
  return (
    <div className="space-y-5">
      <h1 className="title">生徒登録</h1>
      <section className="card space-y-4">
        <ViewTabs
          label="生徒の状態"
          path="/students"
          tabs={TABS.map((tab) => ({ ...tab, count: rows(tab.view).length }))}
          current={current}
        />
        {current === "trash" && rows("trash").length > 0 && (
          <ActionButton
            small
            danger
            icon="trash"
            label="ゴミ箱を空にする"
            confirmMessage={`ゴミ箱の生徒${rows("trash").length}人を完全に削除します。出した宿題、PDF、理解度の記録も消えます。元には戻せません。\n\n削除しますか？`}
            action={purgeStudents.bind(
              null,
              rows("trash").map((s) => s.id),
            )}
          />
        )}
        {rows(current).length === 0 ? (
          <p>生徒はいません。</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="list">
              <thead>
                <tr>
                  <th>名前</th>
                  <th>コース</th>
                  <th>担当科目</th>
                  <th>週のコマ数</th>
                  <th>志望校と目標</th>
                  <th>宿題の数</th>
                  <th>最後に出した日</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {rows(current).map((s) => {
                  const dates = s.assignment_students
                    .filter((a) => !a.assignments.archived_at)
                    .map((a) => a.assignments.created_at)
                    .sort();
                  const last = dates.at(-1);
                  return (
                    <tr key={s.id}>
                      <td>
                        <Link className="link" href={`/students/${s.id}`}>
                          {s.display_name}
                        </Link>
                      </td>
                      <td>
                        <CourseBadge course={s.course} />
                      </td>
                      <td>{s.teaching_subjects.join("、")}</td>
                      <td>{s.weekly_lessons}</td>
                      <td>
                        <StudentTags tags={s.tags} />
                      </td>
                      <td>{dates.length}</td>
                      <td className="whitespace-nowrap">{last && formatDate(last)}</td>
                      <td className="min-w-36">
                        <StudentActions
                          small
                          student={{
                            id: s.id,
                            name: s.display_name,
                            active: s.is_active,
                            trashed: s.archived_at !== null,
                          }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <details open={students.length === 0}>
          <summary className="cursor-pointer font-bold text-accent">生徒を登録する</summary>
          <div className="mt-4">
            <StudentForm
              candidates={{
                subjects: unique([...candidates.teachingSubjects, ...units.map((u) => u.subject)]),
                tags: candidates.studentTags,
              }}
            />
          </div>
        </details>
      </section>
    </div>
  );
}
