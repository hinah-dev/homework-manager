export type ProblemFilter = {
  q: string;
  subject: string;
  /** 選んだどれかに当てはまる問題を残す */
  genres: string[];
  difficulty: number | null;
  tags: string[];
  /** 自分の問題か、ほかの先生の問題だけにする */
  author: "" | "mine" | "others";
};

export const EMPTY_FILTER: ProblemFilter = {
  q: "",
  subject: "",
  genres: [],
  difficulty: null,
  tags: [],
  author: "",
};

type Filterable = {
  number: number;
  subject: string;
  genres: string[];
  title: string;
  body: string;
  intent: string;
  sourceSchool: string;
  sourceYear: number | null;
  difficulty: number | null;
  tags: string[];
  mine: boolean;
  author: string;
};

/** タグを複数選んだときは、すべて付いている問題だけを残す */
export function filterProblems<T extends Filterable>(problems: T[], filter: ProblemFilter): T[] {
  const words = filter.q.toLowerCase().split(/\s+/).filter(Boolean);
  return problems.filter((p) => {
    const text =
      `No.${p.number}\n${p.title}\n${p.sourceSchool} ${p.sourceYear ?? ""}\n${p.mine ? "" : p.author}\n${p.intent}\n${p.body}`.toLowerCase();
    return (
      words.every((w) => text.includes(w)) &&
      (!filter.author || p.mine === (filter.author === "mine")) &&
      (!filter.subject || p.subject === filter.subject) &&
      (filter.genres.length === 0 || filter.genres.some((g) => p.genres.includes(g))) &&
      (filter.difficulty === null || p.difficulty === filter.difficulty) &&
      filter.tags.every((t) => p.tags.includes(t))
    );
  });
}

export const unique = (values: string[]) => [...new Set(values)];

/** よく使う順に並べたタグ */
export function rankTags(problems: { tags: string[] }[]): string[] {
  const counts = new Map<string, number>();
  for (const tag of problems.flatMap((p) => p.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts]
    .sort(([a, m], [b, n]) => n - m || a.localeCompare(b, "ja"))
    .map(([tag]) => tag);
}

/** 初めから選べるタグ */
export const PURPOSE_TAGS = ["編入", "定期試験"];
/** 志望校もタグとして保存する。例: 「志望校：東京大学」 */
export const SCHOOL_PREFIX = "志望校：";

/** 学年もタグとして保存する。例: 「学年：3年」 */
const GRADE_PREFIX = "学年：";
export const GRADE_TAGS = [1, 2, 3, 4, 5].map((n) => `${GRADE_PREFIX}${n}年`);

/** 志望校と学年のタグから、頭に付けた種類の名前を外す */
export const tagLabel = (tag: string) => {
  const prefix = [SCHOOL_PREFIX, GRADE_PREFIX].find((p) => tag.startsWith(p)) ?? "";
  return tag.slice(prefix.length);
};

/** 教師が付けるタグ */
export const isPresetTag = (tag: string) =>
  [...PURPOSE_TAGS, ...GRADE_TAGS].includes(tag) || tag.startsWith(SCHOOL_PREFIX);

/** 用途、学年、志望校、そのほかに分ける */
export function groupTags(tags: string[]) {
  return {
    purposes: PURPOSE_TAGS.filter((t) => tags.includes(t)),
    grades: GRADE_TAGS.filter((t) => tags.includes(t)),
    schools: tags.filter((t) => t.startsWith(SCHOOL_PREFIX)),
    others: tags.filter((t) => !isPresetTag(t)),
  };
}
