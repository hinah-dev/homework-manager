import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, test } from "vitest";
import { hasContentError, renderMarkdown } from "@/components/content/render-markdown";

const image = "0b6f1c1e-3c55-4a7e-9d50-3f5e0c1f2a3b.png";

describe("renderMarkdown", () => {
  test("行の中の数式と別行立ての数式を区別する", () => {
    expect(renderMarkdown("関数 $x^2$ の値")).not.toContain("katex-display");
    expect(renderMarkdown("$$x^2$$")).toContain("katex-display");
    expect(renderMarkdown("1. 答え\n\n   $$x^2$$\n\n2. 次")).toMatch(/<li>[\s\S]*katex-display/);
  });

  test("解答欄を枠で囲む", () => {
    const html = renderMarkdown("$\\ans{アイ}$");
    expect(html).toContain("fbox");
    expect(hasContentError(html)).toBe(false);
  });

  test("生のHTMLと危険なリンクを出力しない", () => {
    const html = renderMarkdown("<script>x</script>\n\n[a](javascript:alert(1))");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("javascript:");
  });

  test("登録した画像だけを表示する", () => {
    expect(renderMarkdown(`![図](img:${image})`)).toContain(`src="/api/images/${image}"`);
    for (const src of ["https://example.com/a.png", "img:../../secret.png"]) {
      const html = renderMarkdown(`![図](${src})`);
      expect(html).not.toContain("<img");
      expect(hasContentError(html)).toBe(true);
    }
  });

  test("数式の誤りを見つける", () => {
    expect(hasContentError(renderMarkdown("$\\frac{1}$"))).toBe(true);
    expect(hasContentError(renderMarkdown("$\\frac{1}{2}$"))).toBe(false);
  });

  test("かっこや読点を隣の数式から離さない", () => {
    const html = renderMarkdown("抵抗（$k>0$），を受ける");
    expect(html).toContain('<span class="glue">（</span>');
    expect(html).toContain('<span class="glue">），</span>');
  });

  // 版が違うと、添字や分数の大きさが崩れる
  test("KaTeXの変換とスタイルが同じ版である", () => {
    const here = createRequire(import.meta.url);
    const plugin = createRequire(here.resolve("rehype-katex"));
    const version = (r: NodeJS.Require) =>
      JSON.parse(readFileSync(r.resolve("katex/package.json"), "utf8")).version;
    expect(version(plugin)).toBe(version(here));
  });
});

test("小問の初めに前の小問の番号があっても、小問の中の小問にしない", () => {
  const html = renderMarkdown("1. $x$ を求めよ。\n2. 1. で得られた値を使え。\n3. 1.5 倍せよ。");
  expect(html.match(/<ol/g)).toHaveLength(1);
  expect(html).toContain("(1) で得られた値を使え。");
  expect(html).toContain("1.5 倍せよ。");
});

test("字下げした小問は、小問の中の小問のまま", () => {
  expect(renderMarkdown("1. A\n   1. B\n   2. C").match(/<ol/g)).toHaveLength(2);
});
