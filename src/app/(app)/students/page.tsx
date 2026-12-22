import type { Metadata } from "next";
import Link from "next/link";
import { StudentForm } from "@/features/students/student-form";
import { formatDate } from "@/lib/format";
import { createClient, fetchAll } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "生徒" };

export default async function StudentsPage() {
  const supabase = await createClient();
  const students = await fetchAll((from, to) =>
    supabase
      .from("students")
      .select(
        "id, display_name, discord_name, is_active, assignment_students (assignments (created_at))",
      )
      .order("is_active", { ascending: false })
      .order("display_name")
      .order("id")
      .range(from, to),
  );
  return (
    <div className="space-y-8">
      <div className="space-y-5">
        <h1 className="title">生徒</h1>
        {students.length === 0 ? (
          <p>まだ登録されていません。</p>
        ) : (
          <table className="list">
            <thead>
              <tr>
                <th>名前</th>
                <th>Discord名</th>
                <th>課題の数</th>
                <th>最後に出した日</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => {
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
                    <td>{s.discord_name}</td>
                    <td>{dates.length}</td>
                    <td className="whitespace-nowrap">{last && formatDate(last)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      <section className="space-y-3">
        <h2 className="font-bold">生徒を登録する</h2>
        <StudentForm />
      </section>
    </div>
  );
}
