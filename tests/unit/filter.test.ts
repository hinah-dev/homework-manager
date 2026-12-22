import { expect, test } from "vitest";
import {
  EMPTY_FILTER,
  filterProblems,
  groupTags,
  rankTags,
  type ProblemFilter,
} from "@/features/problems/filter";

const problems = [
  {
    subject: "数学",
    unit: "微分",
    title: "極値",
    body: "関数の Max を求めよ",
    difficulty: 3,
    tags: ["増減表", "頻出"],
  },
  {
    subject: "物理",
    unit: "力学",
    title: "落下",
    body: "速さを求めよ",
    difficulty: null,
    tags: ["頻出"],
  },
];
const titles = (filter: Partial<ProblemFilter>) =>
  filterProblems(problems, { ...EMPTY_FILTER, ...filter }).map((p) => p.title);

test("キーワード、科目、単元、難易度、タグで絞り込む", () => {
  expect(titles({})).toEqual(["極値", "落下"]);
  expect(titles({ subject: "数学" })).toEqual(["極値"]);
  expect(titles({ unit: "力学" })).toEqual(["落下"]);
  expect(titles({ q: "求めよ max" })).toEqual(["極値"]);
  expect(titles({ subject: "数学", q: "速さ" })).toEqual([]);
  expect(titles({ difficulty: 3 })).toEqual(["極値"]);
  expect(titles({ tags: ["頻出"] })).toEqual(["極値", "落下"]);
  expect(titles({ tags: ["頻出", "増減表"] })).toEqual(["極値"]);
});

test("よく使うタグから並べる", () => {
  expect(rankTags(problems)).toEqual(["頻出", "増減表"]);
});

test("志望校を足すと、志望校レベルの候補に加わる", () => {
  const { purposes, levels, others } = groupTags(["頻出", "編入", "志望校：〇〇大"]);
  expect(purposes).toEqual(["編入", "定期試験"]);
  expect(levels.at(-1)).toBe("志望校：〇〇大");
  expect(others).toEqual(["頻出"]);
});
