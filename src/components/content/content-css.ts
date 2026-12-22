/** 問題文と解答の見た目。画面のプレビューと PDF の両方で使う */
export const CONTENT_CSS = `
@counter-style paren { system: extends decimal; prefix: "("; suffix: ") "; }
@counter-style paren-roman { system: extends lower-roman; prefix: "("; suffix: ") "; }
@counter-style paren-alpha { system: extends lower-alpha; prefix: "("; suffix: ") "; }
.content { color: #000; font: 10.5pt/1.95 "Noto Serif JP", serif; text-align: justify; line-break: strict; }
.content > :first-child { margin-top: 0; }
.content p { margin: 0 0 1.5mm; text-indent: 1em; }
.content li > p, .content p:has(> img:only-child) { text-indent: 0; }
.content :is(h1, h2, h3, h4) { margin: 4mm 0 2mm; font: 700 10.5pt/1.8 "Noto Sans JP", sans-serif; }
/* 理論と解説などの境目 */
.content h2:not(:first-child) { margin-top: 6mm; padding-top: 4mm; border-top: .25mm solid #000; }
.content hr { margin: 6mm 0; border: 0; border-top: .25mm solid #000; }
.content hr:has(+ h2) { display: none; }
.content ol { margin: 2.5mm 0; padding-left: 2.2em; list-style: paren; }
.content :is(ol ol, ol.roman) { list-style: paren-roman; }
.content ol.alpha { list-style: paren-alpha; }
.content li > p:last-child { margin-bottom: 0; }
.content ul { margin: 2.5mm 0; padding-left: 1.6em; list-style: disc; }
.content li { margin-bottom: 2mm; padding-left: .2em; }
.content img { display: block; max-width: 80%; max-height: 90mm; margin: 4mm auto; }
.content svg.figure { display: block; width: 90mm; max-width: 100%; max-height: 80mm; margin: 4mm auto; break-inside: avoid; overflow: visible; font: 12px "Noto Serif JP", serif; }
.content p:has(> .visual) { text-indent: 0; }
.content .visual { display: block; margin: 3mm 0; padding: 2mm 4mm; border: .25mm solid #000; break-inside: avoid; color: #000; font-size: 9pt; line-height: 1.7; text-align: left; text-decoration: none; }
.content .visual b { font: 700 10.5pt/1.7 "Noto Sans JP", sans-serif; }
.content table { margin: 4mm auto; border-collapse: collapse; }
.content :is(th, td) { padding: 1mm 4mm; border: .25mm solid #000; font-weight: 400; }
.content blockquote { margin: 3mm 0; padding: 2.5mm 4mm; border: .25mm solid #000; }
/* KaTeX の書体には日本語がない。サーバーには日本語の書体がないので、ここで指定しないと□になる */
.content .katex { font-family: KaTeX_Main, "Noto Serif JP", serif; font-size: 1.08em; }
.content .katex .cjk_fallback { font-family: "Noto Serif JP", serif; }
.content .katex .glue { font: 400 .926em "Noto Serif JP", serif; }
.content .katex .textsf { font-family: KaTeX_SansSerif, "Noto Sans JP", sans-serif; }
.content .katex-display { margin: 3mm 0; break-inside: avoid; }
.content .content-error { color: #c00; }
`;
