import { expect, test } from "vitest";
import { buildPrompt, buildSolutionPrompt, parseAiOutput } from "@/features/problems/ai-import";

test("AIの出力を、問題の各欄に分ける", () => {
  const output = String.raw`書き起こしました。
${"```"}
【題名】極値を求める
【科目】数学
【単元】微分
【難易度】３
【タグ】増減表、合成関数, 増減表
【問題文】
関数 \(f(x)=x^2e^{-x}\) の極値を求めよ。

1. $f'(x)$ を求めよ。
【解答】
\[
\begin{aligned} a &= b \\[2pt] &= c \end{aligned}
\]
${"```"}
ほかにもあれば送ってください。`;
  expect(parseAiOutput(output)).toEqual({
    title: "極値を求める",
    subject: "数学",
    unit: "微分",
    difficulty: 3,
    tags: ["増減表", "合成関数"],
    body: "関数 $f(x)=x^2e^{-x}$ の極値を求めよ。\n\n1. $f'(x)$ を求めよ。",
    solution: "$$\n\\begin{aligned} a &= b \\\\[2pt] &= c \\end{aligned}\n$$",
  });
});

test("空の欄は取り込まず、形式が違えば null を返す", () => {
  expect(parseAiOutput("【題名】A\r\n【解答】\r\n")).toEqual({ title: "A" });
  expect(parseAiOutput("極値を求めよ。")).toBeNull();
});

test("プロンプトに、登録済みの科目、単元、タグを入れる", () => {
  const units = [
    { subject: "数学", unit: "微分" },
    { subject: "数学", unit: "積分" },
  ];
  const prompt = buildPrompt({ units, tags: ["増減表"] });
  expect(prompt).toContain("- 数学: 微分、積分");
  expect(prompt).toContain("タグ: 増減表");
});

test("(1) で始まる行を小問にし、文中の (1) は残す", () => {
  expect(parseAiOutput("【解答】\n（1） $x=1$\n(2) (1) より $y=2$")).toEqual({
    solution: "1. $x=1$\n2. (1) より $y=2$",
  });
});

test("解答だけを作るプロンプトに、問題文を入れる", () => {
  const prompt = buildSolutionPrompt("$x^2=1$ を解け。");
  expect(prompt).toContain("# 問題\n$x^2=1$ を解け。");
  expect(prompt).not.toContain("【題名】");
});
