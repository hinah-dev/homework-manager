import type { Element, ElementContent, Root } from "hast";
import bash from "highlight.js/lib/languages/bash";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import python from "highlight.js/lib/languages/python";
import sql from "highlight.js/lib/languages/sql";
import { createLowlight } from "lowlight";
import { visit } from "unist-util-visit";

const lowlight = createLowlight({ bash, c, cpp, java, javascript, python, sql });

/** 行をまたぐ注釈や文字列も、行ごとに同じ見た目で分ける */
function splitLines(nodes: ElementContent[]): ElementContent[][] {
  const lines: ElementContent[][] = [[]];
  for (const node of nodes) {
    const parts: ElementContent[][] =
      node.type === "text"
        ? node.value.split("\n").map((value) => (value ? [{ type: "text", value }] : []))
        : node.type === "element"
          ? splitLines(node.children).map((children) => [{ ...node, children }])
          : [];
    parts.forEach((part, i) => {
      if (i > 0) lines.push([]);
      lines.at(-1)!.push(...part);
    });
  }
  return lines;
}

/** コードブロックに行番号を付け、知っている言語なら予約語や注釈を見分けられるようにする */
export function rehypeCode() {
  return (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      const code = node.children[0];
      if (node.tagName !== "pre" || code?.type !== "element" || code.tagName !== "code") return;
      const classes = code.properties.className;
      const language = (Array.isArray(classes) ? classes : [])
        .map((name) => /^language-(\w+)/.exec(String(name))?.[1].toLowerCase())
        .find(Boolean);
      // 数式のブロックは、KaTeX が数式にする
      if (language === "math") return;
      const text = code.children
        .map((child) => (child.type === "text" ? child.value : ""))
        .join("")
        .replace(/\n$/, "");
      const nodes =
        language && lowlight.registered(language)
          ? (lowlight.highlight(language, text).children as ElementContent[])
          : [{ type: "text" as const, value: text }];
      node.properties = { className: ["code"] };
      code.properties = {};
      code.children = splitLines(nodes).map((children) => ({
        type: "element",
        tagName: "span",
        properties: { className: ["line"] },
        // 空の行も、1行分の高さにする
        children: children.length > 0 ? children : [{ type: "text", value: "\u200b" }],
      }));
    });
  };
}
