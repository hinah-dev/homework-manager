import { withoutImages } from "@/features/problems/ai-import";

export type VisualRequest = {
  /** どの部分を、どう見せたいか */
  part: string;
  parameters: boolean;
  threeD: boolean;
  body: string;
  solution: string;
};

/** 解説の一部を、触って理解できるHTMLにしてもらう指示文 */
export function buildVisualPrompt({ part, parameters, threeD, body, solution }: VisualRequest) {
  return `次の問題の解説に添える、動かして理解できる図を、1つのHTMLファイルとして作ってください。

# 説明する部分
${part.trim() || "この解説の中で、動かして見ると最も理解が深まる所を1つ選ぶ。"}

# 見せ方
${[
  parameters &&
    "- 値を変えられる量にはスライダーを付け、今の値を表示する。動かすと図と数値がすぐに変わるようにする。",
  threeD &&
    "- 立体や曲面は3Dで描き、ドラッグで回転、ホイールか2本指で拡大できるようにする。座標軸と軸の名前を付ける。",
  !threeD && "- 平面の図は canvas か SVG で描き、座標軸と目盛りを付ける。",
]
  .filter(Boolean)
  .join("\n")}
- 図のどこを見て、何を動かすと何が分かるかを、図の近くに3文以内で書く。
- 初めに表示する状態は、この問題の値と条件にする。「初めに戻す」ボタンを付ける。
- 特別な場合（極値、接する、重なる、発散するなど）に来たときは、図の色か文で知らせる。

# 守ること
- <!doctype html> から </html> までの1ファイルにし、CSSとJavaScriptも中に書く。<title> に短い題名を入れる。
- 外から読み込めるのは cdn.jsdelivr.net のライブラリだけ。ほかのサイト、画像ファイル、APIは使わない。
${
  threeD
    ? `- 3Dには Three.js を使い、次のように読み込む。
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/"}}</script>
<script type="module">import * as THREE from "three"; import { OrbitControls } from "three/addons/controls/OrbitControls.js";</script>
`
    : ""
}- 数式は KaTeX（https://cdn.jsdelivr.net/npm/katex@0.16.47/dist/ の katex.min.css と katex.min.js）で表示する。
- localStorage、Cookie、alert、フォームの送信、別のページへの移動は使わない。
- スマートフォンの縦の画面でも、指で操作でき、横にはみ出さないようにする。
- 文は日本語で、句点は「。」、読点は「，」を使う。白い背景に落ち着いた色で、飾りは付けない。
- 記号と用語は、下の問題と解答に合わせる。計算が正しいことを、解答の値と比べて確かめてから出力する。
- 全体を1つのコードブロックに入れ、コードブロックの外には何も書かない。

# 問題
${withoutImages(body)}
${solution.trim() ? `\n# 解答\n${withoutImages(solution)}\n` : ""}`;
}

/** AI の返事から、HTML だけを取り出す。HTML が見つからなければ null */
export function extractHtml(text: string): { html: string; title: string } | null {
  const html =
    text.match(/<!doctype html[^]*<\/html>/i)?.[0] ??
    text.match(/<html[^]*<\/html>/i)?.[0] ??
    text.match(/```(?:html)?[ \t]*\n([^]*?)\n```/)?.[1] ??
    text.trim();
  if (!/<[a-z][^>]*>/i.test(html)) return null;
  return { html, title: html.match(/<title>([^<]*)<\/title>/i)?.[1].trim() ?? "" };
}
