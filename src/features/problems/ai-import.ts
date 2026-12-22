import type { ProblemInput } from "./actions";
import { normalizeMath } from "@/components/content/math";
import { visualRules } from "@/features/visuals/rules";
import { DIFFICULTIES, difficultyName, parseDifficulty } from "./difficulty";
import { isPresetTag, unique } from "./filter";

/** 教師がプロンプトに足す指示 */
type Requests = {
  extra?: string;
  /** 解答の途中に、動かせる図（HTML）を入れてもらうか */
  visual?: boolean;
};
type Known = { units: { subject: string; unit: string }[]; tags: string[] } & Requests;
type Original = Pick<ProblemInput, "subject" | "unit" | "difficulty" | "body" | "solution">;

const WRITING_RULES = `- 数式はLaTeXで書く。文中の数式は $x^2$ のように $ で囲む。
- 別の行に置く数式は、$$ だけの行で上下をはさむ。
- 長い式は \\begin{aligned} … \\end{aligned} を使い、= や + の前で改行する。
- KaTeXで表示できる命令だけを使う。\\documentclass や \\usepackage、\\begin{document} は書かない。
- 小問は、行の先頭に「1. 」「2. 」と書く。紙面では (1)、(2) と表示される。
- 文の中でほかの小問を指すときは「(1) で求めた」のように書く。「1. で求めた」とは書かない。
- 小問の中の場合分けは、行の先頭に「(i) 」「(ii) 」と書く。(i) の前と、(i) から (ii) へ移る所には空行を入れる。
- 小問や場合分けの中で改行するときは、続きの行の先頭に、小問では空白3つ、場合分けでは空白6つを入れ、番号より左に出さない。
- 句点は「。」、読点は全角コンマの「，」を使う。
- 1つの段落に詰め込まず、話が変わる所で空行を入れて段落を分ける。
- 共通テストのような解答欄は $\\ans{ア}$ と書く。`;

const SOLUTION_RULES = `- 分かりやすく、厳密に、簡潔に書く。
- 分かりやすく: 初めに方針を1文で書き、式変形の理由を短く添える。小問ごとに「1. 」「2. 」と分ける。
- 厳密に: 定理や公式を使える条件、場合分け、等号が成り立つ場合、0で割らないことを省かない。
- 簡潔に: 同じ説明の繰り返し、前置き、明らかな計算の羅列を書かない。
- 図で示すと分かりやすいときだけ、図を入れる。
- 最後に検算し、答えが問題の条件に合うことを確かめてから出力する。`;

const FIGURE_RULES = `- 図は <svg viewBox="0 0 幅 高さ"> から </svg> までのSVGで、行の先頭から書く。\`\`\` では囲まない。
- 使えるのは line、path、polyline、polygon、circle、ellipse、rect、text、g、defs、marker だけ。style、class、外部の画像は使わない。
- 線は黒（stroke="black"）、塗りは fill="none" か薄い灰色にする。文字は text で書き、LaTeXは使わない。
- 図の横幅は viewBox で300前後、文字の大きさは font-size="12" にし、文字が線や枠と重ならないようにする。`;

const OUTPUT_FORMAT = `全体を1つのコードブロックに入れ、コードブロックの外には何も書かないでください。【 】の見出しは、この名前と順番のまま行の先頭に書いてください。

\`\`\`
【題名】内容が分かる短い名前
【科目】科目名
【単元】単元名
【難易度】${DIFFICULTIES.join("、")} のどれか1つ（左ほど易しい）
【タグ】解法や特徴を表す短い言葉を2つから4つ、「、」で区切る
【問題文】
問題文
【解答】
解答と解説
\`\`\``;

/** 自由に書いた指示を端末に残すときの名前 */
export const EXTRA_KEY = "ai-extra";

const VISUAL_SECTION = `
# 動かせる図
- 【解答】の中で、動かして見ると最も理解が深まる所に、HTMLで作った図を入れる。入れる場所や内容が「特別な指示」にあれば、それに従う。
- 図は、それを説明する文のすぐ下の行に、HTMLをそのまま書く。\`\`\` では囲まない。
- 値を変えられる量にはスライダーを付け、今の値を表示する。立体や曲面は3Dで描き、指やマウスで回せるようにする。
- 初めに表示する状態は、この問題の値と条件にする。どこを見て何を動かすと何が分かるかを、図の中に3文以内で書く。
${visualRules(true)}
`;

