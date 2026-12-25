"use client";

import { useDeferredValue } from "react";
import { Content } from "@/components/content/content";
import { figureMark, type SvgFigure } from "@/components/content/svg-fields";

/** 文章から分けた SVG の図。1つずつ、見え方を確かめながら直す */
export function FigureFields({
  label,
  text,
  figures,
  onChange,
  onRestore,
}: {
  /** 「問題文」か「解答」 */
  label: string;
  text: string;
  figures: SvgFigure[];
  onChange: (figures: SvgFigure[]) => void;
  /** 印を消した図を、もう一度文章に入れる */
  onRestore: (mark: string) => void;
}) {
  if (figures.length === 0) return null;
  return (
    <div className="space-y-4 border-t border-line pt-4">
      <div>
        <h3 className="font-bold">{label}の図（SVG）</h3>
        <p className="hint">
          図のコードは、文章と分けてここで直します。文章の中の「{figureMark(1)}
          」のような印の場所に、図が入ります。
        </p>
      </div>
      {figures.map(({ n, svg }) => (
        <div key={n} className="grid gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label className="flex flex-1 flex-col">
              <span className="label">
                {label}
                {figureMark(n)}
              </span>
              <textarea
                className="field min-h-48 flex-1 resize-y font-mono text-xs leading-relaxed"
                spellCheck={false}
                value={svg}
                onChange={(e) =>
                  onChange(figures.map((f) => (f.n === n ? { n, svg: e.target.value } : f)))
                }
              />
            </label>
            {!text.includes(figureMark(n)) && (
              <p role="status" className="notice text-sm">
                文章に印がないため、この図は保存されません。
                <button
                  type="button"
                  className="btn btn-small"
                  onClick={() => onRestore(figureMark(n))}
                >
                  文章に戻す
                </button>
              </p>
            )}
          </div>
          <div className="rounded border border-line p-3">
            <FigurePreview svg={svg} />
          </div>
        </div>
      ))}
    </div>
  );
}

function FigurePreview({ svg }: { svg: string }) {
  return <Content markdown={useDeferredValue(svg)} />;
}
