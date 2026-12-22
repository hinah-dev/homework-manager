import { expect, test } from "vitest";
import { filterProblems } from "@/features/problems/filter";

const problems = [
  { subject: "数学", unit: "微分", title: "極値", body: "関数の Max を求めよ" },
  { subject: "物理", unit: "力学", title: "落下", body: "速さを求めよ" },
];
const titles = (filter: { subject?: string; unit?: string; q?: string }) =>
  filterProblems(problems, { subject: "", unit: "", q: "", ...filter }).map((p) => p.title);

test("科目、単元、キーワードで絞り込む", () => {
  expect(titles({})).toEqual(["極値", "落下"]);
  expect(titles({ subject: "数学" })).toEqual(["極値"]);
  expect(titles({ unit: "力学" })).toEqual(["落下"]);
  expect(titles({ q: "求めよ max" })).toEqual(["極値"]);
  expect(titles({ subject: "数学", q: "速さ" })).toEqual([]);
});
