"use client";

import { memo, useEffect, useRef, useState } from "react";
import { Content } from "@/components/content/content";
import { Icon } from "@/components/icon";

/** この高さまでは、切らずにすべて出す */
const WHOLE_EM = 20;
/** それより長い問題文の、閉じているときの高さ */
const CUT_EM = 14;

/** 数式の組版は重いので、絞り込みの文字を打つたびにやり直さない */
const Body = memo(Content);

/** 一覧に出す問題文。長ければ途中で切り、押すと最後まで出す */
export function ProblemPreview({
  title,
  body,
  opened,
  onToggle,
}: {
  title: string;
  body: string;
  opened: boolean;
  onToggle: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [long, setLong] = useState(false);

  useEffect(() => {
    const element = box.current;
    const content = element?.querySelector(".content");
    if (!element || !content) return;
    const limit = parseFloat(getComputedStyle(element).fontSize) * WHOLE_EM;
    const observer = new ResizeObserver(() =>
      setLong(content.scrollHeight > limit + 1 || content.scrollWidth > content.clientWidth + 1),
    );
    observer.observe(content);
    return () => observer.disconnect();
  }, [body]);

  const full = opened && long;
  return (
    // 閉じている間は、上に重なるリンクで問題が開く。開いたら、横に長い数式を動かせるようにする
    <div className={`basis-full ${full ? "relative z-10 cursor-auto" : ""}`}>
      <div
        ref={box}
        className="relative overflow-hidden"
        style={full ? undefined : { maxHeight: `${long ? CUT_EM : WHOLE_EM}em` }}
      >
        <Body markdown={body} />
        {long && !full && (
          <div className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-white to-transparent" />
        )}
      </div>
      {long && (
        <button
          type="button"
          className="btn btn-small relative z-10 mt-2 w-full"
          aria-expanded={full}
          aria-label={`「${title}」の問題文を${full ? "閉じる" : "下まで表示"}`}
          onClick={onToggle}
        >
          <Icon name={full ? "up" : "down"} />
          {full ? "閉じる" : "下まで表示"}
        </button>
      )}
    </div>
  );
}
