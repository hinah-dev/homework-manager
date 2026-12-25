import { CONTENT_CSS } from "@/components/content/content-css";
import { COPYRIGHT_NOTE, noteLines, withCommas, type Cover } from "./cover";
import { hasContentError, renderMarkdown } from "@/components/content/render-markdown";
import { renderWithQuestions } from "@/components/content/with-questions";

export const PDF_KINDS = ["problems", "solutions", "both"] as const;
export type PdfKind = (typeof PDF_KINDS)[number];
export const PDF_KIND_LABEL: Record<PdfKind, string> = {
  problems: "問題",
  solutions: "解答",
  both: "問題と解答",
};

export type PdfProblem = {
  title: string;
  /** 参考元。例: 「東大 2026年 参考」。解答の見出しの横に載せる */
  source: string;
  /** 作成者の名前。問題と解答の見出しの横に載せる。空なら載せない */
  author: string;
  body: string;
  solution: string;
};
export type PdfInput = {
  title: string;
  studentName: string;
  dueOn: string | null;
  problems: PdfProblem[];
  cover: Cover;
  onePerPage: boolean;
  /** 解答だけの冊子に、問題文も入れるか */
  withQuestions: boolean;
  /** 動かせる図のリンクに使う、このサイトのアドレス */
  siteUrl: string;
};

/** 用紙の幅から左右の余白を引いた、本文の幅 (160mm) */
export const CONTENT_WIDTH_PX = Math.floor((160 / 25.4) * 96);

/** 用紙の高さから上下の余白を引いた、本文の高さ (249mm) */
export const CONTENT_HEIGHT_PX = Math.floor((249 / 25.4) * 96);

/** PDF を作る Chromium の中だけで使う架空のアドレス。実際には通信しない */
export const ASSET_ORIGIN = "https://assets.invalid";

export class ContentError extends Error {}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const formatDate = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  return `${y}年${m}月${day}日`;
};

// 共通テストの問題冊子にならい、本文は明朝、見出しはゴシック、色は黒だけにする
const CSS = `
@page {
  size: A4;
  margin: 24mm 25mm 24mm;
  @bottom-center { content: "―  " counter(page) "  ―"; font: 10pt "Noto Serif JP"; }
}
* { box-sizing: border-box; }
body { margin: 0; color: #000; font: 10.5pt/1.95 "Noto Serif JP"; text-align: justify; line-break: strict; }
/* 表紙にはページ番号を付けない。本文は2ページ目から */
@page :first { @bottom-center { content: none; } }
.cover { break-after: page; }
.cover h1 { margin: 14mm 0 0; text-align: center; font: 700 22pt/1.5 "Noto Sans JP"; letter-spacing: .08em; }
.cover .who { width: 110mm; margin: 10mm auto 0; border-collapse: collapse; font-size: 11.5pt; line-height: 1.6; }
.cover .who :is(th, td) { padding: 2mm 4mm; border: .25mm solid #000; text-align: left; font-weight: 400; }
.cover .who th { width: 32mm; text-align: center; }
.cover h2 { margin: 10mm 0 2mm; }
.cover .box { margin: 12mm 0 0; padding: 2.5mm 4mm; border: .5mm solid #000; font: 700 10.5pt/1.7 "Noto Sans JP"; }
.cover .notes { margin: 0; padding-left: 1.6em; list-style: decimal; }
.cover .notes li { padding-left: .4em; }
/* 左から右へ、同じ大きさの枠を5つずつ並べる */
.cover .contents { display: grid; grid-template-columns: repeat(5, 1fr); gap: 2.5mm; margin: 0; padding: 0; list-style: none; }
.cover .contents a { display: block; border: .25mm solid #000; border-radius: 1mm; color: inherit; line-height: 2; text-align: center; text-decoration: none; }
.title { margin: 0; text-align: center; font: 700 13pt/1.5 "Noto Sans JP"; letter-spacing: .08em; }
.meta { display: flex; justify-content: space-between; margin: 1.5mm 0 0; padding-bottom: 1mm; border-bottom: .25mm solid #000; font-size: 9pt; line-height: 1.6; }
.meta :last-child { margin-left: auto; }
section + header { break-before: page; }
section { margin-top: 8mm; }
.cover + section { margin-top: 0; }
.keep-together { break-inside: avoid; }
/* 解答は、いつも大問ごとにページを改める */
:is(.one-per-page section, .solution) + section { break-before: page; margin-top: 0; }
h2 { margin: 0 0 3mm; font: 700 12pt/1.6 "Noto Sans JP"; break-after: avoid; }
h2 :is(.source, .author) { margin-left: .5em; font: 400 9.5pt/1.6 "Noto Serif JP"; }
h2 .back { float: right; padding: 0 2.5mm; border: .25mm solid #000; border-radius: 1mm; color: inherit; font: 400 8.5pt/1.7 "Noto Serif JP"; text-decoration: none; }
.body { padding-left: 1em; overflow-wrap: anywhere; }
.content .katex-display.wrap { text-align: left; }
.content .katex-display.wrap > .katex { text-align: left; white-space: normal; }
.content .katex-display.wrap .base { margin: .3em 0; }
${CONTENT_CSS}`;

