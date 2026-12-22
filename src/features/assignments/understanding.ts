/** 出した問題を、生徒がどのくらい分かったか */
export const UNDERSTANDING = {
  clear: { label: "方針がわかった", chip: "" },
  partial: { label: "少しだけわかった", chip: "chip-partial" },
  none: { label: "まったくわからなかった", chip: "chip-none" },
} as const;

export type Understanding = keyof typeof UNDERSTANDING;
export const UNDERSTANDING_KEYS = Object.keys(UNDERSTANDING) as Understanding[];
