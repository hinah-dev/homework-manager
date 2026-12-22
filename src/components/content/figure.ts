import type { Element, ElementContent, Root } from "hast";
import { fromHtmlIsomorphic } from "hast-util-from-html-isomorphic";
import { visit } from "unist-util-visit";

/**
 * ```svg のコードブロックを図として表示する。
 * AI が書いたものを画面に入れるので、図形と文字だけを通し、スクリプトや外部の読み込みは捨てる。
 */

const TAGS = new Set(
  "svg g path line polyline polygon circle ellipse rect text tspan defs marker title desc".split(
    " ",
  ),
);
const ATTRIBUTES = new Set(
  `viewbox width height x y x1 y1 x2 y2 cx cy r rx ry dx dy d points transform id
  fill fill-opacity fill-rule stroke stroke-width stroke-dasharray stroke-linecap stroke-linejoin
  stroke-opacity opacity font-size font-weight font-style text-anchor dominant-baseline
  marker-start marker-mid marker-end markerwidth markerheight markerunits refx refy orient
  preserveaspectratio`.split(/\s+/),
);
/** HTML として読むと小文字になる名前を、SVG の名前に戻す */
const SVG_NAME: Record<string, string> = {
  viewbox: "viewBox",
  markerwidth: "markerWidth",
  markerheight: "markerHeight",
  markerunits: "markerUnits",
  refx: "refX",
  refy: "refY",
  preserveaspectratio: "preserveAspectRatio",
};

const toAttribute = (property: string) => {
  const lower = property.toLowerCase();
  if (ATTRIBUTES.has(lower)) return lower;
  return property.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
};

function clean(node: ElementContent, prefix: string): ElementContent[] {
  if (node.type === "text") return [node];
  if (node.type !== "element" || !TAGS.has(node.tagName)) return [];
  const properties: Element["properties"] = {};
  for (const [property, raw] of Object.entries(node.properties)) {
    const name = toAttribute(property);
    if (!ATTRIBUTES.has(name) || raw === null || raw === undefined) continue;
    let value = Array.isArray(raw) ? raw.join(" ") : String(raw);
    // ほかの図と名前が重ならないようにする
    if (name === "id") value = prefix + value;
    const reference = value.match(/^url\(\s*["']?#([\w-]+)["']?\s*\)$/);
    if (reference) value = `url(#${prefix}${reference[1]})`;
    else if (/url\s*\(/i.test(value)) continue;
    properties[SVG_NAME[name] ?? name] = value;
  }
  return [
    {
      type: "element",
      tagName: node.tagName,
      properties,
      children: node.children.flatMap((child) => clean(child, prefix)),
    },
  ];
}

function readFigure(source: string, prefix: string): Element | null {
  const root = fromHtmlIsomorphic(source, { fragment: true });
  const svg = root.children.find((c) => c.type === "element" && c.tagName === "svg");
  const figure = svg && (clean(svg as Element, prefix)[0] as Element);
  if (!figure || figure.children.every((c) => c.type !== "element")) return null;
  const { width, height } = figure.properties;
  // 大きさは紙面に合わせて決めるので、縦横の比だけを使う
  if (!figure.properties.viewBox) {
    if (!(parseFloat(String(width)) > 0 && parseFloat(String(height)) > 0)) return null;
    figure.properties.viewBox = `0 0 ${parseFloat(String(width))} ${parseFloat(String(height))}`;
  }
  delete figure.properties.width;
  delete figure.properties.height;
  figure.properties.className = ["figure"];
  figure.properties.role = "img";
  return figure;
}

export function rehypeFigures() {
  return (tree: Root) => {
    let count = 0;
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "pre" || !parent || index === undefined) return;
      const code = node.children[0];
      if (code?.type !== "element" || code.tagName !== "code") return;
      const text = code.children.map((c) => (c.type === "text" ? c.value : "")).join("");
      const language = String(code.properties.className ?? "");
      const isFigure = language === "language-svg" || /^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/.test(text);
      if (!isFigure) return;
      parent.children[index] = readFigure(text, `f${++count}-${hash(text)}-`) ?? {
        type: "element",
        tagName: "span",
        properties: { className: ["content-error"] },
        children: [{ type: "text", value: "［図を表示できません］" }],
      };
    });
  };
}

/** 同じ画面に並ぶほかの問題の図と、名前を区別するため */
const hash = (text: string) =>
  [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7).toString(36);
