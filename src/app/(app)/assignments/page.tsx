import type { Metadata } from "next";
import { AssignmentBoard } from "@/features/assignments/assignment-board";
import { listAssignments } from "@/features/assignments/queries";
import { getProfile } from "@/features/settings/queries";
import { createClient, fetchAll } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "宿題管理" };

export default async function AssignmentsPage() {
  const supabase = await createClient();
  const [assignments, students, profile] = await Promise.all([
    listAssignments(supabase),
    fetchAll((from, to) =>
      supabase
        .from("students")
        .select("id, display_name, is_active")
        .is("archived_at", null)
        .order("is_active", { ascending: false })
        .order("display_name")
        .order("id")
        .range(from, to),
    ),
    getProfile(supabase),
  ]);
  return (
    <AssignmentBoard
      // ゴミ箱にいる生徒の宿題は、生徒を戻すまで出さない
      assignments={assignments.filter((a) => !a.studentTrashed)}
      messageNote={profile.messageNote}
      students={students.map((s) => ({ id: s.id, name: s.display_name, active: s.is_active }))}
    />
  );
}
