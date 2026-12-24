import "server-only";
import { currentUserId, fetchAll, type Supabase } from "@/lib/supabase/server";
import { isPresetTag, rankTags, SCHOOL_PREFIX, unique } from "./filter";
import { compareGenres, type Genre } from "./genres";
import type { ProblemSource } from "./source";

export type ProblemRow = ProblemSource & {
  id: string;
  number: number;
  subject: string;
  genres: string[];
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

const COLUMNS =
  "id, number, title, body_md, intent, difficulty, tags, more_genres, source_school, source_year, adapted, archived_at, purged_at, created_at, updated_at, units (name, subjects (name)), owner_id, shared, teachers (full_name)";

const selectProblems = (supabase: Supabase) => supabase.from("problems").select(COLUMNS);
type Selected = NonNullable<Awaited<ReturnType<typeof selectProblems>>["data"]>[number];

const toRow = (r: Selected, me: string | null): ProblemRow => ({
  id: r.id,
  number: r.number,
  subject: r.units.subjects.name,
  genres: [r.units.name, ...r.more_genres],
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
});

/** 番号順の、自分の問題とほかの先生が共有した問題。ゴミ箱の問題を含み、完全に消した問題は除く */
export async function listProblems(supabase: Supabase): Promise<ProblemRow[]> {
  const me = await currentUserId(supabase);
  const rows = await fetchAll((from, to) =>
    selectProblems(supabase).is("purged_at", null).order("number").range(from, to),
  );
  return rows.map((r) => toRow(r, me));
}

/** 1問と、その解答。見られない問題は null */
export async function getProblem(supabase: Supabase, id: string) {
  const [me, problem, solution] = await Promise.all([
    currentUserId(supabase),
    selectProblems(supabase).eq("id", id).maybeSingle(),
    supabase.from("solutions").select("body_md").eq("problem_id", id).maybeSingle(),
  ]);
  if (problem.error) throw problem.error;
  if (solution.error) throw solution.error;
  if (!problem.data) return null;
  return {
    row: toRow(problem.data, me),
    solution: solution.data?.body_md ?? "",
    purgedAt: problem.data.purged_at,
  };
}

/** 入力候補に出す、科目ごとのジャンルと、そのジャンルの問題に付けたテクニック */
export async function listGenres(supabase: Supabase): Promise<Genre[]> {
  const units = await fetchAll((from, to) =>
    supabase
      .from("units")
      .select("name, subjects (name), problems (tags, more_genres)")
      .order("id")
      .range(from, to),
  );
  const found = new Map<
    string,
    { subject: string; genre: string; problems: { tags: string[] }[] }
  >();
  for (const unit of units) {
    const subject = unit.subjects.name;
    const add = (genre: string, problems: { tags: string[] }[]) => {
      const key = JSON.stringify([subject, genre]);
      found.set(key, {
        subject,
        genre,
        problems: [...(found.get(key)?.problems ?? []), ...problems],
      });
    };
    add(unit.name, unit.problems);
    for (const problem of unit.problems) problem.more_genres.forEach((g) => add(g, [problem]));
  }
  return [...found.values()]
    .map(({ problems, ...rest }) => ({
      ...rest,
      tags: rankTags(problems).filter((t) => !isPresetTag(t)),
    }))
    .sort((a, b) => compareGenres(a.subject, a.genre, b.genre));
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
