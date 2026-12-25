/** 宿題ごとに、生徒について書いておく記録 */
export type LessonNote = { progress: string; nextPlan: string };

export const MAX_NOTE_LENGTH = 4000;

export const NOTE_FIELDS = [
  {
    key: "progress",
    label: "現在の学習状況",
    placeholder: "例: 置換積分は解ける。部分積分の選び方で止まる",
  },
  {
    key: "nextPlan",
    label: "次回の宿題の方針",
    placeholder: "例: 部分積分の基礎を2問と、復習を1問出す",
  },
] as const;
