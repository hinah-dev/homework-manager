"use client";

import { useState } from "react";
import { groupTags, isPresetTag } from "./filter";
import { TagChips } from "./tag-chips";

const MAX_CANDIDATES = 20;

export function TagField({
  value,
  candidates,
  onChange,
}: {
  value: string[];
  candidates: string[];
  onChange: (value: string[]) => void;
}) {
  const [text, setText] = useState("");
  const add = (input: string) => {
    const added = input.split(/[,、，]/).map((t) => t.trim());
    const next = [...new Set([...value, ...added])].filter(Boolean);
    if (next.length > value.length) onChange(next);
    setText("");
  };
  const toggle = (tag: string) =>
    onChange(value.includes(tag) ? value.filter((t) => t !== tag) : [...value, tag]);
  const presets = groupTags([...candidates, ...value]);
  const others = value.filter((t) => !isPresetTag(t));
  const query = text.trim().toLowerCase();
  const shown = candidates
    .filter((c) => !isPresetTag(c) && !value.includes(c) && c.toLowerCase().includes(query))
    .slice(0, MAX_CANDIDATES);
  return (
    <div className="space-y-2.5">
      <TagChips label="用途" tags={presets.purposes} selected={value} onToggle={toggle} />
      <TagChips label="志望校レベル" tags={presets.levels} selected={value} onToggle={toggle} />
      <label className="block">
        <span className="label">
          タグ（Enterか「、」で追加。「志望校：〇〇大」と入れると志望校レベルに加わります）
        </span>
        <input
          className="field"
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
      {others.length > 0 && (
        <ul aria-label="付けたタグ" className="flex flex-wrap gap-1.5">
          {others.map((tag) => (
            <li
              key={tag}
              className="flex items-center gap-1 rounded-full bg-accent py-1 pr-1.5 pl-3 text-sm text-white"
            >
              {tag}
              <button
                type="button"
                className="cursor-pointer px-1"
                aria-label={`タグ「${tag}」を外す`}
                onClick={() => onChange(value.filter((t) => t !== tag))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {shown.length > 0 && (
        <div role="group" aria-label="タグの候補" className="flex flex-wrap items-center gap-1.5">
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
        </div>
      )}
    </div>
  );
}
