import { describe, expect, test } from "vitest";
import { buildPdfHtml, ContentError, type PdfInput, type PdfKind } from "@/lib/pdf/document";
import { DEFAULT_COVER } from "@/lib/pdf/cover";
import { pdfFileName } from "@/lib/pdf/file-name";
import { generatePdfs } from "@/lib/pdf/generate";

const image = "0b6f1c1e-3c55-4a7e-9d50-3f5e0c1f2a3b.png";
const input: PdfInput = {
  title: "第1回 <宿題>",
  studentName: "山田 <太郎>",
  dueOn: "2027-01-08",
  onePerPage: false,
  withQuestions: false,
  siteUrl: "https://example.com",
  cover: DEFAULT_COVER,
  problems: [
    { title: "A", source: "", author: "教師 <花子>", body: "$x^2$ を微分せよ。", solution: "$2x$" },
    { title: "B", source: "", author: "", body: `![図](img:${image})`, solution: "" },
  ],
};

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

describe("PDF", () => {
  test("種類ごとに中身を分ける", () => {
    const problems = buildPdfHtml("problems", input);
    const solutions = buildPdfHtml("solutions", input);
    expect(problems).toContain("を微分せよ。");
    expect(problems).not.toContain("解答は登録されていません");
    expect(solutions).not.toContain("を微分せよ。");
    expect(solutions).toContain("解答は登録されていません");
    expect(problems).toContain("第1回 &lt;宿題&gt;");
    expect(problems).toContain("2027年1月8日");
  });

  test("解答だけの冊子に、選べば問題文も入れる", () => {
    const asked = { ...input, withQuestions: true };
    expect(buildPdfHtml("solutions", asked)).toMatch(/class="question">[^]*を微分せよ。/);
    expect(buildPdfHtml("solutions", asked)).toContain("解答は登録されていません");
    expect(buildPdfHtml("both", asked)).toBe(buildPdfHtml("both", input));
  });

  test("問題の初めに題と氏名を入れ、解答だけの冊子では表紙に任せて省く", () => {
    const header = (kind: "problems" | "solutions" | "both") =>
      [...buildPdfHtml(kind, input).matchAll(/<header>[^]*?<\/header>/g)].map((m) => m[0]);
    const [problems] = header("problems");
    expect(problems).toContain("氏名　山田 &lt;太郎&gt;");
    expect(header("solutions")).toEqual([]);
    expect(header("both")[0]).toBe(problems);
    expect(header("both")).toHaveLength(2);
  });

  test("表紙に、注意事項、連絡のお願い、著作権を載せる", () => {
    const cover = (kind: PdfKind, value = input) =>
      buildPdfHtml(kind, value).match(/<div class="cover">[^]*?<\/div>/)![0];
    const problems = cover("problems");
    expect(problems).toContain(DEFAULT_COVER.contactNote);
    expect(problems).toContain("著作権は，各問題の作成者に帰属します");
    // 解答を渡した後なので、連絡のお願いは要らない
    expect(cover("solutions")).not.toContain(DEFAULT_COVER.contactNote);
    expect(cover("solutions")).toContain(`<p class="box">${DEFAULT_COVER.questionNote}</p>`);
    expect(problems).not.toContain(DEFAULT_COVER.questionNote);
    expect(buildPdfHtml("both", input).match(/class="cover"/g)).toHaveLength(1);
    const edited = { ...input, cover: { ...input.cover, problemNotes: "一、二\n三" } };
    expect(cover("problems", edited)).toContain("<li>一，二</li><li>三</li>");
    // 期限を決めていなければ、欄ごと出さない
    expect(cover("problems", { ...input, dueOn: null })).not.toContain("提出期限");
  });

  test("作成者の名前を、表紙でなく、問題と解答の各問に載せる", () => {
    for (const kind of ["problems", "solutions"] as const) {
      const [cover, main] = buildPdfHtml(kind, input).split("第1問<span");
      expect(cover).not.toContain("花子");
      expect(main).toMatch(/^ class="author">作成：教師 &lt;花子&gt;<\/span><\/h2>/);
      expect(main).toContain("第2問</h2>");
    }
  });

  test("解答の表紙に、各問の解答へ移る目次を載せ、解答から戻れるようにする", async () => {
    const solutions = buildPdfHtml("solutions", input);
    for (const n of [1, 2]) {
      expect(solutions).toContain(`<li><a href="#solution-${n}">第${n}問</a></li>`);
      expect(solutions).toContain(`<section class="solution" id="solution-${n}"`);
    }
    expect(solutions.match(/<h2><a class="back" href="#contents">/g)).toHaveLength(2);
    expect(buildPdfHtml("both", input)).toContain('href="#solution-2"');
    expect(buildPdfHtml("problems", input)).not.toMatch(/#solution-|#contents/);
    const pdfs = await generatePdfs(input, ["solutions"], async () => null);
    // PDFの中の移動先として書き出される
    const pdf = Buffer.from(pdfs.solutions).toString("latin1");
    expect(pdf).toContain("/Dest /solution-2");
    expect(pdf).toContain("/Dest /contents");
  });

  test("参考元を解答だけに載せる", () => {
    const problems = [{ ...input.problems[0], source: "東大 2026年 参考" }, input.problems[1]];
    const solutions = buildPdfHtml("solutions", { ...input, problems });
    expect(solutions).toContain('第1問<span class="source">（東大 2026年 参考）</span>');
    expect(solutions).toContain("第2問</h2>");
    expect(buildPdfHtml("problems", { ...input, problems })).not.toContain("東大");
  });

  test("数式に誤りがあれば、どの問題かを知らせる", () => {
    const broken = {
      ...input,
      problems: [{ title: "C", source: "", author: "", body: "$\\frac{1}$", solution: "" }],
    };
    expect(() => buildPdfHtml("problems", broken)).toThrow(ContentError);
    expect(() => buildPdfHtml("problems", broken)).toThrow("「C」の問題文");
  });

  test("PDFを作る", async () => {
    const pdfs = await generatePdfs(input, ["problems", "both"], async () => ({
      body: png,
      contentType: "image/png",
    }));
    for (const pdf of Object.values(pdfs)) {
      expect(Buffer.from(pdf).subarray(0, 5).toString()).toBe("%PDF-");
    }
  });

  test("画像がなければ失敗する", async () => {
    await expect(generatePdfs(input, ["problems"], async () => null)).rejects.toThrow(image);
  });

  const cells = (columns: number) =>
    `\\begin{pmatrix}${Array(columns).fill("x_{1}+y_{1}").join("&")}\\end{pmatrix}`;
  const withBody = (body: string) => ({
    ...input,
    problems: [{ title: "D", source: "", author: "", body, solution: "" }],
  });

  test("用紙より長い数式は、幅に収める", async () => {
    const long = Array(20).fill("a_1x\\sin x").join("+");
    const body = `$$\n${long}\n$$\n\n$$\n${cells(14)}\n$$\n\n文中の $${long}$ と $${cells(12)}$`;
    const pdfs = await generatePdfs(withBody(body), ["problems"], async () => null);
    expect(pdfs.problems.length).toBeGreaterThan(0);
  });

  test("縮めても収まらないときは、切れたPDFを作らずに知らせる", async () => {
    const body = `$$\n${cells(60)}\n$$`;
    await expect(generatePdfs(withBody(body), ["problems"], async () => null)).rejects.toThrow(
      /「D」の問題文の「\\begin\{pmatrix\}.*…」の所に、用紙の幅に収まらない部分があります/,
    );
  });

  test("行の終わりに添字が来ても、はみ出しとみなさない", async () => {
    // どれかの段落で、ちょうど添字の後で折り返す
    const body = Array.from(
      { length: 45 },
      (_, i) => `${"あ".repeat(i + 1)}$C_\\varepsilon$${"い".repeat(45)}`,
    );
    const pdfs = await generatePdfs(withBody(body.join("\n\n")), ["problems"], async () => null);
    expect(pdfs.problems.length).toBeGreaterThan(0);
  });

  const countPages = (pdf: Uint8Array) =>
    Buffer.from(pdf)
      .toString("latin1")
      .match(/\/Type\s*\/Page\b/g)!.length;

  test("1ページを超える解答や問題文も、見出しのすぐ下から始める", async () => {
    // 表紙のほかに2ページ。見出しの後で改ページすると、もう1ページ増える
    const long = Array(45).fill("行").join("\n\n");
    const problems = [{ title: "D", source: "", author: "", body: long, solution: long }];
    const pdfs = await generatePdfs(
      { ...input, problems },
      ["problems", "solutions"],
      async () => null,
    );
    expect(countPages(pdfs.problems)).toBe(3);
    expect(countPages(pdfs.solutions)).toBe(3);
  });

  test("解答は、いつも大問ごとにページを改める", async () => {
    const p = { title: "D", source: "", author: "", body: "$x$", solution: "$x$" };
    const pdfs = await generatePdfs(
      { ...input, problems: [p, p, p] },
      ["problems", "solutions", "both"],
      async () => null,
    );
    // 表紙のほかに、問題は1ページ、解答は3ページ
    expect(Object.values(pdfs).map(countPages)).toEqual([2, 4, 5]);
  });

  test("ファイル名は、出題日と、使える文字だけにする", () => {
    expect(pdfFileName("problems", "山田 太郎", "2026-12-22")).toBe(
      "宿題_山田 太郎_2026-12-22出題.pdf",
    );
    expect(pdfFileName("solutions", "a/b", "2026-12-22")).toBe("宿題回答_a_b_2026-12-22出題.pdf");
  });
});
