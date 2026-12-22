import "server-only";
import { fetchAll, type Supabase } from "@/lib/supabase/server";
import { rankTags, SCHOOL_PREFIX, schoolName, unique } from "./filter";
import type { ProblemSource } from "./source";

export type ProblemRow = ProblemSource & {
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
        "id, number, title, body_md, difficulty, tags, source_school, source_year, adapted, archived_at, created_at, updated_at, units (name, subjects (name))",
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
    sourceSchool: r.source_school,
    sourceYear: r.source_year,
    adapted: r.adapted,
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

/**
 * 入力候補に出す、これまでに付けたタグと参考元の学校。
 * 志望校は、問題と生徒のどちらに付けたものも、両方の候補に出す。
 */
export async function listCandidates(supabase: Supabase) {
  const [problems, students] = await Promise.all([
    fetchAll((from, to) =>
      supabase.from("problems").select("tags, source_school").order("id").range(from, to),
    ),
    fetchAll((from, to) =>
      supabase.from("students").select("tags, teaching_subjects").order("id").range(from, to),
    ),
  ]);
  const problemTags = rankTags(problems);
  const studentTags = rankTags(students);
  const isSchool = (tag: string) => tag.startsWith(SCHOOL_PREFIX);
  const schools = unique([...problemTags, ...studentTags].filter(isSchool));
  return {
    problemTags: [...schools, ...problemTags.filter((t) => !isSchool(t))],
    studentTags: [...schools, ...studentTags.filter((t) => !isSchool(t))],
    teachingSubjects: unique(students.flatMap((s) => s.teaching_subjects)),
    sourceSchools: unique([
      ...problems.map((p) => p.source_school).filter(Boolean),
      ...schools.map(schoolName),
    ]),
  };
}
