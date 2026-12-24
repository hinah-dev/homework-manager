"use client";

import { Icon } from "@/components/icon";
import { DifficultyOptions } from "./difficulty";
import {
  EMPTY_FILTER,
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
  const filtering = JSON.stringify(value) !== JSON.stringify(EMPTY_FILTER);
  const toggle = (tag: string) =>
    onChange({
      ...value,
      tags: value.tags.includes(tag) ? value.tags.filter((t) => t !== tag) : [...value.tags, tag],
    });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input
          className="field min-w-0 flex-1 basis-72"
          type="search"
          autoComplete="off"
          aria-label="キーワード"
          placeholder="番号（No.1）、題名、出題意図、問題文から探す"
          value={value.q}
          onChange={(e) => onChange({ ...value, q: e.target.value })}
        />
        <select
          className="field w-auto"
          aria-label="難易度"
          value={value.difficulty ?? ""}
          onChange={(e) =>
            onChange({ ...value, difficulty: e.target.value ? Number(e.target.value) : null })
          }
        >
          <option value="">すべての難易度</option>
          <DifficultyOptions />
        </select>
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
        {filtering && (
          <button type="button" className="btn" onClick={() => onChange(EMPTY_FILTER)}>
            <Icon name="close" />
            検索をリセット
          </button>
        )}
      </div>
      <TagChips
        label="科目"
        tags={subjects}
        selected={[value.subject]}
        onToggle={(subject) =>
          onChange({ ...value, subject: subject === value.subject ? "" : subject, unit: "" })
        }
      />
      {(value.subject || subjects.length === 1) && (
        <TagChips
          label="単元"
          tags={unique(inSubject.map((p) => p.unit))}
          selected={[value.unit]}
          onToggle={(unit) => onChange({ ...value, unit: unit === value.unit ? "" : unit })}
        />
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
