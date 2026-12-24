import { describe, expect, test } from "vitest";
import { renderWithQuestions } from "@/components/content/with-questions";

/** 問題文の枠を ［］ にして、文字だけを並べる */
const outline = (body: string, solution: string) =>
  renderWithQuestions(body, solution, {})
    .replace(/<div class="question">([^]*?)<\/div>/g, "［$1］")
    .replace(/<ol start="(\d+)">/g, "($1)")
    .replace(/<ol>/g, "(1)")
    .replace(/<[^>]*>|\s/g, "");

describe("問題文を入れた解答", () => {
  test("小問ごとに、問題と解答を並べる", () => {
    expect(
      outline(
        "説明\n\n1. 問一\n2. 問二\n\nただし書き",
        "【理論】\n1. 理論甲\n2. 理論乙\n\n【解説】\n準備\n\n1. 答一\n2. 答二\n\n【別解】\n別の方法",
      ),
    ).toBe(
      "［説明ただし書き］【理論】(1)理論甲理論乙【解説】準備［(1)問一］(1)答一［(2)問二］(2)答二【別解】別の方法",
    );
  });

  test("解答のリストが途中で切れても、番号が続いていれば並べる", () => {
    expect(outline("(1) 問一\n(2) 問二", "(1) 答一\n\n続き\n\n(2) 答二")).toBe(
      "［(1)問一］(1)答一続き［(2)問二］(2)答二",
    );
  });

  test("小問の数が合わないときや小問がないときは、問題文を解答の前に置く", () => {
    expect(outline("1. 問一\n2. 問二", "まとめて解く")).toBe("［(1)問一問二］まとめて解く");
    expect(outline("問", "1. 手順一\n2. 手順二")).toBe("［問］(1)手順一手順二");
    expect(outline("", "答")).toBe("答");
  });
});
