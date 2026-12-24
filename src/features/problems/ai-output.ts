"use client";

/**
 * 取り込んだ AI の出力の控え。後で直すときに見返せるよう、問題ごとにこの端末へ残す。
 * 下書きを残す場所がなくならないよう、古いものから消す。
 */
const KEY = "ai-outputs";
const MAX_COUNT = 30;
const MAX_LENGTH = 1_000_000;

export type AiOutput = {
  text: string;
  /** 取り込んだ時刻。ISO 8601 */
  importedAt: string;
  /** 動かせる図を登録し、リンクに置き換えた後の文。もう一度取り込むときに、図を二重に登録しない */
  linked: string;
};
type Stored = AiOutput & { key: string };

function readAll(): Stored[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeAll(list: Stored[]) {
  let length = 0;
  const kept = list.slice(0, MAX_COUNT).filter((o) => {
    length += o.text.length + o.linked.length;
    return length <= MAX_LENGTH;
  });
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // 残せなくても、開いている画面には残っている
  }
}

export const readOutput = (key: string): AiOutput | null =>
  readAll().find((o) => o.key === key) ?? null;

export function removeOutput(key: string) {
  writeAll(readAll().filter((o) => o.key !== key));
}

export function saveOutput(key: string, output: AiOutput) {
  writeAll([{ ...output, key }, ...readAll().filter((o) => o.key !== key)]);
}

/** 新しい問題を保存したら、控えをその問題のものにする */
export function moveOutput(from: string, to: string) {
  const output = readOutput(from);
  if (!output) return;
  removeOutput(from);
  saveOutput(to, output);
}
