import { expect, test } from "vitest";
import { findFigurePlaceholder } from "@/components/content/figure-placeholder";
import { MATH_GENRES } from "@/features/problems/genres";
import { buildPrompt, buildSimilarPrompt, parseAiOutput } from "@/features/problems/ai-import";

test("AIの出力を、問題の各欄に分ける", () => {
  const output = String.raw`書き起こしました。
${"```"}
【題名】極値を求める
【科目】数学
【単元】微分
【難易度】応用
【タグ】増減表、合成関数, 増減表
【出題意図】増減表を正しく書けるか。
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
    genres: ["微分"],
    difficulty: 3,
    tags: ["増減表", "合成関数"],
    intent: "増減表を正しく書けるか。",
    body: "関数 $f(x)=x^2e^{-x}$ の極値を求めよ。\n\n1. $f'(x)$ を求めよ。",
    solution: "$$\n\\begin{aligned} a &= b \\\\[2pt] &= c \\end{aligned}\n$$",
  });
});

test("難易度は、名前でも前の形式の数でも読み取る", () => {
  const level = (text: string) => parseAiOutput(`【難易度】${text}`)?.difficulty;
  expect(["基礎", "普通", "難関", "最難関", "３"].map(level)).toEqual([1, 2, 4, 5, 3]);
  expect(level("不明")).toBeUndefined();
});

test("描き直せなかった図の場所を見つける", () => {
  expect(findFigurePlaceholder("前\n（図：回路の写真）\n後")).toBe("（図：回路の写真）");
  expect(findFigurePlaceholder("右の（図）を見よ。")).toBe("（図）");
  expect(findFigurePlaceholder("（図1）と（図形）")).toBeNull();
});

test("空の欄は取り込まず、形式が違えば null を返す", () => {
  expect(parseAiOutput("【題名】A\r\n【解答】\r\n")).toEqual({ title: "A" });
  expect(parseAiOutput("極値を求めよ。")).toBeNull();
});

test("プロンプトに、数学の10ジャンルと、登録済みのジャンルとテクニックを入れる", () => {
  const genres = [
    { subject: "数学", genre: "微分", tags: ["増減表", "編入", "計算", "志望校：東京大学"] },
    { subject: "数学", genre: "線形代数", tags: [] },
    { subject: "物理", genre: "力学", tags: ["摩擦"] },
  ];
  const prompt = buildPrompt({
    genres,
    extra: "理論から説明する",
  });
  expect(MATH_GENRES).toHaveLength(10);
  expect(prompt).toContain("- 数学\n  - 微分（増減表）\n  - 積分\n");
  expect(prompt).toContain(
    "  - 応用数学（ベクトル解析、フーリエ級数・フーリエ変換、ラプラス変換）\n  - 確率統計\n- 物理\n  - 力学（摩擦）",
  );
  expect(prompt).not.toContain("線形代数");
  expect(prompt).toMatch(/# 先生が書いたこと\n.*\n理論から説明する/);
});

test("解答を段落に分けさせ、頼んだときだけ動かせる図の指示を入れる", () => {
  const known = { genres: [] };
  const prompt = buildPrompt(known);
  expect(prompt).toContain("「【理論】」と「【解説】」の2つの段落に分ける");
  expect(prompt).not.toContain("動かせる図");
  expect(prompt).not.toContain("先生が書いたこと");
  expect(prompt).toContain("$\\boxed{x=1}$");
  const visual = buildPrompt({ ...known, visual: true, extra: "(1) に入れる" });
  expect(visual).toMatch(/# 動かせる図[^]*Three\.js[^]*# 先生が書いたこと[^]*\(1\) に入れる/);
});

test("解答の中の【理論】【解説】【解答】では、欄を分けない", () => {
  const solution = "【理論】\n定理\n【解説】\n計算\n【解答】\n$x=1$";
  expect(parseAiOutput(`【題名】A\n【解答】\n${solution}\n【タグ】置換`)).toEqual({
    title: "A",
    solution,
    tags: ["置換"],
  });
});

test("類題のプロンプトに元の問題と解答を入れ、画像は（図）にする", () => {
  const original = {
    subject: "数学",
    genres: ["微分", "積分"],
    difficulty: 3,
    body: "![図](img:0b6f1c1e-3c55-4a7e-9d50-3f5e0c1f2a3b.png) の面積を求めよ。",
    solution: "方針を述べる。",
    intent: "公式を選べるか",
  };
  const prompt = buildSimilarPrompt(original, { genres: [] });
  expect(prompt).toContain(
    "（科目: 数学、ジャンル: 微分、積分、難易度: 応用）\n（図） の面積を求めよ。",
  );
  expect(prompt).toContain("# 元の解答\n方針を述べる。");
  expect(prompt).toContain("# 出題意図\n公式を選べるか");
  expect(prompt).toContain("「（図）」は画像で、一緒に送る");
  expect(buildSimilarPrompt({ ...original, solution: "" }, { genres: [] })).not.toContain(
    "元の解答",
  );
});

test("図を ``` で囲んで返されても、途中で切らない", () => {
  const svg = '<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>';
  const output = `\`\`\`\n【解答】\n前\n\`\`\`svg\n${svg}\n\`\`\`\n後\n\`\`\`\n以上です。`;
  expect(parseAiOutput(output)).toEqual({ solution: `前\n${svg}\n後` });
});

test("新しい見出しの【ジャンル】と【テクニック】を読み、解答の中のコードを途中で切らない", () => {
  const code = "```python\nx = 1\n\nprint(x)\n```";
  for (const fence of ["```", "````"]) {
    const output = `${fence}\n【ジャンル】応用数学（ラプラス変換，ベクトル解析）、微分方程式\n【テクニック】計算、留数定理\n【解答】\n${code}\n最後の文。\n${fence}\n以上です。`;
    expect(parseAiOutput(output)).toEqual({
      genres: ["応用数学", "微分方程式"],
      tags: ["計算", "留数定理"],
      solution: `${code}\n最後の文。`,
    });
  }
  expect(parseAiOutput(`【解答】\n${code}`)).toEqual({ solution: code });
});
