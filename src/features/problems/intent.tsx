import { memo } from "react";
import { CONTENT_CSS } from "@/components/content/content-css";
import { renderMarkdown } from "@/components/content/render-markdown";

/** 出題意図。文中の LaTeX を数式にして出す */
export const Intent = memo(function Intent({ text, clamp }: { text: string; clamp?: boolean }) {
  return (
    <>
      <style href="content" precedence="default">
        {CONTENT_CSS}
      </style>
      {/* renderMarkdown は本文中の生の HTML を出力しない */}
      <div
        className={`content note ${clamp ? "line-clamp-3" : ""}`}
        dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }}
      />
    </>
  );
});
