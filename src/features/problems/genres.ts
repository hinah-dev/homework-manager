import { unique } from "./filter";

export const MATH = "数学";
export const APPLIED_MATH = "応用数学";

/** 数学のジャンル。この順に並べる。ほかの科目のジャンルは、教師が自由に付ける */
export const MATH_GENRES = [
  "微分",
  "積分",
  "級数",
  "偏微分",
  "重積分",
  "微分方程式",
  "行列・行列式・行列の固有値",
  "ベクトル空間と線形写像",
  "複素解析",
  APPLIED_MATH,
  "確率統計",
];

/** 応用数学の内訳。テクニックと同じく、タグとして保存する */
export const APPLIED_TOPICS = ["ベクトル解析", "フーリエ級数・フーリエ変換", "ラプラス変換"];

/** どのジャンルでも使う、問題の種類を表すテクニック */
export const KIND_TAGS = ["理論", "計算"];

/** 科目と、その下のジャンル。tags は、そのジャンルの問題に付けたテクニック */
export type Genre = { subject: string; genre: string; tags: string[] };

const order = (subject: string, genre: string) => {
  const index = subject === MATH ? MATH_GENRES.indexOf(genre) : -1;
  return index < 0 ? MATH_GENRES.length : index;
};

export const compareGenres = (subject: string, a: string, b: string) =>
  order(subject, a) - order(subject, b) || a.localeCompare(b, "ja", { numeric: true });

/** 選べるジャンル。数学は決まったものだけにする */
export const genresOf = (subject: string, known: Pick<Genre, "subject" | "genre">[]) =>
  subject === MATH
    ? MATH_GENRES
    : unique(known.filter((g) => g.subject === subject).map((g) => g.genre));

/** 1問に付けた複数のジャンルを、1つずつの組にする */
export const splitGenres = (problems: { subject: string; genres: string[]; tags: string[] }[]) =>
  problems.flatMap(({ subject, genres, tags }) =>
    genres.map((genre): Genre => ({ subject, genre, tags })),
  );