/** 自由に書いた指示。ほかの指示と食い違うときは、こちらに従ってもらう */
const requestSections = ({ extra = "", visual = false }: Requests) =>
  (visual ? VISUAL_SECTION : "") +
  (extra.trim()
    ? `
# 特別な指示
出力の形式と数式の書き方は変えずに、次の指示をほかの指示より優先してください。
${extra.trim()}
`
    : "");

/** 登録した画像は AI からは見えないので、図があることだけを伝える */
export const withoutImages = (text: string) =>
  text
    .replace(/!\[[^\]]*\]\(img:[^)]*\)/g, "（図）")
    .replace(/\[[^\]]*\]\(visual:[^)]*\)/g, "")
    .trim();

/** 自由な指示の例。基礎の理論から説明する解説 */
export const THEORY_FIRST = `【解答】は、問題の解き方だけでなく、基礎の理論を理解できるように書く。
順番は「## 理論」「## 図で見る」「## 問題の解説」とする。
- 理論: 使う定義と定理を述べ、なぜ成り立つかを高専生に分かる言葉で説明する。
- 図で見る: 理論の意味が分かる図をSVGで1つ描き、図のどこを見ればよいかを書く。
- 問題の解説: 上の理論のどこを使うかを示しながら解く。`;

/** 登録済みの科目、単元、タグ。教師が選ぶ用途と志望校は、AI に付けさせない */
function knownSection({ units, tags }: Known): string {
  const own = tags.filter((t) => !isPresetTag(t));
  const subjects = unique(units.map((u) => u.subject)).map(
    (s) =>
      `- ${s}: ${units
        .filter((u) => u.subject === s)
        .map((u) => u.unit)
        .join("、")}`,
  );
  return `# 科目、単元、タグ
${
  subjects.length > 0
    ? `次の中に合うものがあれば、同じ表記を使ってください。なければ新しく付けてください。
科目と単元:
${subjects.join("\n")}`
    : "科目は「数学」「物理」、単元は「微分」「力学」のような、短い名前にしてください。"
}${own.length > 0 ? `\nタグ: ${own.join("、")}` : ""}`;
}

/** ChatGPT や Claude に、問題の写真や文章と一緒に渡す指示文 */
export function buildPrompt(known: Known): string {
  return `これから渡す問題（写真または文章）を書き起こし、解答も付けて、下の形式で出力してください。

# 出力の形式
${OUTPUT_FORMAT}

${knownSection(known)}

# 問題文と解答の書き方
${WRITING_RULES}
- 問題文にある図は書き起こさず、図の位置に「（図）」と書く。
- 問題の番号や配点は書かない。

# 解答
- 解答も渡したときは、その内容を書き起こす。
- 渡していないときは、問題を解いて解答を作る。【解答】を空にしない。
${SOLUTION_RULES}

# 図の書き方
${FIGURE_RULES}

# 守ること
- 問題文と数値を変えない。読み取れない所は「［判読できません］」と書く。
${requestSections(known)}`;
}

/** 登録済みの問題に、解答だけを付けてもらう指示文 */
export function buildSolutionPrompt(body: string, requests: Requests = {}): string {
  return `次の問題を解いて、解答を下の形式で出力してください。

# 出力の形式
全体を1つのコードブロックに入れ、コードブロックの外には何も書かないでください。【解答】の見出しは行の先頭に書いてください。

\`\`\`
【解答】
解答と解説
\`\`\`

# 解答の書き方
${WRITING_RULES}
${SOLUTION_RULES}

# 図の書き方
${FIGURE_RULES}
${requestSections(requests)}
# 問題
${withoutImages(body)}
`;
}

