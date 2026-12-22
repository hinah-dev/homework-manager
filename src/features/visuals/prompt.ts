import { withoutImages } from "@/features/problems/ai-import";
import { visualLink } from "./link";
import { visualRules } from "./rules";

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
${visualRules(threeD)}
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

/**
 * AI の返事の中にあるHTMLを取り出し、その場所を図のリンクに置き換える。
 * リンクの番号はここで決めるので、同じ番号で登録する
 */
export function takeVisuals(text: string) {
  const visuals: { id: string; title: string; html: string }[] = [];
  const rest = text.replace(
    /(?:^[ \t]*```(?:html)?[ \t]*\r?\n)?[ \t]*(<!doctype html[^]*?<\/html>)[ \t]*(?:\r?\n[ \t]*```[ \t]*$)?/gim,
    (_, html: string) => {
      const title = html.match(/<title>([^<]*)<\/title>/i)?.[1].trim() || "図";
      const id = crypto.randomUUID();
      visuals.push({ id, title, html });
      return `\n\n${visualLink(id, title)}\n\n`;
    },
  );
  return { rest, visuals };
}
