"use client";

import { unique, type ProblemFilter } from "./filter";

export function FilterFields({
  problems,
  value,
  onChange,
}: {
  problems: { subject: string; unit: string }[];
  value: ProblemFilter;
  onChange: (value: ProblemFilter) => void;
}) {
  const subjects = unique(problems.map((p) => p.subject));
  const units = unique(
    problems.filter((p) => !value.subject || p.subject === value.subject).map((p) => p.unit),
  );
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[10rem_12rem_1fr]">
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
        {units.map((u) => (
          <option key={u}>{u}</option>
        ))}
      </select>
      <input
        className="field col-span-2 sm:col-span-1"
        type="search"
        aria-label="キーワード"
        placeholder="題名と問題文から探す"
        value={value.q}
        onChange={(e) => onChange({ ...value, q: e.target.value })}
      />
    </div>
  );
}
