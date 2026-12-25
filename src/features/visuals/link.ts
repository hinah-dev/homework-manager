import { VISUAL_SCHEME } from "@/components/content/render-markdown";

/** 解答に入れる記法。`[動かせる図：題名](visual:番号)` */
export const visualLink = (id: string, title: string) =>
  `[動かせる図：${title.replace(/[[\]\\\n$*_`<>]/g, " ").trim()}](${VISUAL_SCHEME}${id})`;

/** 解答に入っている図の番号。出てくる順 */
export const visualIds = (markdown: string) => [
  ...new Set(
    [...markdown.matchAll(new RegExp(`\\(${VISUAL_SCHEME}([0-9a-f-]{36})\\)`, "g"))].map(
      (m) => m[1],
    ),
  ),
];

/** 図へのリンクの、番号と題名。出てくる順 */
export function visualLinks(markdown: string): { id: string; title: string }[] {
  const link = new RegExp(`\\[([^\\]\\n]*)\\]\\(${VISUAL_SCHEME}([0-9a-f-]{36})\\)`, "g");
  const titles = new Map<string, string>();
  for (const [, title, id] of markdown.matchAll(link)) {
    if (!titles.has(id)) titles.set(id, title.replace(/^動かせる図[：:]\s*/, ""));
  }
  return [...titles].map(([id, title]) => ({ id, title }));
}

/** 置く行の下に入れる。行を決めていなければ最後に入れる */
export function insertBlock(text: string, block: string, cursor: number | null): string {
  const lineEnd = cursor === null ? -1 : text.indexOf("\n", cursor);
  const at = lineEnd === -1 ? text.length : lineEnd;
  return [text.slice(0, at).trimEnd(), block, text.slice(at).replace(/^\n+/, "")]
    .filter(Boolean)
    .join("\n\n");
}
