import { expect, test } from "vitest";
import {
  buildPrompt,
  buildSimilarPrompt,
  buildSolutionPrompt,
  parseAiOutput,
} from "@/features/problems/ai-import";

test("AIの出力を、問題の各欄に分ける", () => {
  const output = String.raw`書き起こしました。
${"```"}
【題名】極値を求める
【科目】数学
【単元】微分
【難易度】応用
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

test("難易度は、名前でも前の形式の数でも読み取る", () => {
  const level = (text: string) => parseAiOutput(`【難易度】${text}`)?.difficulty;
  expect(["基礎", "普通", "難関", "最難関", "３"].map(level)).toEqual([1, 2, 4, 5, 3]);
  expect(level("不明")).toBeUndefined();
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
  const prompt = buildPrompt({
    units,
    tags: ["増減表", "編入", "志望校：東京大学"],
    extra: "理論から説明する",
  });
  expect(prompt).toContain("- 数学: 微分、積分");
  expect(prompt).toContain("タグ: 増減表\n");
  expect(prompt).toContain("優先してください。\n理論から説明する");
});

test("解答だけを作るプロンプトに、問題文を入れる", () => {
  const prompt = buildSolutionPrompt("$x^2=1$ を解け。");
  expect(prompt).toContain("# 問題\n$x^2=1$ を解け。");
  expect(prompt).not.toContain("【題名】");
  expect(prompt).not.toContain("動かせる図");
  const visual = buildSolutionPrompt("x", { visual: true, extra: "(1) に入れる" });
  expect(visual).toMatch(/# 動かせる図[^]*Three\.js[^]*# 特別な指示[^]*\(1\) に入れる/);
});

test("類題のプロンプトに元の問題と解答を入れ、画像は（図）にする", () => {
  const original = {
    subject: "数学",
    unit: "微分",
    difficulty: 3,
    body: "![図](img:0b6f1c1e-3c55-4a7e-9d50-3f5e0c1f2a3b.png) の面積を求めよ。",
    solution: "方針を述べる。",
  };
  const prompt = buildSimilarPrompt(original, { units: [], tags: [] });
  expect(prompt).toContain("（科目: 数学、単元: 微分、難易度: 応用）\n（図） の面積を求めよ。");
  expect(prompt).toContain("# 元の解答\n方針を述べる。");
  expect(buildSimilarPrompt({ ...original, solution: "" }, { units: [], tags: [] })).not.toContain(
    "元の解答",
  );
});

test("図を ``` で囲んで返されても、途中で切らない", () => {
  const svg = '<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>';
  const output = `\`\`\`\n【解答】\n前\n\`\`\`svg\n${svg}\n\`\`\`\n後\n\`\`\`\n以上です。`;
  expect(parseAiOutput(output)).toEqual({ solution: `前\n${svg}\n後` });
});
