import { CONTENT_CSS } from "@/components/content/content-css";
import { copyrightNote, noteLines, type Cover } from "./cover";
import { hasContentError, renderMarkdown } from "@/components/content/render-markdown";

export const PDF_KINDS = ["problems", "solutions", "both"] as const;
export type PdfKind = (typeof PDF_KINDS)[number];
export const PDF_KIND_LABEL: Record<PdfKind, string> = {
  problems: "問題",
  solutions: "解答",
  both: "問題と解答",
};

export type PdfProblem = {
  title: string;
  /** 表紙の問題一覧に出す科目と単元 */
  category: string;
  body: string;
  solution: string;
};
export type PdfInput = {
  title: string;
  studentName: string;
  dueOn: string | null;
  problems: PdfProblem[];
  cover: Cover;
  /** 作った日時 */
  issuedOn: string;
  onePerPage: boolean;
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
.cover .list { margin: 0; padding: 0; list-style: none; border-top: .25mm solid #000; }
.cover .list li { display: flex; gap: 2em; padding: .8mm 2mm; border-bottom: .1mm solid #000; }
.cover .list li:last-child { border-bottom: .25mm solid #000; }
.cover .list.many { columns: 2; column-gap: 8mm; }
.cover .list.many li { break-inside: avoid; font-size: 9pt; }
.cover .contact { margin: 4mm 0 0; padding: 2.5mm 4mm; border: .5mm solid #000; font: 700 10.5pt/1.7 "Noto Sans JP"; }
.cover .notes { margin: 0; padding-left: 1.6em; list-style: decimal; }
.cover .notes li { padding-left: .4em; }
.cover .copyright { margin: 8mm 0 0; text-align: center; font-size: 9pt; }
.title { margin: 0; text-align: center; font: 700 13pt/1.5 "Noto Sans JP"; letter-spacing: .08em; }
.meta { display: flex; justify-content: space-between; margin: 1.5mm 0 0; padding-bottom: 1mm; border-bottom: .25mm solid #000; font-size: 9pt; line-height: 1.6; }
.meta :last-child { margin-left: auto; }
section + header { break-before: page; }
section { margin-top: 8mm; }
.keep-together { break-inside: avoid; }
.one-per-page section + section { break-before: page; margin-top: 0; }
h2 { margin: 0 0 3mm; font: 700 12pt/1.6 "Noto Sans JP"; break-after: avoid; }
.body { padding-left: 1em; overflow-wrap: anywhere; }
.body pre { white-space: pre-wrap; }
.content .katex-display.wrap { text-align: left; }
.content .katex-display.wrap > .katex { text-align: left; white-space: normal; }
.content .katex-display.wrap .base { margin: .3em 0; }
${CONTENT_CSS}`;

export function buildPdfHtml(kind: PdfKind, input: PdfInput): string {
  const sections = (field: "body" | "solution") =>
    input.problems
      .map((p, i) => {
        const html = renderMarkdown(p[field], {
          solution: field === "solution",
          imageBase: `${ASSET_ORIGIN}/images/`,
        });
        if (hasContentError(html)) {
          throw new ContentError(
            `「${p.title}」の${field === "body" ? "問題文" : "解答"}に、表示できない数式か画像があります。`,
          );
        }
        const body = html || "<p>（解答は登録されていません。）</p>";
        const label = `「${p.title}」の${field === "body" ? "問題文" : "解答"}`;
        return `<section class="${field === "body" ? "problem" : "solution"}" data-label="${escapeHtml(label)}"><h2>第${i + 1}問</h2><div class="body content">${body}</div></section>`;
      })
      .join("");

  // 問題と解答は同じ見出しにして、並べたときに組だと分かるようにする
  const header = (suffix: string) => `<header>
<h1 class="title">${escapeHtml(input.title)}${suffix}</h1>
<p class="meta">${input.dueOn ? `<span>提出期限　${formatDate(input.dueOn)}</span>` : ""}<span>氏名　${escapeHtml(input.studentName)}</span></p>
</header>`;
  // 著作権の注意は、設定で本名を登録したときだけ載せる
  const owner = input.cover.fullName.trim();
  const cover = (suffix: string) => {
    const notes = noteLines(
      kind === "solutions" ? input.cover.solutionNotes : input.cover.problemNotes,
    );
    if (owner) notes.push(copyrightNote(owner));
    const contact = kind === "problems" ? input.cover.contactNote.trim() : "";
    const year = new Intl.DateTimeFormat("en", { timeZone: "Asia/Tokyo", year: "numeric" });
    return `<div class="cover">
<h1>${escapeHtml(input.title)}${suffix}</h1>
<table class="who"><tr><th>氏名</th><td>${escapeHtml(input.studentName)}</td></tr>
${input.dueOn ? `<tr><th>提出期限</th><td>${formatDate(input.dueOn)}</td></tr>` : ""}</table>
<h2>問題一覧</h2>
<ol class="list${input.problems.length > 8 ? " many" : ""}">${input.problems
      .map((p, i) => `<li><span>第${i + 1}問</span><span>${escapeHtml(p.category)}</span></li>`)
      .join("")}</ol>
${contact ? `<p class="contact">${escapeHtml(contact)}</p>` : ""}
${notes.length > 0 ? `<h2>注意事項</h2><ol class="notes">${notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}</ol>` : ""}
${owner ? `<p class="copyright">© ${year.format(new Date(input.issuedOn))} ${escapeHtml(owner)}</p>` : ""}
</div>`;
  };
  const problems = () => header("") + sections("body");
  const solutions = () => header("　解答") + sections("solution");
  const main =
    kind === "problems"
      ? cover("") + problems()
      : kind === "solutions"
        ? cover("　解答") + solutions()
        : cover("") + problems() + solutions();

  return `<!doctype html><html lang="ja"><head><meta charset="utf-8">
<title>${escapeHtml(input.title)}（${PDF_KIND_LABEL[kind]}）</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="${ASSET_ORIGIN}/fonts/noto-serif-jp/400.css">
<link rel="stylesheet" href="${ASSET_ORIGIN}/fonts/noto-serif-jp/700.css">
<link rel="stylesheet" href="${ASSET_ORIGIN}/fonts/noto-sans-jp/700.css">
<link rel="stylesheet" href="${ASSET_ORIGIN}/katex/katex.min.css">
<style>${CSS}</style></head>
<body class="${input.onePerPage && kind !== "solutions" ? "one-per-page" : ""}">
${main}
</body></html>`;
}