/** 登録済みの問題と解答を手本に、類題を作ってもらう指示文 */
export function buildSimilarPrompt(original: Original, known: Known): string {
  const { subject, unit, difficulty, body, solution } = original;
  return `下の「元の問題」の類題を1問作り、解答も付けて、下の形式で出力してください。

# 類題の作り方
- 元の問題と同じ考え方と解法を練習できるようにする。
- 数値を変えるだけにせず、関数、設定、問い方のどれかも変える。
- 難しさ、小問の数と流れは元の問題に合わせる。
- 答えがきれいな形になる数値を選び、解けることを確かめる。

# 出力の形式
${OUTPUT_FORMAT}

${knownSection(known)}

# 問題文と解答の書き方
${WRITING_RULES}
- 問題文に図が必要なときは、SVGで描く。

# 解答
${solution.trim() ? "- 元の解答を手本にし、方針の立て方、式変形の細かさ、言い回し、構成をまねる。元の解答に誤りがあれば、まねせずに正しく書く。\n" : ""}${SOLUTION_RULES}

# 図の書き方
${FIGURE_RULES}
${requestSections(known)}
# 元の問題（科目: ${subject}、単元: ${unit}${difficulty ? `、難易度: ${difficultyName(difficulty)}` : ""}）
${withoutImages(body)}
${solution.trim() ? `\n# 元の解答\n${withoutImages(solution)}\n` : ""}`;
}

type Existing = Pick<
  ProblemInput,
  "title" | "subject" | "unit" | "difficulty" | "tags" | "body"
> & {
  number: number;
};

/** 今ある問題を渡し、それらと型の違う問題を作ってもらう指示文 */
export function buildVarietyPrompt(problems: Existing[], known: Known): string {
  return `下の「今ある問題」${problems.length}問を読み、これらと違う型の新しい問題を1問作り、解答も付けて、下の形式で出力してください。

# 新しい問題の作り方
- 初めに、今ある問題の題材、問い方、解法を整理し、まだ扱っていない型を選ぶ。整理した内容は出力しない。
- 今ある問題の数値や関数を変えただけの問題にしない。
- 科目と、大きな分野は今ある問題に合わせる。その中で、題材、問い方（計算、証明、図示、応用など）、使う定理のどれかを変える。
- 難易度は、今ある問題の難易度と内容を基準にして付ける。難易度の指定がなければ、今ある問題に少ない難易度を選ぶ。
- 答えがきれいな形になる数値を選び、解けることを確かめる。
- この後「次」と送られたら、今ある問題とも、それまでに作った問題とも違う型の問題を、同じ形式で1問作る。

# 出力の形式
${OUTPUT_FORMAT}

${knownSection(known)}

# 問題文と解答の書き方
${WRITING_RULES}
- 問題文に図が必要なときは、SVGで描く。

# 解答
${SOLUTION_RULES}

# 図の書き方
${FIGURE_RULES}
${requestSections(known)}
# 今ある問題
${problems
  .map(
    (p) => `## No.${p.number} ${p.title}
科目: ${p.subject}、単元: ${p.unit}、難易度: ${p.difficulty ? difficultyName(p.difficulty) : "なし"}${p.tags.length > 0 ? `、タグ: ${p.tags.join("、")}` : ""}
${withoutImages(p.body)}`,
  )
  .join("\n\n")}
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

/** AI の出力を読み取る。見出しが1つもなければ null */
export function parseAiOutput(text: string): Partial<ProblemInput> | null {
  const heading = new RegExp(`^[ \\t]*【(${Object.keys(FIELDS).join("|")})】`, "gm");
  // 図を囲む ``` は、全体を囲むコードブロックの終わりと紛らわしいので外す
  const plain = text
    .replace(/\r\n?/g, "\n")
    .replace(
      /^[ \t]*```[ \t]*(?:svg|xml|html)?[ \t]*\n([ \t]*<svg[\s>][^]*?<\/svg>)[ \t]*\n[ \t]*```[ \t]*$/gm,
      "$1",
    );
  const found = [...plain.matchAll(heading)];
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
      const level = parseDifficulty(content);
      if (level) result.difficulty = level;
    } else if (field === "tags") {
      result.tags = unique(content.split(/[,、，\n]/).map((t) => t.trim())).filter(Boolean);
    } else if (field === "body" || field === "solution") {
      result[field] = normalizeMath(content)
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    } else {
      result[field] = content.split("\n")[0].trim();
    }
  });
  return result;
}
