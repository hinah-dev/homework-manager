/** 出した問題を、生徒がどのくらい分かったか */
export const UNDERSTANDING = {
  clear: { label: "方針がわかった", chip: "", badge: "badge-tag" },
  partial: { label: "少しだけわかった", chip: "chip-partial", badge: "badge-warn" },
  none: { label: "まったくわからなかった", chip: "chip-none", badge: "bg-red-100 text-red-800" },
} as const;

export type Understanding = keyof typeof UNDERSTANDING;
export const UNDERSTANDING_KEYS = Object.keys(UNDERSTANDING) as Understanding[];

/** どの段階が何問あるか。0問の段階は出さない */
export function countUnderstanding(results: { understanding: Understanding }[], total: number) {
  return [
    ...UNDERSTANDING_KEYS.map((key) => ({
      label: UNDERSTANDING[key].label as string,
      badge: UNDERSTANDING[key].badge as string,
      count: results.filter((r) => r.understanding === key).length,
    })),
    { label: "理解度は未入力", badge: "badge-outline", count: total - results.length },
  ].filter((row) => row.count > 0);
}
