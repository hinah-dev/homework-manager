/** 難易度の名前。保存する数は 1（基礎）から 5（最難関） */
export const DIFFICULTIES = ["基礎", "普通", "応用", "難関", "最難関"] as const;

export const difficultyName = (level: number) => DIFFICULTIES[level - 1];

/** AI が書いた難易度を数にする。前の形式の 1〜5 も受け取る。読めなければ null */
export function parseDifficulty(text: string): number | null {
  // 「最難関」は「難関」を含むので、難しい方から探す
  const index = DIFFICULTIES.findLastIndex((name) => text.includes(name));
  if (index >= 0) return index + 1;
  return Number(text.normalize("NFKC").match(/[1-5]/)?.[0]) || null;
}

/** 難易度の選択肢 */
export function DifficultyOptions() {
  return DIFFICULTIES.map((name, i) => (
    <option key={name} value={i + 1}>
      {name}
    </option>
  ));
}
