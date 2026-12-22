import type { Element, Root } from "hast";
import rehypeKatex from "rehype-katex";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { SKIP, visit } from "unist-util-visit";
import { rehypeFigures } from "./figure";
import { qrCode } from "./qr";
import { LIST_OFFSET, normalizeOutline } from "./outline";

/** 本文中で画像を指す記法。`![図1](img:ファイル名)` */
export const IMAGE_SCHEME = "img:";
/** 解答から開く、動かせる図。`[動かせる図：題名](visual:番号)` */
export const VISUAL_SCHEME = "visual:";
const VISUAL_LINK = /^visual:([0-9a-f-]{36})$/;
export const IMAGE_NAME = /^[0-9a-f-]{36}\.(png|jpg|webp|gif)$/;

const katexOptions = {
  strict: "ignore" as const,
  // 共通テスト風の解答欄。$\ans{アイ}$ と書く
  macros: { "\\ans": "\\boxed{\\,\\textsf{\\textbf{#1}}\\,}" },
};

/** `$$ ... $$` を1行で書いたときも、別行立ての数式として扱う */
function normalizeDisplayMath(markdown: string) {
  return markdown.replace(
    /^([ \t]*)\$\$(?!\$)[ \t]*(\S.*?)[ \t]*\$\$[ \t]*$/gm,
    (_, indent: string, tex: string) => `${indent}$$$$\n${indent}${tex}\n${indent}$$$$`,
  );
}

/**
 * 「2. 1. で得られた式」は、Markdown では小問の中の小問になり「(2) (i) で得られた式」と出てしまう。
 * 行の途中の番号は前の小問を指しているので、紙面での番号と同じ「(1)」にする。
 */
function normalizeReferences(markdown: string) {
  return markdown.replace(/^([ \t]*\d+[.)][ \t]+)(\d+)[.)](?=[ \t]+\S)/gm, "$1($2)");
}

/** normalizeOutline が大きな番号で表した (i) と (a) のリストを、元の番号に戻す */
function rehypeListKinds() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      const start = Number(node.properties.start);
      if (node.tagName !== "ol" || !(start > LIST_OFFSET.roman)) return;
      const kind = start > LIST_OFFSET.alpha ? "alpha" : "roman";
      node.properties = { className: [kind], start: start - LIST_OFFSET[kind] };
    });
  };
}

/** そのまま書かれた <svg> を、図のコードブロックにする */
function normalizeFigures(markdown: string) {
  return markdown.replace(
    /(^[ \t]*```.*\n)?^([ \t]*)(<svg[\s>][^]*?<\/svg>)[ \t]*$/gm,
    (whole, fence: string | undefined, indent: string, svg: string) =>
      fence ? whole : `${indent}\`\`\`svg\n${indent}${svg}\n${indent}\`\`\``,
  );
}

/** 画像は登録済みのものだけ、リンクは http(s) と動かせる図だけを通す */
function rehypeSafeUrls(options: { imageBase: string; siteUrl: string }) {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName === "img") {
        const src = decodeURIComponent(String(node.properties.src ?? ""));
        const name = src.startsWith(IMAGE_SCHEME) ? src.slice(IMAGE_SCHEME.length) : "";
        if (IMAGE_NAME.test(name)) {
          node.properties.src = `${options.imageBase}${name}`;
        } else {
          node.tagName = "span";
          node.properties = { className: ["content-error"] };
          node.children = [{ type: "text", value: "［画像が見つかりません］" }];
        }
      }
      const visual = node.tagName === "a" && VISUAL_LINK.exec(String(node.properties.href ?? ""));
      if (visual) {
        const url = `${options.siteUrl}/v/${visual[1]}`;
        node.properties = { className: ["visual"], href: url, target: "_blank", rel: ["noopener"] };
        node.children = [
          qrCode(url),
          {
            type: "element",
            tagName: "span",
            properties: {},
            children: [
              { type: "element", tagName: "b", properties: {}, children: node.children },
              { type: "element", tagName: "br", properties: {}, children: [] },
              { type: "text", value: "QRコードを読み取るか，ここを押すと開きます。" },
            ],
          },
        ];
        return SKIP;
      }
      if (node.tagName === "a" && !/^https?:\/\//.test(String(node.properties.href ?? ""))) {
        delete node.properties.href;
      }
    });
  };
}

const hasClass = (node: Element, name: string) =>
  Array.isArray(node.properties.className) && node.properties.className.includes(name);

/**
 * 「（」と数式、数式と「，」の間で改行されないようにする。
 * KaTeX は数式を改行しない塊（.base）に分けて出力するので、隣の記号をその塊に入れる。
 */
function rehypeGlueMath() {
  const glue = (value: string): Element => ({
    type: "element",
    tagName: "span",
    properties: { className: ["glue"] },
    children: [{ type: "text", value }],
  });
  return (tree: Root) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (!parent || index === undefined || !hasClass(node, "katex")) return;
      const bases: Element[] = [];
      visit(node, "element", (child: Element) => {
        if (hasClass(child, "base")) bases.push(child);
      });
      if (bases.length === 0) return;
      const before = parent.children[index - 1];
      const after = parent.children[index + 1];
      if (before?.type === "text") {
        const opening = before.value.match(/[（〔［「『(]+$/)?.[0];
        if (opening) {
          before.value = before.value.slice(0, -opening.length);
          bases[0].children.unshift(glue(opening));
        }
      }
      if (after?.type === "text") {
        const closing = after.value.match(/^[）〕］」』)，．、。,.]+/)?.[0];
        if (closing) {
          after.value = after.value.slice(closing.length);
          bases[bases.length - 1].children.push(glue(closing));
        }
      }
    });
  };
}

/**
 * Markdown と LaTeX を HTML にする。画面のプレビューと PDF の両方がこれを使う。
 * 本文に書かれた生の HTML は出力しない。
 */
export function renderMarkdown(
  markdown: string,
  { solution = false, imageBase = "/api/images/", siteUrl = "" } = {},
): string {
  return String(
    unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkMath)
      .use(remarkRehype)
      .use(rehypeListKinds)
      .use(rehypeFigures)
      .use(rehypeSafeUrls, { imageBase, siteUrl })
      .use(rehypeKatex, katexOptions)
      .use(rehypeGlueMath)
      .use(rehypeStringify)
      .processSync(
        normalizeOutline(
          normalizeFigures(normalizeReferences(normalizeDisplayMath(markdown))),
          solution,
        ),
      ),
  );
}

export function hasContentError(html: string) {
  return html.includes("katex-error") || html.includes("content-error");
}
