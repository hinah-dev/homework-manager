"use client";

import { TagInput } from "@/components/tag-input";
import { GRADE_TAGS, groupTags, PURPOSE_TAGS, SCHOOL_PREFIX, tagLabel } from "./filter";
import { TagChips } from "./tag-chips";

/** 用途、学年、志望校。テクニックと同じ1つの並びにまとめて保存する */
export function TagField({
  value,
  candidates,
  onChange,
}: {
  value: string[];
  candidates: string[];
  onChange: (value: string[]) => void;
}) {
  const own = groupTags(value).schools;
  const toggle = (tag: string) =>
    onChange(value.includes(tag) ? value.filter((t) => t !== tag) : [...value, tag]);
  return (
    <>
      <TagChips label="用途" tags={PURPOSE_TAGS} selected={value} onToggle={toggle} />
      <TagChips label="学年" tags={GRADE_TAGS} selected={value} onToggle={toggle} />
      <TagInput
        name="志望校"
        placeholder="例: 東京大学"
        value={own.map(tagLabel)}
        candidates={groupTags(candidates).schools.map(tagLabel)}
        onChange={(schools) =>
          onChange([
            ...value.filter((tag) => !own.includes(tag)),
            ...schools.map((school) => SCHOOL_PREFIX + school),
          ])
        }
      />
    </>
  );
}
