"use client";

import { Icon } from "@/components/icon";
import { DIFFICULTIES } from "./difficulty";
import {
  EMPTY_FILTER,
  GRADE_TAGS,
  groupTags,
  isPresetTag,
  PURPOSE_TAGS,
  rankTags,
  unique,
  type ProblemFilter,
} from "./filter";
import { compareFields } from "./math-fields";
import { TagChips } from "./tag-chips";

const AUTHORS = { mine: "自分の問題", others: "ほかの先生の問題" } as const;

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
  // 科目が1つだけなら、選ばなくても分野を出す
  const subject = value.subject || (subjects.length === 1 ? subjects[0] : "");
  const inSubject = problems.filter((p) => !subject || p.subject === subject);
  const inUnit = inSubject.filter((p) => !value.unit || p.unit === value.unit);
  const schools = groupTags(unique([...rankTags(inSubject), ...value.tags])).schools;
  // 選択中のテクニックは、候補から外れても、外せるように残す
  const techniques = groupTags(unique([...rankTags(inUnit), ...value.tags])).others;
  const chosen = [...schools, ...(value.unit ? [] : techniques)].filter((t) =>
    value.tags.includes(t),
  ).length;
  const filtering = JSON.stringify(value) !== JSON.stringify(EMPTY_FILTER);
  const toggle = (tag: string) =>
    onChange({
      ...value,
      tags: value.tags.includes(tag) ? value.tags.filter((t) => t !== tag) : [...value.tags, tag],
    });

  /** 分野を選んだら、その分野にないテクニックの選択を外す */
  function pickUnit(unit: string) {
    if (unit === value.unit) return onChange({ ...value, unit: "" });
    const known = rankTags(inSubject.filter((p) => p.unit === unit));
    const tags = value.tags.filter((t) => isPresetTag(t) || known.includes(t));
    onChange({ ...value, unit, tags });
  }

  const techniqueChips = (
    <TagChips label="テクニック" tags={techniques} selected={value.tags} onToggle={toggle} />
  );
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
        onToggle={(s) => onChange({ ...value, subject: s === value.subject ? "" : s, unit: "" })}
      />
      {subject && (
        <TagChips
          label="分野"
          tags={unique(inSubject.map((p) => p.unit)).sort((a, b) => compareFields(subject, a, b))}
          selected={[value.unit]}
          onToggle={pickUnit}
        />
      )}
      {value.unit && techniqueChips}
      <TagChips
        label="難易度"
        tags={DIFFICULTIES}
        selected={value.difficulty ? [DIFFICULTIES[value.difficulty - 1]] : []}
        onToggle={(name) => {
          const level = DIFFICULTIES.findIndex((d) => d === name) + 1;
          onChange({ ...value, difficulty: level === value.difficulty ? null : level });
        }}
      />
      {problems.some((p) => !p.mine) && (
        <TagChips
          label="作成者"
          tags={Object.values(AUTHORS)}
          selected={value.author ? [AUTHORS[value.author]] : []}
          onToggle={(name) => {
            const author = name === AUTHORS.mine ? "mine" : "others";
            onChange({ ...value, author: author === value.author ? "" : author });
          }}
        />
      )}
      <TagChips label="用途" tags={PURPOSE_TAGS} selected={value.tags} onToggle={toggle} />
      <TagChips label="学年" tags={GRADE_TAGS} selected={value.tags} onToggle={toggle} />
      {(schools.length > 0 || (!value.unit && techniques.length > 0)) && (
        <details>
          <summary className="cursor-pointer text-sm text-accent">
            {value.unit ? "志望校" : "志望校とテクニック"}で絞り込む
            {chosen > 0 && `（${chosen}個を選択中）`}
          </summary>
          <div className="mt-3 space-y-3">
            <TagChips label="志望校" tags={schools} selected={value.tags} onToggle={toggle} />
            {!value.unit && techniqueChips}
          </div>
        </details>
      )}
    </div>
  );
}
