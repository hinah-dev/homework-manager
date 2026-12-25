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
/* 出題意図のような、画面だけに出す短い文 */
.content.note { color: #525252; font: 14px/1.7 "Noto Sans JP", sans-serif; text-align: left; }
.content.note p { margin: 0; text-indent: 0; white-space: pre-line; }
/* 解答に入れた問題文 */
.content .question { margin: 4mm 0 3mm; padding: 2mm 3.5mm; border: .25mm solid #000; break-after: avoid; }
.content .question > :first-child { margin-top: 0; }
.content .question > :last-child, .content .question > ol > li:last-child, .content .question > ol > li > :last-child { margin-bottom: 0; }
.content .question + h2 { margin-top: 4mm; padding-top: 0; border-top: 0; }
.content p:has(> .visual) { text-indent: 0; }
/* 冊子は黒一色だが、押せる図だけは見落とさないように色を付ける。白黒で刷っても枠と三角で分かる */
.content .visual { display: block; position: relative; margin: 4mm 0; padding: 2.5mm 4mm 3mm 17mm; border: .5mm solid #1257c4; border-left-width: 2mm; border-radius: 1.5mm; background: #e6f0ff; break-inside: avoid; color: #0b3d91; font-size: 9pt; line-height: 1.7; text-align: left; text-decoration: none; }
.content .visual::before { content: ""; position: absolute; left: 4mm; top: calc(50% - 4.5mm); width: 9mm; height: 9mm; border-radius: 50%; background: #1257c4; }
.content .visual::after { content: ""; position: absolute; left: 7.4mm; top: calc(50% - 2mm); border: 2mm solid transparent; border-right-width: 0; border-left: 3.2mm solid #fff; }
.content .visual b { font: 700 11.5pt/1.7 "Noto Sans JP", sans-serif; }
.content .visual .open { display: inline-block; margin-top: .5mm; padding: 0 3mm; border-radius: 3mm; background: #1257c4; color: #fff; font: 700 9pt/1.8 "Noto Sans JP", sans-serif; }
/* 日本語の書体は、英数字の書体にない文字だけに使われる */
.content :is(pre, code) { font-family: "Source Code Pro", "Noto Sans JP", monospace; }
.content code { padding: 0 .3em; border-radius: .6mm; background: #eee; font-size: .92em; }
.content pre { margin: 3mm 0; padding: 2.5mm 3mm; border: .25mm solid #888; border-radius: 1mm; background: #f6f6f6; box-decoration-break: clone; counter-reset: line; font-size: 9pt; line-height: 1.6; text-align: left; line-break: auto; white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 4; }
.content pre code { padding: 0; background: none; font-size: inherit; }
.content pre .line { display: block; position: relative; padding-left: 3em; break-inside: avoid; counter-increment: line; }
.content pre .line::before { content: counter(line); position: absolute; left: 0; width: 1.8em; color: #666; text-align: right; }
.content pre :is(.hljs-keyword, .hljs-built_in, .hljs-type) { font-weight: 700; }
.content pre .hljs-comment { color: #555; }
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
