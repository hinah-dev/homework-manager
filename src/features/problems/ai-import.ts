import type { ProblemInput } from "./actions";
import { normalizeMath } from "@/components/content/math";
import { visualRules } from "@/features/visuals/rules";
import { DIFFICULTIES, difficultyName, parseDifficulty } from "./difficulty";
import { isPresetTag, unique } from "./filter";
import { APPLIED_MATH, APPLIED_TOPICS, KIND_TAGS, MATH, MATH_GENRES, type Genre } from "./genres";

/** 教師がプロンプトに足す指示 */
type Requests = {
  extra?: string;
  /** 解答の途中に、動かせる図（HTML）を入れてもらうか */
  visual?: boolean;
};
type Known = { genres: Genre[] } & Requests;
type Original = Pick<
  ProblemInput,
  "subject" | "genres" | "difficulty" | "intent" | "body" | "solution"
>;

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
- 共通テストのような解答欄は $\\ans{ア}$ と書く。
- プログラムのコードは、\`\`\`python のように言語の名前を付けたコードブロックで書く。行番号は自動で付くので書かない。文中の変数名や関数名は \`count\` のように \` で囲む。`;

const SOLUTION_RULES = `- 「【理論】」と「【解説】」の2つの段落に分ける。見出しはこの形のまま、それだけの行に書く。ほかの段落が要るときも「【別解】」のように同じ形の見出しを付ける。
- 【理論】には、この問題で使う定義、定理、公式と、それが成り立つ理由や意味を書く。【解説】には、この問題の解き方と答えを書く。
- 見出しの間には線が自動で入るので、「---」は書かない。「【解答】」の見出しは、段落には使わない。
- 分かりやすく、厳密に、簡潔に書く。
- 分かりやすく: 【解説】の初めに方針を1文で書き、式変形の理由を短く添える。小問ごとに「1. 」「2. 」と分ける。
- 厳密に: 定理や公式を使える条件、場合分け、等号が成り立つ場合、0で割らないことを省かない。
- 簡潔に: 同じ説明の繰り返し、前置き、明らかな計算の羅列を書かない。
- 小問ごとの最後の答えは、$\\boxed{x=1}$ のように \\boxed で囲む。枠に入れるのは答えの式だけにし、途中の式は囲まない。証明のように答えの式がない問題では使わない。
- 図で示すと分かりやすいときだけ、図を入れる。
- 最後に検算し、答えが問題の条件に合うことを確かめてから出力する。`;

const FIGURE_RULES = `- 図は <svg viewBox="0 0 幅 高さ"> から </svg> までのSVGで、行の先頭から書く。\`\`\` では囲まない。
- 使えるのは line、path、polyline、polygon、circle、ellipse、rect、text、g、defs、marker だけ。style、class、外部の画像は使わない。
- 線は黒（stroke="black"）、塗りは fill="none" か薄い灰色にする。文字は text で書き、LaTeXは使わない。
- 図の横幅は viewBox で300前後、文字の大きさは font-size="12" にし、文字が線や枠と重ならないようにする。`;

const OUTPUT_FORMAT = `全体を、4つの \` で囲んだ1つのコードブロックに入れ、コードブロックの外には何も書かないでください。【 】の見出しは、この名前と順番のまま行の先頭に書いてください。

\`\`\`\`
【題名】解法か題材の名前だけの、できるだけ短い題名。例: 置換積分
【科目】科目名
【ジャンル】下の「科目、ジャンル、テクニック」から、当てはまるものを「、」で区切って書く。主なものを初めに書く
【難易度】${DIFFICULTIES.join("、")} のどれか1つ（左ほど易しい）
【テクニック】「理論」か「計算」のどちらかと、解法や条件を表す短い言葉を1つか2つ、「、」で区切る。例: 計算、留数定理、実数aの場合分け
【出題意図】この問題で試す力や、つまずきやすい所を1文か2文で
【問題文】
問題文
【解答】
解答と解説
\`\`\`\`

題名には「〜を含む」「〜の計算」「〜に関する問題」のような説明を付けないでください。「e^xを含む置換積分」ではなく「置換積分」とします。ただし、場合分けなどが解法の多くを占めるときだけ、「複素積分（実数aの場合分けあり）」のように括弧で短く補ってください。`;

