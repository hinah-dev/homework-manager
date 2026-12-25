import { expect, test } from "vitest";
import { buildStudentMessage } from "@/features/assignments/student-message";

test("宿題の形式の説明に、先生の文を添える", () => {
  const text = buildStudentMessage(" 困ったら聞いてください。\n");
  for (const part of ["■ 宿題のPDF", "■ 解答のPDF", "目次へ戻る", "■ 動かせる図"]) {
    expect(text).toContain(part);
  }
  expect(text).toMatch(/\n\n困ったら聞いてください。$/);
  expect(buildStudentMessage("")).toMatch(/分かりやすいです。$/);
});
