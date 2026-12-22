/** 表紙に載せる文。設定で変えていなければ、ここの文を使う */
export const DEFAULT_COVER = {
  problemNotes: `問題は次のページから始まります。
解答には、答えだけでなく、途中の式や考え方も書いてください。
まず何も見ずに解き、分からなかった所に印を付けておいてください。
問題文に誤りや読みにくい所を見つけたときは、知らせてください。`,
  solutionNotes: `解答と解説は次のページから始まります。
自分で解き終えてから読んでください。
間違えた問題は、解説を読んだ後に、何も見ずにもう一度解いてください。
解説を読んでも分からない所は、質問してください。`,
  contactNote: "宿題が終わったとき、または解答を見たいときは、連絡してください。",
};

export type Cover = typeof DEFAULT_COVER & { fullName: string };

/** 1行を1つの項目にする */
export const noteLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

export const copyrightNote = (fullName: string) =>
  `この冊子の問題と解説の著作権は、${fullName}に属します。許可なく複製、転載、配布、インターネットへの投稿をしないでください。`;
