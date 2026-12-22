import "server-only";
import { fetchAll, type Supabase } from "@/lib/supabase/server";
import { rankTags } from "./filter";

export type ProblemRow = {
  id: string;
  subject: string;
  unit: string;
  title: string;
  body: string;
  difficulty: number | null;
  tags: string[];
  archived: boolean;
  updatedAt: string;
};

/** 科目、単元、題名の順に並べた全問題 */
export async function listProblems(supabase: Supabase): Promise<ProblemRow[]> {
  const rows = await fetchAll((from, to) =>
    supabase
      .from("problems")
      .select(
        "id, title, body_md, difficulty, tags, archived_at, updated_at, units (name, subjects (name))",
      )
      .order("id")
      .range(from, to),
  );
  return rows
    .map((r) => ({
      id: r.id,
      subject: r.units.subjects.name,
      unit: r.units.name,
      title: r.title,
      body: r.body_md,
      difficulty: r.difficulty,
      tags: r.tags,
      archived: r.archived_at !== null,
      updatedAt: r.updated_at,
    }))
    .sort(
      (a, b) =>
        a.subject.localeCompare(b.subject, "ja") ||
        a.unit.localeCompare(b.unit, "ja") ||
        a.title.localeCompare(b.title, "ja", { numeric: true }),
    );
}

/** 入力候補に出す、科目ごとの単元 */
export async function listUnits(supabase: Supabase) {
  const rows = await fetchAll((from, to) =>
    supabase.from("units").select("name, subjects (name)").order("name").range(from, to),
  );
  return rows.map((r) => ({ subject: r.subjects.name, unit: r.name }));
}

/** 入力候補に出す、これまでに付けたタグ */
export async function listTags(supabase: Supabase) {
  return rankTags(
    await fetchAll((from, to) =>
      supabase.from("problems").select("tags").order("id").range(from, to),
    ),
  );
}
