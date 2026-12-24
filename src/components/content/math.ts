/** 小問の番号だけがある行。番号と同じ行から数式を始めてよい */
const ONLY_MARKER =
  /^[ \t]*(?:(?:\d{1,3}[.)]|[-*]|[(（][ \t]*(?:\d{1,2}|[ivx]+|[a-h])[ \t]*[)）])[ \t]*)?$/;

/**
 * 別行立ての数式を、$$ だけの行ではさむ形にそろえる。
 *
 * AI の出力では、$$ と式や文が同じ行に続くことが多い。Markdown では $$ だけの行でないと数式が終わらず、
 * その後の文と数式が入れ替わって表示されてしまう。\[ \] と \( \) で書かれた数式も、ここで直す。
 * コードブロックと図の中は変えない。
 */
export function normalizeMath(markdown: string): string {
  return markdown
    .replace(/\r\n?/g, "\n")
    .replace(
      /^[ \t]*(```|~~~)[^]*?^[ \t]*\1|`[^`\n]+`|<svg[\s>][^]*?<\/svg>|(?<![\\$])\$\$(?!\$)([^]*?)(?<!\\)\$\$([，、。．,.]?)|(?<!\\)\\\[([^]*?)(?<!\\)\\\]([，、。．,.]?)|(?<!\\)\\\(([^]*?)(?<!\\)\\\)/gm,
      (whole: string, fence, dollars, dollarsEnd, brackets, bracketsEnd, inline, offset, text) => {
        if (inline !== undefined) return `$${inline.trim()}$`;
        const tex: string | undefined = dollars ?? brackets;
        if (fence || tex === undefined || !tex.trim()) return whole;
        const before = text.slice(text.lastIndexOf("\n", offset - 1) + 1, offset);
        const end = offset + whole.length;
        const lineEnd = text.indexOf("\n", end);
        const after = text.slice(end, lineEnd < 0 ? undefined : lineEnd);
        const startsLine = ONLY_MARKER.test(before);
        // 表や文の途中に1行で書かれた $$ は、文中の数式のままにする
        if (dollars !== undefined && !tex.includes("\n") && !startsLine && after.trim()) {
          return whole;
        }
        const indent = before.match(/^[ \t]*/)![0];
        const punctuation = dollarsEnd || bracketsEnd || "";
        return `${startsLine ? "" : `\n${indent}`}$$\n${indent}${tex.trim()}${punctuation}\n${indent}$$${
          after.trim() ? `\n${indent}` : ""
        }`;
      },
    );
}
