export type ProblemFilter = {
  q: string;
  subject: string;
  unit: string;
  difficulty: number | null;
  tags: string[];
};

export const EMPTY_FILTER: ProblemFilter = {
  q: "",
  subject: "",
  unit: "",
  difficulty: null,
  tags: [],
};

type Filterable = {
  subject: string;
  unit: string;
  title: string;
  body: string;
  difficulty: number | null;
  tags: string[];
};

/** タグを複数選んだときは、すべて付いている問題だけを残す */
export function filterProblems<T extends Filterable>(problems: T[], filter: ProblemFilter): T[] {
  const words = filter.q.toLowerCase().split(/\s+/).filter(Boolean);
  return problems.filter((p) => {
    const text = `${p.title}\n${p.body}`.toLowerCase();
    return (
      words.every((w) => text.includes(w)) &&
      (!filter.subject || p.subject === filter.subject) &&
      (!filter.unit || p.unit === filter.unit) &&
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
export const LEVEL_PREFIX = "志望校：";
const LEVEL_TAGS = ["基礎", "標準", "難関", "最難関"].map((level) => LEVEL_PREFIX + level);

export const isPresetTag = (tag: string) =>
  PURPOSE_TAGS.includes(tag) || tag.startsWith(LEVEL_PREFIX);

/** 用途、志望校レベル、そのほかに分ける。「志望校：〇〇大」のように足したものもレベルに入る */
export function groupTags(tags: string[]) {
  return {
    purposes: PURPOSE_TAGS,
    levels: unique([...LEVEL_TAGS, ...tags.filter((t) => t.startsWith(LEVEL_PREFIX))]),
    others: tags.filter((t) => !isPresetTag(t)),
  };
}
