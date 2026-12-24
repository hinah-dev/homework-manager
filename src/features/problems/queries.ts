import "server-only";
import { currentUserId, fetchAll, type Supabase } from "@/lib/supabase/server";
import { isPresetTag, rankTags, SCHOOL_PREFIX, unique } from "./filter";
import { compareFields } from "./math-fields";
import type { ProblemSource } from "./source";

export type ProblemRow = ProblemSource & {
  id: string;
  number: number;
  subject: string;
  unit: string;
  title: string;
  body: string;
  /** 出題意図。PDFには載せない */
  intent: string;
  difficulty: number | null;
  tags: string[];
  trashed: boolean;
  /** 自分が作った問題か。ほかの先生の問題は、見て宿題に使うことだけができる */
  mine: boolean;
  shared: boolean;
  /** 作った先生の名前 */
  author: string;
  createdAt: string;
  updatedAt: string;
};

/** 番号順の、自分の問題とほかの先生が共有した問題。ゴミ箱の問題を含み、完全に消した問題は除く */
export async function listProblems(supabase: Supabase): Promise<ProblemRow[]> {
  const me = await currentUserId(supabase);
  const rows = await fetchAll((from, to) =>
    supabase
      .from("problems")
      .select(
        "id, number, title, body_md, intent, difficulty, tags, source_school, source_year, adapted, archived_at, created_at, updated_at, units (name, subjects (name)), owner_id, shared, teachers (full_name)",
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
    intent: r.intent,
    difficulty: r.difficulty,
    tags: r.tags,
    sourceSchool: r.source_school,
    sourceYear: r.source_year,
    adapted: r.adapted,
    trashed: r.archived_at !== null,
    mine: r.owner_id === me,
    shared: r.shared,
    author: r.teachers.full_name,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

/** 入力候補に出す、科目ごとの分野と、その分野の問題に付けたテクニック */
export async function listUnits(supabase: Supabase) {
  const rows = await fetchAll((from, to) =>
    supabase
      .from("units")
      .select("name, subjects (name), problems (tags)")
      .order("name")
      .range(from, to),
  );
  return rows
    .map((r) => ({
      subject: r.subjects.name,
      unit: r.name,
      tags: rankTags(r.problems).filter((t) => !isPresetTag(t)),
    }))
    .sort((a, b) => compareFields(a.subject, a.unit, b.unit));
}

/**
 * 入力候補に出す、これまでに付けたタグと担当科目。
 * 志望校は、問題と生徒のどちらに付けたものも、両方の候補に出す。
 */
export async function listCandidates(supabase: Supabase) {
  const [problems, students] = await Promise.all([
    fetchAll((from, to) => supabase.from("problems").select("tags").order("id").range(from, to)),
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
  };
}