const VISUAL_SECTION = `
# 動かせる図
- 【解答】の中で、動かして見ると最も理解が深まる所に、HTMLで作った図を入れる。入れる場所や内容が「先生が書いたこと」にあれば、それに従う。
- 図は、それを説明する文のすぐ下の行に、HTMLをそのまま書く。\`\`\` では囲まない。
- 値を変えられる量にはスライダーを付け、今の値を表示する。立体や曲面は3Dで描き、指やマウスで回せるようにする。
- 初めに表示する状態は、この問題の値と条件にする。どこを見て何を動かすと何が分かるかを、図の中に3文以内で書く。
${visualRules(true)}
`;

/** 自由に書いた問題文、出題意図、指示。ほかの指示と食い違うときは、こちらに従ってもらう */
const requestSections = ({ extra = "", visual = false }: Requests) =>
  (visual ? VISUAL_SECTION : "") +
  (extra.trim()
    ? `
# 先生が書いたこと
出力の形式と数式の書き方は変えずに、次の内容をほかの指示より優先してください。出題意図が書いてあれば、問題と解答をそれに合わせ、【出題意図】にも書いてください。
${extra.trim()}
`
    : "");

export const hasImage = (text: string) => /!\[[^\]]*\]\(img:/.test(text);

/** 登録した画像は AI からは見えないので、図があることだけを伝える */
export const withoutImages = (text: string) =>
  text
    .replace(/!\[[^\]]*\]\(img:[^)]*\)/g, "（図）")
    .replace(/\[[^\]]*\]\(visual:[^)]*\)/g, "")
    .trim();

/** 自由な指示の例。基礎の理論から説明する解説 */
export const THEORY_FIRST = `【解答】は、問題の解き方だけでなく、基礎の理論を理解できるように書く。
段落は「【理論】」「【図で見る】」「【解説】」の順に分ける。
- 【理論】: 使う定義と定理を述べ、なぜ成り立つかを高専生に分かる言葉で説明する。
- 【図で見る】: 理論の意味が分かる図をSVGで1つ描き、図のどこを見ればよいかを書く。
- 【解説】: 上の理論のどこを使うかを示しながら解く。`;

/** ジャンルの行。付けたテクニックがあれば、括弧で並べる */
const genreLine = (genre: string, tags: string[]) =>
  `  - ${genre}${tags.length > 0 ? `（${tags.join("、")}）` : ""}`;

/** 科目、ジャンル、テクニックの階層。教師が選ぶ用途と志望校は、AI に付けさせない */
function knownSection({ genres }: Known): string {
  const lines = (subject: string, names: string[]) =>
    names
      .map((name) => {
        const tags = genres
          .filter((g) => g.subject === subject && g.genre === name)
          .flatMap((g) => g.tags)
          .filter((t) => !isPresetTag(t) && !KIND_TAGS.includes(t));
        return genreLine(name, unique([...(name === APPLIED_MATH ? APPLIED_TOPICS : []), ...tags]));
      })
      .join("\n");
  const others = unique(genres.map((g) => g.subject).filter((s) => s !== MATH)).map(
    (subject) =>
      `- ${subject}\n${lines(
        subject,
        unique(genres.filter((g) => g.subject === subject).map((g) => g.genre)),
      )}`,
  );
  return `# 科目、ジャンル、テクニック
問題を「科目 → ジャンル → テクニック」の順に分類してください。
- 数学のジャンルは、下の${MATH_GENRES.length}個から選び、同じ表記で書く。解くのに本質的に使うものだけを、多くても3つ選ぶ。ここにないジャンルは作らない。
- ジャンルが${APPLIED_MATH}のときは、${APPLIED_TOPICS.map((t) => `「${t}」`).join("")}のうち当てはまるものを、必ず【テクニック】にも書く。
- ほかの科目は、下に合うジャンルがあれば同じ表記を使い、なければ「力学」のような短い名前を付ける。
- 括弧の中は、そのジャンルで登録済みのテクニック。近いものがあれば必ずそれを使い、なければ新しく付ける。ジャンルと同じ名前は付けない。
- テクニックの「理論」は証明や意味の説明が中心の問題、「計算」は値や式を求めることが中心の問題に付ける。

- ${MATH}
${[lines(MATH, MATH_GENRES), ...others].join("\n")}`;
}

