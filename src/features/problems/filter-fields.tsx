"use client";

import { rankTags, unique, type ProblemFilter } from "./filter";

export function FilterFields({
  problems,
  value,
  onChange,
}: {
  problems: { subject: string; unit: string; tags: string[] }[];
  value: ProblemFilter;
  onChange: (value: ProblemFilter) => void;
}) {
  const subjects = unique(problems.map((p) => p.subject));
  const inSubject = problems.filter((p) => !value.subject || p.subject === value.subject);
  // 選択中のタグは、科目を変えて候補から外れても、外せるように残す
  const tags = unique([...rankTags(inSubject), ...value.tags]);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_9rem_11rem_10rem]">
        <input
          className="field col-span-2 sm:col-span-1"
          type="search"
          aria-label="キーワード"
          placeholder="題名と問題文から探す"
          value={value.q}
          onChange={(e) => onChange({ ...value, q: e.target.value })}
        />
        <select
          className="field"
          aria-label="科目"
          value={value.subject}
          onChange={(e) => onChange({ ...value, subject: e.target.value, unit: "" })}
        >
          <option value="">すべての科目</option>
          {subjects.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          className="field"
          aria-label="単元"
          value={value.unit}
          onChange={(e) => onChange({ ...value, unit: e.target.value })}
        >
          <option value="">すべての単元</option>
          {unique(inSubject.map((p) => p.unit)).map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
        <select
          className="field col-span-2 sm:col-span-1"
          aria-label="難易度"
          value={value.difficulty ?? ""}
          onChange={(e) =>
            onChange({ ...value, difficulty: e.target.value ? Number(e.target.value) : null })
          }
        >
          <option value="">すべての難易度</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              難易度{n}
            </option>
          ))}
        </select>
      </div>
      {tags.length > 0 && (
        <div
          role="group"
          aria-label="タグで絞り込む"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="text-sm font-bold">タグ</span>
          {tags.map((tag) => {
            const selected = value.tags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                className="chip"
                aria-pressed={selected}
                onClick={() =>
                  onChange({
                    ...value,
                    tags: selected ? value.tags.filter((t) => t !== tag) : [...value.tags, tag],
                  })
                }
              >
                {tag}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
