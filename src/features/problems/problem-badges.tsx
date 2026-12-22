import { difficultyName } from "./difficulty";
import { schoolName } from "./filter";
import type { ProblemRow } from "./queries";
import { sourceLabel } from "./source";

/** 科目、単元、難易度、タグ */
export function ProblemBadges({ problem: p }: { problem: ProblemRow }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <span className="badge">
        {p.subject} / {p.unit}
      </span>
      {p.difficulty && <span className="badge">難易度：{difficultyName(p.difficulty)}</span>}
      {p.sourceSchool && <span className="badge badge-source">{sourceLabel(p)}</span>}
      {p.tags.map((tag) => (
        <span key={tag} className="badge badge-tag">
          {schoolName(tag)}
        </span>
      ))}
    </span>
  );
}