/** 表紙の目次から移る先 */
const solutionId = (index: number) => `solution-${index + 1}`;

export function buildPdfHtml(kind: PdfKind, input: PdfInput): string {
  const sections = (field: "body" | "solution") =>
    input.problems
      .map((p, i) => {
        const options = { imageBase: `${ASSET_ORIGIN}/images/`, siteUrl: input.siteUrl };
        const content = renderMarkdown(p[field], { ...options, solution: field === "solution" });
        if (hasContentError(content)) {
          throw new ContentError(
            `「${p.title}」の${field === "body" ? "問題文" : "解答"}に、表示できない数式か画像があります。`,
          );
        }
        // 1つにまとめた冊子には前に問題があるので、解答だけの冊子に限る
        const asked = field === "solution" && kind === "solutions" && input.withQuestions;
        const body =
          (asked ? renderWithQuestions(p.body, p.solution, options) : content) +
          (content ? "" : "<p>（解答は登録されていません。）</p>");
        const source =
          field === "solution" && p.source
            ? `<span class="source">（${escapeHtml(p.source)}）</span>`
            : "";
        const author = p.author.trim()
          ? `<span class="author">作成：${escapeHtml(p.author.trim())}</span>`
          : "";
        const back = field === "solution" ? '<a class="back" href="#contents">目次へ戻る</a>' : "";
        const label = `「${p.title}」の${field === "body" ? "問題文" : "解答"}`;
        const attributes =
          field === "body" ? 'class="problem"' : `class="solution" id="${solutionId(i)}"`;
        return `<section ${attributes} data-label="${escapeHtml(label)}"><h2>${back}第${i + 1}問${source}${author}</h2><div class="body content">${body}</div></section>`;
      })
      .join("");

  // 問題と解答は同じ見出しにして、並べたときに組だと分かるようにする
  // 解答だけの冊子では、表紙と同じ内容なので省く
  const header = (suffix: string) => `<header>
<h1 class="title">${escapeHtml(input.title)}${suffix}</h1>
<p class="meta">${input.dueOn ? `<span>提出期限　${formatDate(input.dueOn)}</span>` : ""}<span>氏名　${escapeHtml(input.studentName)}</span></p>
</header>`;
  // 題名やジャンルは表紙に載せず、番号だけにする
  const contents = `<h2 id="contents">目次</h2><ul class="contents">${input.problems
    .map((_, i) => `<li><a href="#${solutionId(i)}">第${i + 1}問</a></li>`)
    .join("")}</ul>`;
  const cover = (suffix: string) => {
    const notes = [
      COPYRIGHT_NOTE,
      ...noteLines(kind === "solutions" ? input.cover.solutionNotes : input.cover.problemNotes),
    ];
    // 宿題には連絡のお願い、解答には質問のお願いを、枠で囲んで載せる
    const boxed = {
      problems: input.cover.contactNote,
      solutions: input.cover.questionNote,
      both: "",
    }[kind];
    const box = withCommas(boxed.trim());
    return `<div class="cover">
<h1>${escapeHtml(input.title)}${suffix}</h1>
<table class="who"><tr><th>氏名</th><td>${escapeHtml(input.studentName)}</td></tr>
${input.dueOn ? `<tr><th>提出期限</th><td>${formatDate(input.dueOn)}</td></tr>` : ""}</table>
${box ? `<p class="box">${escapeHtml(box)}</p>` : ""}
<h2>注意事項</h2><ol class="notes">${notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}</ol>
${kind === "problems" ? "" : contents}
</div>`;
  };
  const problems = () => header("") + sections("body");
  const solutions = () => header("　解答") + sections("solution");
  const main =
    kind === "problems"
      ? cover("") + problems()
      : kind === "solutions"
        ? cover("　解答") + sections("solution")
        : cover("") + problems() + solutions();

  return `<!doctype html><html lang="ja"><head><meta charset="utf-8">
<title>${escapeHtml(input.title)}（${PDF_KIND_LABEL[kind]}）</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="${ASSET_ORIGIN}/fonts/noto-serif-jp/400.css">
<link rel="stylesheet" href="${ASSET_ORIGIN}/fonts/noto-serif-jp/700.css">
<link rel="stylesheet" href="${ASSET_ORIGIN}/fonts/noto-sans-jp/400.css">
<link rel="stylesheet" href="${ASSET_ORIGIN}/fonts/noto-sans-jp/700.css">
<link rel="stylesheet" href="${ASSET_ORIGIN}/fonts/source-code-pro/latin-400.css">
<link rel="stylesheet" href="${ASSET_ORIGIN}/fonts/source-code-pro/latin-700.css">
<link rel="stylesheet" href="${ASSET_ORIGIN}/katex/katex.min.css">
<style>${CSS}</style></head>
<body class="${input.onePerPage ? "one-per-page" : ""}">
${main}
</body></html>`;
}