/** ChatGPT や Claude に、問題の写真や文章と一緒に渡す指示文 */
export function buildPrompt(known: Known): string {
  const { extra = "" } = known;
  return `これから渡す問題（写真または文章${extra.trim() ? "。下の「先生が書いたこと」に問題文があれば、それも含む" : ""}）を書き起こし、解答も付けて、下の形式で出力してください。

# 出力の形式
${OUTPUT_FORMAT}

${knownSection(known)}

# 問題文と解答の書き方
${WRITING_RULES}
- 渡した問題や解答にある図は、省かずに、元と同じ位置へ入れる。
  - グラフ、図形、回路図、力の図のように、線と文字で正確に描ける図は、SVGで描き直す。軸、目盛り、記号、数値、角度、向き、線のつながりを元の図と1つずつ照らし合わせ、ないものを足さない。表は、Markdownの表で書く。
  - 写真や複雑な絵のように正確に描けない図と、値や形を読み取れない図は、推測で描かない。その位置に、それだけの行で「（図：何の図か）」と書く。後で画像を貼り付ける。
- 問題の番号や配点は書かない。

# 解答
- 解答も渡したときは、その内容を変えずに【解説】へ書き起こし、【理論】を補う。
- 解答を渡していないときは、問題を解いて解答を作る。【解答】を空にしない。
${SOLUTION_RULES}

# 図の書き方
${FIGURE_RULES}

# 守ること
${extra.trim() ? "- 問題文がどこにもなく、出題意図や条件だけが書いてあるときは、それに合う問題を1問作る。\n" : ""}- 渡した問題文と数値を変えない。読み取れない所は「［判読できません］」と書く。
${requestSections(known)}`;
}

/** 登録済みの問題と解答を手本に、類題を作ってもらう指示文 */
export function buildSimilarPrompt(original: Original, known: Known): string {
  const { subject, genres, difficulty, intent, body, solution } = original;
  return `下の「元の問題」の類題を1問作り、解答も付けて、下の形式で出力してください。

# 類題の作り方
- 元の問題と同じ考え方と解法を練習できるようにする。
- 数値を変えるだけにせず、関数、設定、問い方のどれかも変える。
- 難しさ、小問の数と流れは元の問題に合わせる。${intent.trim() ? "\n- 「出題意図」にある力を、同じように試せる問題にする。" : ""}${hasImage(body + solution) ? "\n- 元の問題の「（図）」は画像で、一緒に送る。類題の図は、画像を写さずSVGで新しく描く。" : ""}
- 答えがきれいな形になる数値を選び、解けることを確かめる。

# 出力の形式
${OUTPUT_FORMAT}

${knownSection(known)}

# 問題文と解答の書き方
${WRITING_RULES}
- 問題文に図が必要なときは、SVGで描く。

# 解答
${solution.trim() ? "- 元の解答を手本にし、方針の立て方、式変形の細かさ、言い回しをまねる。段落の分け方は、下の決まりに合わせる。元の解答に誤りがあれば、まねせずに正しく書く。\n" : ""}${SOLUTION_RULES}

# 図の書き方
${FIGURE_RULES}
${requestSections(known)}
# 元の問題（科目: ${subject}、ジャンル: ${genres.join("、")}${difficulty ? `、難易度: ${difficultyName(difficulty)}` : ""}）
${withoutImages(body)}
${intent.trim() ? `\n# 出題意図\n${intent.trim()}\n` : ""}${solution.trim() ? `\n# 元の解答\n${withoutImages(solution)}\n` : ""}`;
}

