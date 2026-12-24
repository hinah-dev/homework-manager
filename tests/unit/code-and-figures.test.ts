import { expect, test } from "vitest";
import { renderMarkdown } from "@/components/content/render-markdown";
import { figureMark, joinFigures, splitFigures } from "@/components/content/svg-fields";

test("コードに行番号の区切りと言語の見分けを付け、中の数式の記号は変えない", () => {
  const html = renderMarkdown(
    '1. 実行せよ。\n\n```python\ndef f(x):\n    """a\n    b"""\n\n    return x  # $x$ と \\(y\\)\n```',
  );
  expect(html).toContain('<pre class="code">');
  expect(html.match(/class="line"/g)).toHaveLength(5);
  expect(html).toContain('<span class="hljs-keyword">return</span>');
  expect(html).toContain("# $x$ と \\(y\\)");
  expect(html).not.toContain("katex");
  expect(renderMarkdown("変数 `$a$$b$$` は")).toContain("<code>$a$$b$$</code>");
  // 言語が分からないコードと、危険な文字
  expect(renderMarkdown("```\n<b>\n```")).toContain('<span class="line">&#x3C;b></span>');
});

test("別行の数式と図は、コードの見た目にしない", () => {
  expect(renderMarkdown("$$\nx\n$$")).toContain("katex-display");
  expect(
    renderMarkdown('```svg\n<svg viewBox="0 0 1 1"><path d="M0 0"/></svg>\n```'),
  ).not.toContain("<pre");
});

test("SVGの図を文章から分け、元に戻す", () => {
  const svg = (d: string) => `<svg viewBox="0 0 1 1">\n  <path d="${d}"/>\n</svg>`;
  const markdown = `前\n\n${svg("M0 0")}\n\n1. 図を見る。\n   ${svg("M1 1")}\n後`;
  const split = splitFigures(markdown);
  expect(split.text).toBe(`前\n\n${figureMark(1)}\n\n1. 図を見る。\n   ${figureMark(2)}\n後`);
  expect(split.figures.map((f) => f.svg)).toEqual([svg("M0 0"), svg("M1 1")]);
  expect(joinFigures(split)).toBe(markdown);
  // 後から貼り付けた図は、続きの番号になる
  const added = splitFigures(`${split.text}\n${svg("M2 2")}`, split.figures);
  expect(added.figures.map((f) => f.n)).toEqual([1, 2, 3]);
  expect(joinFigures(added)).toBe(`${markdown}\n${svg("M2 2")}`);
});
