import { unique } from "./filter";

export const MATH = "数学";

/** 数学の分野。この順に並べる。ほかの科目の分野は、教師が自由に付ける */
export const MATH_FIELDS = [
  ...["基礎数学", "微分", "積分", "級数", "偏微分", "重積分", "微分方程式"],
  ...["ベクトル", "行列", "行列式", "連立方程式", "線形変換", "固有値", "線形空間"],
  ...["ベクトル解析", "複素関数論", "フーリエ変換", "ラプラス変換", "確率統計"],
];

/** どの分野でも使う、問題の種類を表すテクニック */
export const KIND_TAGS = ["理論", "計算"];

/** 科目と、その下の分野。tags は、その分野の問題に付けたテクニック */
export type Field = { subject: string; unit: string; tags: string[] };

const order = (subject: string, unit: string) => {
  const index = subject === MATH ? MATH_FIELDS.indexOf(unit) : -1;
  return index < 0 ? MATH_FIELDS.length : index;
};

export const compareFields = (subject: string, a: string, b: string) =>
  order(subject, a) - order(subject, b) || a.localeCompare(b, "ja", { numeric: true });

/** 選べる分野。数学は決まった分野だけにする */
export const fieldsOf = (subject: string, fields: { subject: string; unit: string }[]) =>
  subject === MATH
    ? MATH_FIELDS
    : unique(fields.filter((f) => f.subject === subject).map((f) => f.unit));
