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
