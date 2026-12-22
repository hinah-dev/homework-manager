import "server-only";
import { fetchAll, type Supabase } from "@/lib/supabase/server";
import { rankTags } from "./filter";

export type ProblemRow = {
  id: string;
  number: number;
  subject: string;
  unit: string;
  title: string;
  body: string;
  difficulty: number | null;
  tags: string[];
  trashed: boolean;
  createdAt: string;
  updatedAt: string;
};

/** 番号順の全問題。ゴミ箱の問題を含み、完全に消した問題は除く */
export async function listProblems(supabase: Supabase): Promise<ProblemRow[]> {
  const rows = await fetchAll((from, to) =>
    supabase
      .from("problems")
      .select(
        "id, number, title, body_md, difficulty, tags, archived_at, created_at, updated_at, units (name, subjects (name))",
      )
      .is("purged_at", null)
      .order("number")
      .range(from, to),
  );
  return rows.map((r) => ({
    id: r.id,
    number: r.number,
    subject: r.units.subjects.name,
    unit: r.units.name,
    title: r.title,
    body: r.body_md,
    difficulty: r.difficulty,
    tags: r.tags,
    trashed: r.archived_at !== null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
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
