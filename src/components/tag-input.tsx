"use client";

import { useState } from "react";

const MAX_CANDIDATES = 10;

/** 入力するか候補を押して付ける。使ったものは、次から候補に出る */
export function TagInput({
  name,
  placeholder,
  value,
  candidates,
  suggested = candidates,
  onChange,
}: {
  name: string;
  placeholder: string;
  value: string[];
  candidates: string[];
  /** 何も入力していないときに出す候補 */
  suggested?: string[];
  onChange: (value: string[]) => void;
}) {
  const [text, setText] = useState("");
  const add = (input: string) => {
    const added = input.split(/[,、，]/).map((t) => t.trim());
    const next = [...new Set([...value, ...added])].filter(Boolean);
    if (next.length > value.length) onChange(next);
    setText("");
  };
  const query = text.trim().toLowerCase();
  const matched = (query ? candidates : suggested).filter(
    (c) => !value.includes(c) && c.toLowerCase().includes(query),
  );
  const shown = matched.slice(0, MAX_CANDIDATES);
  return (
    <div className="space-y-2.5">
      <label className="block">
        <span className="label">{name}（Enterか「、」で追加）</span>
        <input
          className="field"
          autoComplete="off"
          placeholder={placeholder}
          value={text}
          onChange={(e) => {
            // 変換中の「、」では区切らない
            const composing = (e.nativeEvent as InputEvent).isComposing;
            if (!composing && /[,、，]/.test(e.target.value)) add(e.target.value);
            else setText(e.target.value);
          }}
          onCompositionEnd={(e) => {
            if (/[,、，]/.test(e.currentTarget.value)) add(e.currentTarget.value);
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            add(text);
          }}
          onBlur={() => add(text)}
        />
      </label>
      {value.length > 0 && (
        <ul aria-label={`付けた${name}`} className="flex flex-wrap gap-1.5">
          {value.map((tag) => (
            <li
              key={tag}
              className="flex items-center gap-1 rounded-full bg-accent py-1 pr-1.5 pl-3 text-sm text-white"
            >
              {tag}
              <button
                type="button"
                className="cursor-pointer px-1"
                aria-label={`${name}「${tag}」を外す`}
                onClick={() => onChange(value.filter((t) => t !== tag))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {shown.length > 0 && (
        <div
          role="group"
          aria-label={`${name}の候補`}
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="hint">候補</span>
          {shown.map((tag) => (
            <button
              key={tag}
              type="button"
              className="chip"
              // 入力欄からフォーカスを外さず、書きかけの文字がタグになるのを防ぐ
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => add(tag)}
            >
              {tag}
            </button>
          ))}
          {matched.length > shown.length && (
            <span className="hint">
              ほか{matched.length - shown.length}個（文字を入れると絞り込みます）
            </span>
          )}
        </div>
      )}
    </div>
  );
}
