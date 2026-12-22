"use client";

import { TagInput } from "@/components/tag-input";
import { groupTags, SCHOOL_PREFIX, schoolName } from "./filter";
import { TagChips } from "./tag-chips";

/** 用途、志望校、そのほかのタグ。保存するときは1つの並びにまとめる */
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
  const purposes = value.filter((t) => own.purposes.includes(t));
  return (
    <div className="space-y-5">
      <TagChips
        label="用途"
        tags={own.purposes}
        selected={value}
        onToggle={(tag) =>
          onChange(value.includes(tag) ? value.filter((t) => t !== tag) : [...value, tag])
        }
      />
      <div className="grid gap-5 md:grid-cols-2">
        <TagInput
          name="志望校"
          placeholder="例: 東京大学"
          value={own.schools.map(schoolName)}
          candidates={known.schools.map(schoolName)}
          onChange={(schools) =>
            onChange([...purposes, ...schools.map((s) => SCHOOL_PREFIX + s), ...own.others])
          }
        />
        <TagInput
          name="タグ"
          placeholder="例: 部分積分"
          value={own.others}
          candidates={known.others}
          onChange={(others) => onChange([...purposes, ...own.schools, ...others])}
        />
      </div>
    </div>
  );
}
