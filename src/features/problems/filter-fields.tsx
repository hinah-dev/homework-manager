"use client";

import { DifficultyOptions } from "./difficulty";
import {
  GRADE_TAGS,
  groupTags,
  PURPOSE_TAGS,
  rankTags,
  unique,
  type ProblemFilter,
} from "./filter";
import { TagChips } from "./tag-chips";

export function FilterFields({
  problems,
  value,
  onChange,
}: {
  problems: { subject: string; unit: string; tags: string[]; mine: boolean }[];
  value: ProblemFilter;
  onChange: (value: ProblemFilter) => void;
}) {
  const subjects = unique(problems.map((p) => p.subject));
  const inSubject = problems.filter((p) => !value.subject || p.subject === value.subject);
  // 選択中のタグは、科目を変えて候補から外れても、外せるように残す
  const groups = groupTags(unique([...rankTags(inSubject), ...value.tags]));
  const chosen = [...groups.schools, ...groups.others].filter((t) => value.tags.includes(t)).length;
  const toggle = (tag: string) =>
    onChange({
      ...value,
      tags: value.tags.includes(tag) ? value.tags.filter((t) => t !== tag) : [...value.tags, tag],
    });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_9rem_11rem_10rem]">
        <input
          className="field col-span-2 sm:col-span-1"
          type="search"
          autoComplete="off"
          aria-label="キーワード"
          placeholder="番号（No.1）、題名、出題意図、問題文から探す"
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
          <DifficultyOptions />
        </select>
      </div>
      {problems.some((p) => !p.mine) && (
        <select
          className="field w-auto"
          aria-label="作成者"
          value={value.author}
          onChange={(e) =>
            onChange({ ...value, author: e.target.value as ProblemFilter["author"] })
          }
        >
          <option value="">すべての先生の問題</option>
          <option value="mine">自分の問題</option>
          <option value="others">ほかの先生の問題</option>
        </select>
      )}
      <TagChips label="用途" tags={PURPOSE_TAGS} selected={value.tags} onToggle={toggle} />
      <TagChips label="学年" tags={GRADE_TAGS} selected={value.tags} onToggle={toggle} />
      {(groups.schools.length > 0 || groups.others.length > 0) && (
        <details>
          <summary className="cursor-pointer text-sm text-accent">
            志望校とタグで絞り込む{chosen > 0 && `（${chosen}個を選択中）`}
          </summary>
          <div className="mt-3 space-y-3">
            <TagChips
              label="志望校"
              tags={groups.schools}
              selected={value.tags}
              onToggle={toggle}
            />
            <TagChips label="タグ" tags={groups.others} selected={value.tags} onToggle={toggle} />
          </div>
        </details>
      )}
    </div>
  );
}
