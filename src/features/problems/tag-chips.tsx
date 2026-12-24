import { tagLabel } from "./filter";

/** 押して選ぶタグの1行 */
export function TagChips({
  label,
  hideLabel = false,
  tags,
  selected,
  onToggle,
}: {
  label: string;
  hideLabel?: boolean;
  tags: readonly string[];
  selected: string[];
  onToggle: (tag: string) => void;
}) {
  if (tags.length === 0) return null;
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      {!hideLabel && <span className="w-20 text-sm font-bold">{label}</span>}
      {tags.map((tag) => (
        <button
          key={tag}
          type="button"
          className="chip"
          aria-pressed={selected.includes(tag)}
          onClick={() => onToggle(tag)}
        >
          {tagLabel(tag)}
        </button>
      ))}
    </div>
  );
}
