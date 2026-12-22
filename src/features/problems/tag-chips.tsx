import { schoolName } from "./filter";

/** 押して選ぶタグの1行 */
export function TagChips({
  label,
  tags,
  selected,
  onToggle,
}: {
  label: string;
  tags: string[];
  selected: string[];
  onToggle: (tag: string) => void;
}) {
  if (tags.length === 0) return null;
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      <span className="w-14 text-sm font-bold">{label}</span>
      {tags.map((tag) => (
        <button
          key={tag}
          type="button"
          className="chip"
          aria-pressed={selected.includes(tag)}
          onClick={() => onToggle(tag)}
        >
          {schoolName(tag)}
        </button>
      ))}
    </div>
  );
}
