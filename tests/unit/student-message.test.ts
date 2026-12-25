import { expect, test } from "vitest";
import { buildStudentMessage } from "@/features/assignments/student-message";

const id = "0b6f1c1e-3c55-4a7e-9d50-3f5e0c1f2a3b";
const input = {
  studentName: "青木",
  issuedOn: "2026-12-24",
  dueOn: "2027-01-08",
  siteUrl: "https://example.com",
  note: "困ったら聞いてください。",
  problems: [
    { body: "問1", solution: "略" },
    { body: "問2", solution: `図を見る。\n[動かせる図：接線の傾き](visual:${id})` },
  ],
};

test("宿題と解答の使い方、図のリンク、先生の文を入れる", () => {
  const text = buildStudentMessage("both", input);
  expect(text).toMatch(/^青木さん\n\n2026\/12\/24に出した宿題と解答を送ります。/);
  expect(text).toContain("提出期限は2027/01/08です。");
  expect(text).toContain("宿題_青木_2026-12-24出題.pdf");
  expect(text).toContain("目次へ戻る");
  expect(text).toContain(`第2問 接線の傾き\nhttps://example.com/v/${id}`);
  expect(text).toMatch(/\n\n困ったら聞いてください。$/);
});

test("渡さないPDFと、図がないときの説明は入れない", () => {
  const problems = buildStudentMessage("problems", input);
  expect(problems).not.toContain("解答");
  expect(problems).not.toContain("動かせる図");
  const solutions = buildStudentMessage("solutions", { ...input, note: "" });
  expect(solutions).not.toContain("宿題のPDF");
  expect(solutions).not.toContain("提出期限");
  expect(solutions).toMatch(new RegExp(`${id}$`));
});
