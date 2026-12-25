"use client";

import { useDeferredValue, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Content } from "@/components/content/content";
import { joinFigures, splitFigures } from "@/components/content/svg-fields";
import { insertBlock } from "@/features/visuals/link";
import { FigureFields } from "./figure-fields";
import { MarkdownField } from "./markdown-field";

export type ContentHandle = { insertBlock: (block: string) => void };

/** 問題文か解答の欄。SVG の図は文章と分けて直し、保存するときは1つにまとめる */
export function ContentCard({
  ref,
  solution = false,
  label,
  hint,
  value,
  onChange,
}: {
  ref?: Ref<ContentHandle>;
  solution?: boolean;
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [split, setSplit] = useState(() => ({ ...splitFigures(value), joined: value }));
  // 取り込みや破棄で外から変わったら、分け直す
  if (split.joined !== value) setSplit({ ...splitFigures(value), joined: value });
  const { text, figures } = split;

  function update(next: { text?: string; figures?: typeof figures }) {
    // 文章に直接貼り付けた SVG も、図の欄へ移す
    const content = splitFigures(next.text ?? text, next.figures ?? figures);
    const joined = joinFigures(content);
    setSplit({ ...content, joined });
    onChange(joined);
  }

  /** カーソルのある行の下に入れる。カーソルを置いたことがなければ、最後に入れる */
  const insert = (block: string) =>
    update({ text: insertBlock(text, block, textarea.current?.selectionEnd || null) });
  useImperativeHandle(ref, () => ({ insertBlock: insert }));

  const preview = useDeferredValue(value);
  return (
    <section className="card space-y-4" aria-label={label}>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 className="card-title">{label}</h2>
        <p className="hint">{hint}</p>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <MarkdownField
          ref={textarea}
          label={label}
          value={text}
          onChange={(text) => update({ text })}
        />
        <div role="group" aria-label={`${label}のプレビュー`} className="flex min-w-0 flex-col">
          <p className="mb-2 flex min-h-8 items-center text-sm font-bold">プリントでの見え方</p>
          <div className="min-h-56 flex-1 rounded border border-line p-5">
            {preview.trim() ? (
              <Content markdown={preview} solution={solution} />
            ) : (
              <p className="hint">左に入力すると、ここに表示されます。</p>
            )}
          </div>
        </div>
      </div>
      <FigureFields
        label={label}
        text={text}
        figures={figures}
        onChange={(figures) => update({ figures })}
        onRestore={insert}
      />
    </section>
  );
}
