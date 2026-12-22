import type { ProblemInput } from "./actions";
import { unique } from "./filter";

type Known = { units: { subject: string; unit: string }[]; tags: string[] };

/** ChatGPT や Claude に、問題の写真や文章と一緒に渡す指示文 */
export function buildPrompt({ units, tags }: Known): string {
  const subjects = unique(units.map((u) => u.subject)).map(
    (s) =>
      `- ${s}: ${units
        .filter((u) => u.subject === s)
        .map((u) => u.unit)
        .join("、")}`,
  );
  return `これから渡す問題（写真または文章）を書き起こし、下の形式で出力してください。

# 出力の形式
全体を1つのコードブロックに入れ、コードブロックの外には何も書かないでください。【 】の見出しは、この名前と順番のまま行の先頭に書いてください。

\`\`\`
【題名】内容が分かる短い名前
【科目】科目名
【単元】単元名
【難易度】1から5の整数（1が易しい、5が難しい）
【タグ】解法や特徴を表す短い言葉を2つから4つ、「、」で区切る
【問題文】
問題文
【解答】
解答と解説
\`\`\`

# 科目、単元、タグ
${
  subjects.length > 0
    ? `次の中に合うものがあれば、同じ表記を使ってください。なければ新しく付けてください。
科目と単元:
${subjects.join("\n")}`
    : "科目は「数学」「物理」、単元は「微分」「力学」のような、短い名前にしてください。"
}${tags.length > 0 ? `\nタグ: ${tags.join("、")}` : ""}

# 問題文と解答の書き方
- 数式はLaTeXで書く。文中の数式は $x^2$ のように $ で囲む。
- 別の行に置く数式は、$$ だけの行で上下をはさむ。
- 長い式は \\begin{aligned} … \\end{aligned} を使い、= や + の前で改行する。
- KaTeXで表示できる命令だけを使う。\\documentclass や \\usepackage、\\begin{document} は書かない。
- 小問は、行の先頭に「1. 」「2. 」と書く。(1) のような番号は自動で付く。
- 共通テストのような解答欄は $\\ans{ア}$ と書く。
- 図は書き起こさず、図の位置に「（図）」と書く。
- 問題の番号や配点は書かない。

# 守ること
- 問題文と数値を変えない。読み取れない所は「［判読できません］」と書く。
- 解答を渡していないときは、【解答】の下を空にする。
`;
}

const FIELDS = {
  題名: "title",
  科目: "subject",
  単元: "unit",
  難易度: "difficulty",
  タグ: "tags",
  問題文: "body",
  解答: "solution",
} as const;

/** \\( \\) や \\[ \\] で書かれた数式を、アプリの記法 ($ と $$) に直す */
const normalizeMath = (text: string) =>
  text
    .replace(/(?<!\\)\\\[([\s\S]*?)(?<!\\)\\\]/g, (_, tex: string) => `\n$$\n${tex.trim()}\n$$\n`)
    .replace(/(?<!\\)\\\(([\s\S]*?)(?<!\\)\\\)/g, (_, tex: string) => `$${tex.trim()}$`);

/** AI の出力を読み取る。見出しが1つもなければ null */
export function parseAiOutput(text: string): Partial<ProblemInput> | null {
  const heading = new RegExp(`^[ \\t]*【(${Object.keys(FIELDS).join("|")})】`, "gm");
  const found = [...text.replace(/\r\n?/g, "\n").matchAll(heading)];
  if (found.length === 0) return null;
  const source = found[0].input;
  const result: Partial<ProblemInput> = {};
  found.forEach((match, i) => {
    const content = source
      .slice(match.index + match[0].length, found[i + 1]?.index)
      // 全体を囲むコードブロックの終わり
      .replace(/\n```[ \t]*\n?[^]*$/, i === found.length - 1 ? "" : "$&")
      .trim();
    const field = FIELDS[match[1] as keyof typeof FIELDS];
    if (!content) return;
    if (field === "difficulty") {
      const n = Number(content.normalize("NFKC").match(/[1-5]/)?.[0]);
      if (n) result.difficulty = n;
    } else if (field === "tags") {
      result.tags = unique(content.split(/[,、，\n]/).map((t) => t.trim())).filter(Boolean);
    } else if (field === "body" || field === "solution") {
      result[field] = normalizeMath(content).trim();
    } else {
      result[field] = content.split("\n")[0].trim();
    }
  });
  return result;
}
