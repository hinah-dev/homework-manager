/** 解答を分ける見出し。【理論】のように、行に見出しだけが書かれている */
const PART = /^[ \t]*(?:#{1,6}[ \t]+)?(\*\*)?【([^【】]{1,20})】\1[ \t]*$/;

/** 解答の【理論】【解説】などを、Markdown の見出しにする。区切り線は見た目 (CSS) で付ける */
export function normalizeParts(markdown: string): string {
  let fenced = false;
  return markdown
    .split("\n")
    .map((line) => {
      if (/^[ \t]*(```|~~~)/.test(line)) fenced = !fenced;
      const name = fenced ? undefined : line.match(PART)?.[2];
      return name ? `\n## 【${name}】\n` : line;
    })
    .join("\n");
}
