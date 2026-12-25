import { beforeEach, expect, test, vi } from "vitest";
import { moveOutput, readOutput, removeOutput, saveOutput } from "@/features/problems/ai-output";

const output = (text: string) => ({ text, linked: text, importedAt: "2026-12-24T00:00:00.000Z" });

beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  });
});

test("新しい問題を保存すると、控えをその問題へ移す", () => {
  saveOutput("new", output("文"));
  moveOutput("new", "problem:1");
  expect(readOutput("new")).toBeNull();
  expect(readOutput("problem:1")?.text).toBe("文");
  removeOutput("problem:1");
  expect(readOutput("problem:1")).toBeNull();
});

test("場所を取りすぎないよう、古い控えから消す", () => {
  for (let i = 0; i < 40; i++) saveOutput(`problem:${i}`, output("短い"));
  expect(readOutput("problem:0")).toBeNull();
  expect(readOutput("problem:39")).not.toBeNull();
  saveOutput("long", output("あ".repeat(499_990)));
  expect(readOutput("long")).not.toBeNull();
  expect(readOutput("problem:11")).toBeNull();
});
