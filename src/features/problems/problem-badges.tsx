import { difficultyName } from "./difficulty";
import { groupTags, tagLabel } from "./filter";
import type { ProblemRow } from "./queries";
import { sourceLabel } from "./source";
import { subjectColor } from "./subject-color";

/** 一覧に出すタグの数。残りは数だけを出す */
const MAX_TAGS = 3;

/** 科目、単元、学年、用途を大きく出し、難易度やタグは小さくまとめる */
export function ProblemBadges({ problem: p }: { problem: ProblemRow }) {
  const { purposes, grades, schools, others } = groupTags(p.tags);
  return (
    <span className="block space-y-2">
      <span className="flex flex-wrap items-center gap-2">
        <span className={`fact text-white ${subjectColor(p.subject).badge}`}>{p.subject}</span>
        <span className="fact border border-neutral-500">{p.unit}</span>
        {grades.map((tag) => (
          <span key={tag} className="fact bg-neutral-700 text-white">
            {tagLabel(tag)}
          </span>
        ))}
        {purposes.map((tag) => (
          <span
            key={tag}
            className={`fact ${tag === "編入" ? "bg-violet-100 text-violet-800" : "bg-green-100 text-green-800"}`}
          >
            {tag}
          </span>
        ))}
      </span>
      <span className="flex flex-wrap items-center gap-1.5">
        {!p.mine && <span className="badge badge-tag">作成：{p.author || "名前なし"}</span>}
        {p.mine && p.shared && <span className="badge badge-tag">共有中</span>}
        {p.difficulty && <span className="badge">難易度：{difficultyName(p.difficulty)}</span>}
        {p.sourceSchool && <span className="badge">{sourceLabel(p)}</span>}
        {[...schools, ...others.slice(0, MAX_TAGS)].map((tag) => (
          <span key={tag} className="badge badge-outline">
            {tagLabel(tag)}
          </span>
        ))}
        {others.length > MAX_TAGS && <span className="hint">ほか{others.length - MAX_TAGS}個</span>}
      </span>
      {p.intent && <span className="hint line-clamp-2">出題意図：{p.intent}</span>}
    </span>
  );
}
