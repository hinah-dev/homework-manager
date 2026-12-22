import { CONTENT_CSS } from "@/components/content/content-css";
import { hasContentError, renderMarkdown } from "@/components/content/render-markdown";

export const PDF_KINDS = ["problems", "solutions", "both"] as const;
export type PdfKind = (typeof PDF_KINDS)[number];
export const PDF_KIND_LABEL: Record<PdfKind, string> = {
  problems: "問題",
  solutions: "解答",
  both: "問題と解答",
};

export type PdfProblem = { title: string; body: string; solution: string };
export type PdfInput = {
  title: string;
  dueOn: string | null;
  problems: PdfProblem[];
  onePerPage: boolean;
};

/** 用紙の幅から左右の余白を引いた、本文の幅 (160mm) */
export const CONTENT_WIDTH_PX = Math.floor((160 / 25.4) * 96);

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
.title { margin: 0; text-align: center; font: 700 17pt/1.5 "Noto Sans JP"; letter-spacing: .18em; text-indent: .18em; }
.sub { margin: 1mm 0 0; text-align: center; font-size: 10.5pt; }
.name { margin: 7mm 0 0; text-align: right; }
.name span { display: inline-block; width: 52mm; border-bottom: .3mm solid #000; }
.part { margin: 10mm 0 0; text-align: center; font: 700 14pt/1.6 "Noto Sans JP"; letter-spacing: .4em; text-indent: .4em; break-after: avoid; }
.part.next { break-before: page; margin-top: 0; }
section { margin-top: 10mm; break-inside: avoid; }
.one-per-page section + section { break-before: page; margin-top: 0; }
h2 { margin: 0 0 3mm; font: 700 13pt/1.6 "Noto Sans JP"; break-after: avoid; }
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
        const html = renderMarkdown(p[field], `${ASSET_ORIGIN}/images/`);
        if (hasContentError(html)) {
          throw new ContentError(
            `「${p.title}」の${field === "body" ? "問題文" : "解答"}に、表示できない数式か画像があります。`,
          );
        }
        const body = html || "<p>（解答は登録されていません。）</p>";
        const label = `「${p.title}」の${field === "body" ? "問題文" : "解答"}`;
        return `<section data-label="${escapeHtml(label)}"><h2>第${i + 1}問</h2><div class="body content">${body}</div></section>`;
      })
      .join("");

  const main =
    kind === "problems"
      ? sections("body")
      : kind === "solutions"
        ? `<div class="part">解答</div>${sections("solution")}`
        : `${sections("body")}<div class="part next">解答</div>${sections("solution")}`;

  return `<!doctype html><html lang="ja"><head><meta charset="utf-8">
<title>${escapeHtml(input.title)}（${PDF_KIND_LABEL[kind]}）</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="${ASSET_ORIGIN}/fonts/noto-serif-jp/400.css">
<link rel="stylesheet" href="${ASSET_ORIGIN}/fonts/noto-serif-jp/700.css">
<link rel="stylesheet" href="${ASSET_ORIGIN}/fonts/noto-sans-jp/700.css">
<link rel="stylesheet" href="${ASSET_ORIGIN}/katex/katex.min.css">
<style>${CSS}</style></head>
<body class="${input.onePerPage && kind !== "solutions" ? "one-per-page" : ""}">
<h1 class="title">${escapeHtml(input.title)}</h1>
${input.dueOn ? `<p class="sub">（提出期限　${formatDate(input.dueOn)}）</p>` : ""}
${kind === "problems" ? '<p class="name">氏名　<span>&nbsp;</span></p>' : ""}
${main}
</body></html>`;
}
