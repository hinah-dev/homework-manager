"use client";

import { TagInput } from "@/components/tag-input";
import { GRADE_TAGS, groupTags, PURPOSE_TAGS, SCHOOL_PREFIX, tagLabel } from "./filter";
import { TagChips } from "./tag-chips";

/** 用途、学年、志望校、そのほかのタグ。保存するときは1つの並びにまとめる */
export function TagField({
  value,
  candidates,
  onChange,
}: {
  value: string[];
  candidates: string[];
  onChange: (value: string[]) => void;
}) {
  const own = groupTags(value);
  const known = groupTags(candidates);
  const presets = [...own.purposes, ...own.grades];
  const toggle = (tag: string) =>
    onChange(value.includes(tag) ? value.filter((t) => t !== tag) : [...value, tag]);
  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <TagChips label="用途" tags={PURPOSE_TAGS} selected={value} onToggle={toggle} />
        <TagChips label="学年" tags={GRADE_TAGS} selected={value} onToggle={toggle} />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <TagInput
          name="志望校"
          placeholder="例: 東京大学"
          value={own.schools.map(tagLabel)}
          candidates={known.schools.map(tagLabel)}
          onChange={(schools) =>
            onChange([...presets, ...schools.map((s) => SCHOOL_PREFIX + s), ...own.others])
          }
        />
        <TagInput
          name="タグ"
          placeholder="例: 部分積分"
          value={own.others}
          candidates={known.others}
          onChange={(others) => onChange([...presets, ...own.schools, ...others])}
        />
      </div>
    </div>
  );
}
