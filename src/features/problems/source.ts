export type ProblemSource = {
  sourceSchool: string;
  sourceYear: number | null;
  /** 数値などを変えて出すときは「改」、それ以外は「参考」 */
  adapted: boolean;
};

/** 例: 「東大 2026年 参考」。参考元がなければ空 */
export function sourceLabel({ sourceSchool, sourceYear, adapted }: ProblemSource): string {
  const school = sourceSchool.trim();
  if (!school) return "";
  return [school, sourceYear && `${sourceYear}年`, adapted ? "改" : "参考"]
    .filter(Boolean)
    .join(" ");
}
