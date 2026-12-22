const SHARING_NOTES = `問題や解説を，SNSや動画，質問サイトなどのインターネット上に載せないでください。
友人などへの共有も，できるだけ控えてください。`;

/** 表紙に載せる文。設定で変えていなければ、ここの文を使う */
export const DEFAULT_COVER = {
  problemNotes: SHARING_NOTES,
  solutionNotes: `解説を読んで分からない所はメモしておき，授業で聞いてください。
${SHARING_NOTES}`,
  contactNote:
    "宿題が終わったら，ご連絡ください。途中で解答を確認したい場合も，遠慮なくお知らせください。",
};

export type Cover = typeof DEFAULT_COVER & { fullName: string };

/** 表紙の読点は「，」にそろえる */
export const withCommas = (text: string) => text.replaceAll("、", "，");

/** 1行を1つの項目にする */
export const noteLines = (text: string) =>
  withCommas(text)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/** 参考元のある問題を含むときは、もとの問題まで自分のものだと読めないように断る */
export const copyrightNote = (fullName: string, hasSource = false) =>
  `この冊子の問題と解説は，著作権で保護されています。${
    fullName ? `著作権は${fullName}に属します。` : ""
  }${
    fullName && hasSource ? "ただし，解答に参考元を示した問題の，もとになった問題は除きます。" : ""
  }無断で複製，転載，配布しないでください。`;
