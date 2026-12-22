import type { Metadata } from "next";
import Link from "next/link";
import { CourseBadge, COURSES } from "@/features/students/course";
import { StudentForm } from "@/features/students/student-form";
import { formatDate } from "@/lib/format";
import { createClient, fetchAll } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "生徒登録" };

export default async function StudentsPage() {
  const supabase = await createClient();
  const students = await fetchAll((from, to) =>
    supabase
      .from("students")
      .select(
        "id, display_name, discord_name, course, is_active, assignment_students (assignments (created_at))",
      )
      .order("is_active", { ascending: false })
      .order("display_name")
      .order("id")
      .range(from, to),
  );
  // 指導中の生徒を、コースごとにまとめる。コースを決めていない生徒は、気付けるように先頭に置く
  const order = (course: string | null) => COURSES.findIndex((c) => c.value === course);
  const sorted = students.toSorted(
    (a, b) => Number(b.is_active) - Number(a.is_active) || order(a.course) - order(b.course),
  );
  return (
    <div className="max-w-4xl space-y-5">
      <h1 className="title">生徒登録</h1>
      <section className="card space-y-4">
        <h2 className="card-title">生徒</h2>
        {students.length === 0 ? (
          <p>まだ登録されていません。</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="list">
              <thead>
                <tr>
                  <th>名前</th>
                  <th>コース</th>
                  <th>Discord名</th>
                  <th>宿題の数</th>
                  <th>最後に出した日</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((s) => {
                  const dates = s.assignment_students.map((a) => a.assignments.created_at).sort();
                  const last = dates.at(-1);
                  return (
                    <tr key={s.id} className={s.is_active ? "" : "text-neutral-500"}>
                      <td>
                        <Link className="link" href={`/students/${s.id}`}>
                          {s.display_name}
                        </Link>
                        {!s.is_active && "（指導終了）"}
                      </td>
                      <td>
                        <CourseBadge course={s.course} />
                      </td>
                      <td>{s.discord_name}</td>
                      <td>{dates.length}</td>
                      <td className="whitespace-nowrap">{last && formatDate(last)}</td>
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
            <StudentForm />
          </div>
        </details>
      </section>
    </div>
  );
}
