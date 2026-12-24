import { expect, test } from "vitest";
import {
  EMPTY_FILTER,
  filterProblems,
  groupTags,
  rankTags,
  type ProblemFilter,
} from "@/features/problems/filter";
import { compareGenres } from "@/features/problems/genres";
import { sourceLabel } from "@/features/problems/source";
import { sortProblems, type SortKey } from "@/features/problems/sort";

const problems = [
  {
    number: 1,
    sourceSchool: "",
    sourceYear: null,
    subject: "数学",
    genres: ["微分", "積分"],
    title: "極値",
    body: "関数の Max を求めよ",
    intent: "符号の変化を見る",
    ...{ mine: true, author: "花子" },
    difficulty: 3,
    tags: ["増減表", "頻出"],
  },
  {
    number: 2,
    sourceSchool: "",
    sourceYear: null,
    subject: "物理",
    genres: ["力学"],
    title: "落下",
    body: "速さを求めよ",
    intent: "",
    ...{ mine: false, author: "太郎" },
    difficulty: null,
    tags: ["頻出"],
  },
];
const titles = (filter: Partial<ProblemFilter>) =>
  filterProblems(problems, { ...EMPTY_FILTER, ...filter }).map((p) => p.title);

test("キーワード、科目、ジャンル、難易度、タグで絞り込む", () => {
  expect(titles({})).toEqual(["極値", "落下"]);
  expect(titles({ subject: "数学" })).toEqual(["極値"]);
  expect(titles({ genres: ["力学"] })).toEqual(["落下"]);
  expect(titles({ genres: ["積分"] })).toEqual(["極値"]);
  expect(titles({ genres: ["積分", "力学"] })).toEqual(["極値", "落下"]);
  expect(titles({ q: "求めよ max" })).toEqual(["極値"]);
  expect(titles({ q: "符号" })).toEqual(["極値"]);
  expect(titles({ q: "太郎" })).toEqual(["落下"]);
  expect(titles({ author: "mine" })).toEqual(["極値"]);
  expect(titles({ author: "others" })).toEqual(["落下"]);
  expect(titles({ subject: "数学", q: "速さ" })).toEqual([]);
  expect(titles({ difficulty: 3 })).toEqual(["極値"]);
  expect(titles({ tags: ["頻出"] })).toEqual(["極値", "落下"]);
  expect(titles({ tags: ["頻出", "増減表"] })).toEqual(["極値"]);
});

test("よく使うタグから並べる", () => {
  expect(rankTags(problems)).toEqual(["頻出", "増減表"]);
});

test("志望校と用途を、そのほかのタグと分ける", () => {
  const { purposes, grades, schools, others } = groupTags([
    ...["頻出", "学年：3年", "編入", "志望校：東京大学"],
  ]);
  expect(purposes).toEqual(["編入"]);
  expect(grades).toEqual(["学年：3年"]);
  expect(schools).toEqual(["志望校：東京大学"]);
  expect(others).toEqual(["頻出"]);
});

test("昇順と降順に並べ、難易度のない問題は最後に置く", () => {
  const row = (number: number, day: number, difficulty: number | null) => ({
    number,
    createdAt: `2026-12-${day}T00:00:00Z`,
    updatedAt: "2026-12-22T00:00:00Z",
    title: `問${number}`,
    subject: "数学",
    genres: ["微分"],
    difficulty,
  });
  const rows = [row(2, 20, null), row(10, 21, 1), row(1, 22, 3)];
  const order = (key: SortKey, descending: boolean) =>
    sortProblems(rows, { key, descending }).map((p) => p.number);
  expect(order("number", false)).toEqual([1, 2, 10]);
  expect(order("title", true)).toEqual([10, 2, 1]);
  expect(order("createdAt", true)).toEqual([1, 10, 2]);
  expect(order("difficulty", false)).toEqual([10, 1, 2]);
  expect(order("difficulty", true)).toEqual([1, 10, 2]);
});

test("参考元の書き方", () => {
  const label = (sourceSchool: string, sourceYear: number | null, adapted: boolean) =>
    sourceLabel({ sourceSchool, sourceYear, adapted });
  expect(label("東大", 2026, false)).toBe("東大 2026年 参考");
  expect(label(" 東大 ", null, true)).toBe("東大 改");
  expect(label("", 2026, true)).toBe("");
});

test("数学のジャンルは決めた順に並べ、ほかはその後に置く", () => {
  const sorted = ["線形代数", "確率統計", "微分", "行列・行列式・行列の固有値"].sort((a, b) =>
    compareGenres("数学", a, b),
  );
  expect(sorted).toEqual(["微分", "行列・行列式・行列の固有値", "確率統計", "線形代数"]);
});
