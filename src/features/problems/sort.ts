import { compareFields } from "./math-fields";
import type { ProblemRow } from "./queries";

export const SORT_KEYS = {
  number: "番号",
  createdAt: "作成日",
  updatedAt: "更新日",
  title: "題名",
  subject: "科目と分野",
  difficulty: "難易度",
} as const;

export type SortKey = keyof typeof SORT_KEYS;
export type Sort = { key: SortKey; descending: boolean };

type Sortable = Pick<
  ProblemRow,
  "number" | "createdAt" | "updatedAt" | "title" | "subject" | "unit" | "difficulty"
>;

const text = (a: string, b: string) => a.localeCompare(b, "ja", { numeric: true });

/** 同じ順位の問題は番号順。難易度のない問題は、どちらの向きでも最後に置く */
export function sortProblems<T extends Sortable>(problems: T[], { key, descending }: Sort): T[] {
  const compare = (a: T, b: T) => {
    if (key === "title") return text(a.title, b.title);
    if (key === "subject")
      return text(a.subject, b.subject) || compareFields(a.subject, a.unit, b.unit);
    if (key === "number") return a.number - b.number;
    if (key === "difficulty") return (a.difficulty ?? 0) - (b.difficulty ?? 0);
    return Date.parse(a[key]) - Date.parse(b[key]);
  };
  return problems.toSorted((a, b) => {
    if (key === "difficulty" && (a.difficulty === null) !== (b.difficulty === null)) {
      return a.difficulty === null ? 1 : -1;
    }
    return (descending ? -compare(a, b) : compare(a, b)) || a.number - b.number;
  });
}