type Existing = Pick<
  ProblemInput,
  "title" | "subject" | "genres" | "difficulty" | "intent" | "tags" | "body"
> & {
  number: number;
};

/** 今ある問題を渡し、それらと型の違う問題を作ってもらう指示文 */
export function buildVarietyPrompt(problems: Existing[], known: Known): string {
  return `下の「今ある問題」${problems.length}問を読み、これらと違う型の新しい問題を1問作り、解答も付けて、下の形式で出力してください。

# 新しい問題の作り方
- 初めに、今ある問題の題材、問い方、解法を整理し、まだ扱っていない型を選ぶ。整理した内容は出力しない。
- 今ある問題の数値や関数を変えただけの問題にしない。
- 科目とジャンルは今ある問題に合わせる。その中で、題材、問い方（計算、証明、図示、応用など）、使う定理のどれかを変える。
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
科目: ${p.subject}、ジャンル: ${p.genres.join("、")}、難易度: ${p.difficulty ? difficultyName(p.difficulty) : "なし"}${p.tags.length > 0 ? `、タグ: ${p.tags.join("、")}` : ""}${p.intent.trim() ? `\n出題意図: ${p.intent.trim()}` : ""}
${withoutImages(p.body)}`,
  )
  .join("\n\n")}
`;
}

const FIELDS = {
  題名: "title",
  科目: "subject",
  ジャンル: "genres",
  // 前の形式の見出し
  分野: "genres",
  単元: "genres",
  難易度: "difficulty",
  テクニック: "tags",
  タグ: "tags",
  出題意図: "intent",
  問題文: "body",
  解答: "solution",
} as const;

const splitNames = (text: string) =>
  unique(text.split(/[,、，\n]/).map((name) => name.trim())).filter(Boolean);

/**
 * 全体を囲むコードブロックの終わりと、その後の文を取り除く。
 * 解答の中のコードブロックは、初めと終わりが組になるので、組にならない最後の ``` が全体の終わり。
 */
function withoutOuterFence(text: string): string {
  const lines = text.split("\n");
  let inCode = false;
  const bare: number[] = [];
  lines.forEach((line, i) => {
    const fence = line.match(/^[ \t]*`{3,}[ \t]*(\S*)/);
    if (!fence) return;
    if (inCode && !fence[1]) inCode = false;
    else if (fence[1]) inCode = true;
    else bare.push(i);
  });
  return bare.length % 2 === 1 ? lines.slice(0, bare.at(-1)).join("\n").trim() : text;
}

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
  const found: RegExpExecArray[] = [];
  for (const match of plain.matchAll(heading)) {
    // 解答の中で段落の見出しに使われた【解答】では、欄を分けない
    if (match[1] === "解答" && found.at(-1)?.[1] === "解答") continue;
    found.push(match);
  }
  if (found.length === 0) return null;
  const source = found[0].input;
  const result: Partial<ProblemInput> = {};
  found.forEach((match, i) => {
    const raw = source.slice(match.index + match[0].length, found[i + 1]?.index).trim();
    const content = i === found.length - 1 ? withoutOuterFence(raw) : raw;
    const field = FIELDS[match[1] as keyof typeof FIELDS];
    if (!content) return;
    if (field === "difficulty") {
      const level = parseDifficulty(content);
      if (level) result.difficulty = level;
    } else if (field === "tags") {
      result.tags = splitNames(content);
    } else if (field === "genres") {
      // 「応用数学（ラプラス変換）」のように、内訳を括弧で添えてくることがある
      result.genres = splitNames(content.replace(/[（(][^）)]*[）)]/g, ""));
    } else if (field === "intent") {
      result.intent = content;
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
