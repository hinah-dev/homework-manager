import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, test } from "vitest";
import { hasContentError, renderMarkdown } from "@/components/content/render-markdown";
import { normalizeOutline } from "@/components/content/outline";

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

describe("小問と場合分け", () => {
  test("(i) を小問の中のリストにし、字下げされていない続きの行も中に入れる", () => {
    const source =
      "1. 場合に分ける。\n(i) $a>0$ のとき\n増加する。\n\n(ii) $a<0$ のとき\n減少する。\n2. 次";
    expect(normalizeOutline(source)).toBe(
      "1. 場合に分ける。\n\n   1001. $a>0$ のとき\n         増加する。\n\n   1002. $a<0$ のとき\n         減少する。\n2. 次",
    );
    const html = renderMarkdown(source);
    expect(html).toContain('<ol class="roman" start="1">');
    expect(html.match(/<ol/g)).toHaveLength(2);
  });

  test("小問と小問の間の数式は、前の小問に入れる", () => {
    const html = renderMarkdown("(1) 微分すると\n$$\nx\n$$\nとなる。\n\n(2) (1) より明らか。");
    expect(html.match(/<ol/g)).toHaveLength(1);
    expect(html.match(/<li>/g)).toHaveLength(2);
    expect(html).toContain("(1) より明らか。");
  });

  test("最後の小問の後の文は、問題文では外に、解答では中に置く", () => {
    const source = "1. A\n2. B\n\nただし C";
    expect(renderMarkdown(source)).toMatch(/<\/ol>\s*<p>ただし C/);
    expect(renderMarkdown(source, { solution: true })).toMatch(/ただし C<\/p>\s*<\/li>/);
  });

  test("前の小問や場合を指す文を、番号と間違えない", () => {
    expect(normalizeOutline("(1)、(2) より $x=1$")).toBe("(1)、(2) より $x=1$");
    expect(normalizeOutline("(1) A\n(1) の結果を使う。", true)).toBe("1. A\n   (1) の結果を使う。");
    expect(normalizeOutline("(i) A\n(ii) B\n\n以上より C", true)).toBe(
      "1001. A\n1002. B\n\n以上より C",
    );
  });

  test("数式の中は番号とみなさない", () => {
    const source = "$$\n(1) x\n$$";
    expect(normalizeOutline(source)).toBe(source);
  });
});

describe("図", () => {
  const draw = (inner: string) =>
    renderMarkdown(
      `前\n\n<svg width="10" height="20" onload="alert(1)">\n\n${inner}\n</svg>\n\n後`,
    );

  test("SVGを図として表示し、スクリプトや外部の読み込みを捨てる", () => {
    const html = draw(
      '<script>alert(1)</script><style>*{}</style><image href="https://example.com/a.png"/><foreignObject><p>x</p></foreignObject><a href="javascript:x"><path d="M0 0"/></a><path d="M1 1" stroke-width="2" style="x" fill="url(https://example.com/)" onclick="x"/>',
    );
    expect(html).toContain('<path d="M1 1" stroke-width="2"></path>');
    expect(html).toContain('viewBox="0 0 10 20"');
    expect(html).not.toMatch(/script|style|image|foreign|href|onload|onclick|example\.com|alert/);
    expect(hasContentError(html)).toBe(false);
  });

  test("矢印の名前を、図ごとに変える", () => {
    const arrow =
      '<defs><marker id="a" markerWidth="6"><path d="M0 0"/></marker></defs><line marker-end="url(#a)"/>';
    const id = draw(arrow).match(/<marker id="([^"]+)" markerWidth="6"/)?.[1];
    expect(id).not.toBe("a");
    expect(draw(arrow)).toContain(`marker-end="url(#${id})"`);
  });

  test("図にならないものは、誤りとして知らせる", () => {
    expect(hasContentError(draw(""))).toBe(true);
  });
});

test("動かせる図を、リンクにする", () => {
  const id = "0b6f1c1e-3c55-4a7e-9d50-3f5e0c1f2a3b";
  const html = renderMarkdown(`[動かせる図：円](visual:${id})`, { siteUrl: "https://example.com" });
  expect(html).toContain(`href="https://example.com/v/${id}"`);
  expect(html).toContain("<b>動かせる図：円</b>");
  expect(renderMarkdown("[x](visual:abc)")).not.toContain("href");
});

describe("$$ と文が同じ行に続くとき", () => {
  const count = (html: string) => html.match(/katex-display/g)?.length ?? 0;

  test("数式を閉じ、後の文と数式を入れ替えない", () => {
    const html = renderMarkdown(
      String.raw`両辺を積分すると，$$\begin{aligned} xy &= \int \ln x \, dx \\
&= x\ln x - x + C \end{aligned}$$ ただし，$C$ は積分定数である。

$$
1 \cdot 0 = -1 + C \implies C = 1
$$

を得る。
$$y = \frac{1}{x}$$。
以上で示した。`,
    );
    expect(count(html)).toBe(3);
    expect(html).not.toContain("katex-error");
    const text = html.replace(/<span class="katex[^]*?<\/span><\/span><\/span>/g, "");
    for (const part of ["積分すると，", "ただし，", "は積分定数である。", "を得る。", "以上で"]) {
      expect(text).toContain(part);
    }
    expect(html).not.toMatch(/<p>[^<]*(cdot|\$\$)/);
  });

  test("小問の番号の後や、\\[ \\] で書いても表示する", () => {
    expect(renderMarkdown("1. $$x=1$$\n2. 次に進む。")).toMatch(
      /<li>[^]*katex-display[^]*<\/li>\s*<li>次に進む/,
    );
    expect(count(renderMarkdown("式は \\[x=1\\] となり，\\(y\\) も定まる。"))).toBe(1);
    // 行の途中の $$ と、行の高さの指定は、そのままにする
    expect(count(renderMarkdown("点 $$x$$ は"))).toBe(0);
    expect(renderMarkdown("$$\n\\begin{aligned}a\\\\[2pt]b\\end{aligned}\n$$")).not.toContain(
      "katex-error",
    );
  });

  test("解答の【理論】【解説】を見出しにし、小問の続きにしない", () => {
    const text = "【理論】\n定理。\n\n1. 計算\n   **【解説】**\n1. 解く\n【A】は点";
    const html = renderMarkdown(text, { solution: true });
    expect(html.match(/<h2>.*?<\/h2>/g)).toEqual(["<h2>【理論】</h2>", "<h2>【解説】</h2>"]);
    expect(html).toMatch(/<\/ol>\s*<h2>【解説】<\/h2>\s*<ol>/);
    expect(renderMarkdown("【資料】\n表")).not.toContain("<h2>");
  });
});
