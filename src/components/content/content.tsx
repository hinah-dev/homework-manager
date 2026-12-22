import { CONTENT_CSS } from "./content-css";
import { renderMarkdown } from "./render-markdown";

export function Content({ markdown, solution = false }: { markdown: string; solution?: boolean }) {
  // QRコードに入れるアドレス。サーバーで描くときは分からない
  const siteUrl = typeof window === "undefined" ? "" : window.location.origin;
  return (
    <>
      <style href="content" precedence="default">
        {CONTENT_CSS}
      </style>
      {/* renderMarkdown は本文中の生の HTML を出力しない */}
      <div
        className="content overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(markdown, { solution, siteUrl }) }}
      />
    </>
  );
}
