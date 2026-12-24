"use client";

import { TagInput } from "@/components/tag-input";
import { GRADE_TAGS, groupTags, PURPOSE_TAGS, SCHOOL_PREFIX, tagLabel, unique } from "./filter";
import { KIND_TAGS } from "./math-fields";
import { TagChips } from "./tag-chips";

type Props = {
  value: string[];
  candidates: string[];
  onChange: (value: string[]) => void;
};

/** 分野の下に付けるテクニック。候補には、同じ分野の問題に付けたものを出す */
export function TechniqueField({
  value,
  candidates,
  inField,
  onChange,
}: Props & { inField: string[] }) {
  const own = groupTags(value).others;
  const suggested = unique([...KIND_TAGS, ...inField]);
  return (
    <TagInput
      name="テクニック"
      placeholder="例: 実数aの場合分け、留数定理"
      value={own}
      suggested={suggested}
      candidates={unique([...suggested, ...groupTags(candidates).others])}
      onChange={(techniques) =>
        onChange([...value.filter((tag) => !own.includes(tag)), ...techniques])
      }
    />
  );
}

/** 用途、学年、志望校。テクニックと同じ1つの並びにまとめて保存する */
export function TagField({ value, candidates, onChange }: Props) {
  const own = groupTags(value).schools;
  const toggle = (tag: string) =>
    onChange(value.includes(tag) ? value.filter((t) => t !== tag) : [...value, tag]);
  return (
    <div className="space-y-3">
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
    </div>
  );
}
