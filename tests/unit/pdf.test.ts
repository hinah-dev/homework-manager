import { describe, expect, test } from "vitest";
import { buildPdfHtml, ContentError, type PdfInput } from "@/lib/pdf/document";
import { generatePdfs } from "@/lib/pdf/generate";

const image = "0b6f1c1e-3c55-4a7e-9d50-3f5e0c1f2a3b.png";
const input: PdfInput = {
  title: "第1回 <宿題>",
  dueOn: "2027-01-08",
  onePerPage: false,
  problems: [
    { title: "A", body: "$x^2$ を微分せよ。", solution: "$2x$" },
    { title: "B", body: `![図](img:${image})`, solution: "" },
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

  test("数式に誤りがあれば、どの問題かを知らせる", () => {
    const broken = { ...input, problems: [{ title: "C", body: "$\\frac{1}$", solution: "" }] };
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
});
