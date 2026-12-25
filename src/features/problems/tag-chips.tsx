import { tagLabel } from "./filter";

/** 左に名前、右に中身を置いた1行。分類の画面で、行の頭をそろえる */
export function LabeledRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-x-3 gap-y-1.5 sm:grid-cols-[5.5rem_1fr]">
      <span className="text-sm font-bold sm:py-1">{label}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

type Props = {
  label: string;
  tags: readonly string[];
  selected: readonly string[];
  onToggle: (tag: string) => void;
  /** ジャンルのように、大きく見せるもの */
  large?: boolean;
  /** 横に添える問題の数 */
  count?: (tag: string) => number;
};

/** 押して選ぶタグの並び */
export function ChipGroup({ label, tags, selected, onToggle, large = false, count }: Props) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      {tags.map((tag) => (
        <button
          key={tag}
          type="button"
          className={large ? "chip chip-large" : "chip"}
          aria-label={tagLabel(tag)}
          aria-pressed={selected.includes(tag)}
          onClick={() => onToggle(tag)}
        >
          {tagLabel(tag)}
          {count && <span className="ml-1.5 text-xs font-normal opacity-75">{count(tag)}</span>}
        </button>
      ))}
    </div>
  );
}

/** 名前を付けた、押して選ぶタグの1行 */
export function TagChips(props: Props) {
  if (props.tags.length === 0) return null;
  return (
    <LabeledRow label={props.label}>
      <ChipGroup {...props} />
    </LabeledRow>
  );
}
