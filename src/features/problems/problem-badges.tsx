import { difficultyName } from "./difficulty";
import { groupTags, tagLabel } from "./filter";
import type { ProblemRow } from "./queries";
import { sourceLabel } from "./source";
import { subjectColor } from "./subject-color";

/** 一覧に出すテクニックの数。残りは数だけを出し、プレビューですべて見せる */
const MAX_TECHNIQUES = 3;

/** 科目とジャンルを大きく、難易度などを次の行に、テクニックをその下に出す */
export function ProblemBadges({ problem: p, all = false }: { problem: ProblemRow; all?: boolean }) {
  const { purposes, grades, schools, others } = groupTags(p.tags);
  const techniques = all ? others : others.slice(0, MAX_TECHNIQUES);
  return (
    <span className="block space-y-2">
      <span className="flex flex-wrap items-center gap-1.5">
        <span className={`fact text-white ${subjectColor(p.subject).badge}`}>{p.subject}</span>
        {p.genres.map((genre) => (
          <span key={genre} className="fact border border-neutral-500">
            {genre}
          </span>
        ))}
      </span>
      {techniques.length > 0 && (
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="hint">テクニック</span>
          {techniques.map((tag) => (
            <span key={tag} className="badge badge-outline">
              {tag}
            </span>
          ))}
          {others.length > techniques.length && (
            <span className="hint">ほか{others.length - techniques.length}個</span>
          )}
        </span>
      )}
      <span className="flex flex-wrap items-center gap-1.5">
        {p.difficulty && (
          <span className="badge font-bold">難易度：{difficultyName(p.difficulty)}</span>
        )}
        {purposes.map((tag) => (
          <span key={tag} className={`badge ${tag === "編入" ? "badge-transfer" : "badge-exam"}`}>
            {tag}
          </span>
        ))}
        {[...grades, ...schools].map((tag) => (
          <span key={tag} className="badge">
            {tagLabel(tag)}
          </span>
        ))}
        {p.sourceSchool && <span className="badge">参考元：{sourceLabel(p)}</span>}
        {!p.mine && <span className="badge badge-tag">作成：{p.author || "名前なし"}</span>}
        {p.mine && p.shared && <span className="badge badge-tag">共有中</span>}
      </span>
      {p.intent && (
        <span className={`hint block ${all ? "whitespace-pre-line" : "line-clamp-2"}`}>
          出題意図：{p.intent}
        </span>
      )}
    </span>
  );
}
