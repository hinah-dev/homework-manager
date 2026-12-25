"use client";

import { Icon } from "@/components/icon";
import { SORT_KEYS, type Sort, type SortKey } from "./sort";

export function SortFields({ value, onChange }: { value: Sort; onChange: (value: Sort) => void }) {
  return (
    <span className="flex items-center gap-2">
      <select
        className="field w-auto py-1 text-sm"
        aria-label="並べ替え"
        value={value.key}
        onChange={(e) => onChange({ ...value, key: e.target.value as SortKey })}
      >
        {Object.entries(SORT_KEYS).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="btn btn-small"
        title="押すと、昇順と降順が入れ替わります"
        onClick={() => onChange({ ...value, descending: !value.descending })}
      >
        <Icon name={value.descending ? "down" : "up"} />
        {value.descending ? "降順" : "昇順"}
      </button>
    </span>
  );
}
