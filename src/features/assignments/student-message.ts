import { visualLinks } from "@/features/visuals/link";
import { formatDay } from "@/lib/format";
import { pdfFileName } from "@/lib/pdf/file-name";

/** 何を渡すときの文か */
export const MESSAGE_KINDS = {
  both: "宿題と解答を渡す",
  problems: "宿題だけを渡す",
  solutions: "解答だけを渡す",
} as const;
export type MessageKind = keyof typeof MESSAGE_KINDS;

export type MessageParts = {
  /** 出した順の、問題文と解答 */
  problems: { body: string; solution: string }[];
  /** 設定で決めた、先生からの文 */
  note: string;
};

type Input = MessageParts & {
  studentName: string;
  issuedOn: string;
  dueOn: string | null;
  siteUrl: string;
};

/** Discord などに貼って生徒へ送る文。書式を使わず、どこに貼っても読めるようにする */
export function buildStudentMessage(kind: MessageKind, input: Input): string {
  const { studentName, issuedOn, dueOn, siteUrl } = input;
  const withProblems = kind !== "solutions";
  const withSolutions = kind !== "problems";
  const file = (pdf: "problems" | "solutions") => pdfFileName(pdf, studentName, issuedOn);
  const figures = input.problems.flatMap((p, i) =>
    visualLinks(
      [withProblems && p.body, withSolutions && p.solution].filter(Boolean).join("\n"),
    ).map((v) => `第${i + 1}問 ${v.title}\n${siteUrl}/v/${v.id}`),
  );
  const what = { both: "宿題と解答", problems: "宿題", solutions: "宿題の解答" }[kind];

  const sections = [
    `${studentName}さん`,
    [
      `${formatDay(issuedOn)}に出した${what}を送ります。`,
      `問題は全部で${input.problems.length}問です。`,
      withProblems && dueOn && `提出期限は${formatDay(dueOn)}です。`,
    ],
    withProblems && [
      `■ 宿題のPDF（${file("problems")}）`,
      "・1ページ目は表紙です。注意事項を読んでから始めてください。",
      "・問題は2ページ目からです。",
    ],
    withSolutions && [
      `■ 解答のPDF（${file("solutions")}）`,
      "・まず自分で解いてから開いてください。",
      "・表紙の目次で「第1問」などを押すと、その問題の解説へ移ります。",
      "・各問の右上の「目次へ戻る」を押すと、表紙に戻ります。",
    ],
    figures.length > 0 && [
      "■ 動かせる図",
      "解説の内容を、自分で動かして確かめられる図です。",
      "・PDFの中の「動かせる図」と書かれた枠を押すと、ブラウザで開きます。ログインやアプリの準備は要りません。",
      "・つまみや図を、スマホなら指で、パソコンならマウスで動かしてみてください。できる操作は図によって違います。",
      "・値を変えると図のどこが変わるかを、解説の式と見比べると分かりやすいです。",
      "・PDFの枠を押しても開かないときは、次のリンクから開いてください。",
      "",
      figures.join("\n"),
    ],
    input.note.trim(),
  ];
  return sections
    .map((s) => (Array.isArray(s) ? s.filter((line) => typeof line === "string").join("\n") : s))
    .filter(Boolean)
    .join("\n\n");
}
