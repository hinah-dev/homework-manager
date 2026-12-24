"use client";

import { Icon } from "@/components/icon";
import { DIFFICULTIES } from "./difficulty";
import {
  EMPTY_FILTER,
  GRADE_TAGS,
  groupTags,
  isPresetTag,
  PURPOSE_TAGS,
  rankTags,
  unique,
  type ProblemFilter,
} from "./filter";
import { APPLIED_MATH, APPLIED_TOPICS, compareGenres, MATH } from "./genres";
import { TagChips } from "./tag-chips";

const AUTHORS = { mine: "自分の問題", others: "ほかの先生の問題" } as const;

export function FilterFields({
  problems,
  value,
  onChange,
}: {
  problems: { subject: string; genres: string[]; tags: string[]; mine: boolean }[];
  value: ProblemFilter;
  onChange: (value: ProblemFilter) => void;
}) {
  const subjects = unique(problems.map((p) => p.subject));
  // 科目が1つだけなら、選ばなくてもジャンルを出す
  const subject = value.subject || (subjects.length === 1 ? subjects[0] : "");
  const inSubject = problems.filter((p) => !subject || p.subject === subject);
  const inGenres = (genres: string[]) =>
    inSubject.filter((p) => genres.length === 0 || genres.some((g) => p.genres.includes(g)));
  const picked = value.genres.length > 0;
  const applied = subject === MATH && value.genres.includes(APPLIED_MATH);
  const schools = groupTags(unique([...rankTags(inSubject), ...value.tags])).schools;
  // 選択中のテクニックは、候補から外れても、外せるように残す
  const techniques = groupTags(
    unique([...rankTags(inGenres(value.genres)), ...value.tags]),
  ).others.filter((t) => !(applied && APPLIED_TOPICS.includes(t)));
  const chosen = [...schools, ...(picked ? [] : techniques)].filter((t) =>
    value.tags.includes(t),
  ).length;
  const filtering = JSON.stringify(value) !== JSON.stringify(EMPTY_FILTER);
  const toggle = (tag: string) =>
    onChange({
      ...value,
      tags: value.tags.includes(tag) ? value.tags.filter((t) => t !== tag) : [...value.tags, tag],
    });

  /** ジャンルを変えたら、そのジャンルにないテクニックの選択を外す */
  function toggleGenre(genre: string) {
    const genres = value.genres.includes(genre)
      ? value.genres.filter((g) => g !== genre)
      : [...value.genres, genre];
    const known = rankTags(inGenres(genres));
    const tags = value.tags.filter((t) => isPresetTag(t) || known.includes(t));
    onChange({ ...value, genres, tags });
  }

  const techniqueChips = (
    <TagChips label="テクニック" tags={techniques} selected={value.tags} onToggle={toggle} />
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input
          className="field min-w-0 flex-1 basis-72"
          type="search"
          autoComplete="off"
          aria-label="キーワード"
          placeholder="番号（No.1）、題名、出題意図、問題文から探す"
          value={value.q}
          onChange={(e) => onChange({ ...value, q: e.target.value })}
        />
        {filtering && (
          <button type="button" className="btn" onClick={() => onChange(EMPTY_FILTER)}>
            <Icon name="close" />
            検索をリセット
          </button>
        )}
      </div>
      <div className="space-y-3 rounded-lg bg-accent-soft p-4">
        <TagChips
          large
          label="科目"
          tags={subjects}
          count={(s) => problems.filter((p) => p.subject === s).length}
          selected={[value.subject]}
          onToggle={(s) =>
            onChange({ ...value, subject: s === value.subject ? "" : s, genres: [] })
          }
        />
        {subject ? (
          <TagChips
            large
            label="ジャンル"
            tags={unique(inSubject.flatMap((p) => p.genres)).sort((a, b) =>
              compareGenres(subject, a, b),
            )}
            count={(g) => inGenres([g]).length}
            selected={value.genres}
            onToggle={toggleGenre}
          />
        ) : (
          subjects.length > 0 && <p className="hint">科目を選ぶと、ジャンルが出ます。</p>
        )}
        {applied && (
          <TagChips
            label="応用の内訳"
            tags={APPLIED_TOPICS}
            selected={value.tags}
            onToggle={toggle}
          />
        )}
        {picked && techniqueChips}
      </div>
      <div className="grid gap-x-8 gap-y-3 lg:grid-cols-2">
        <TagChips
          label="難易度"
          tags={DIFFICULTIES}
          selected={value.difficulty ? [DIFFICULTIES[value.difficulty - 1]] : []}
          onToggle={(name) => {
            const level = DIFFICULTIES.findIndex((d) => d === name) + 1;
            onChange({ ...value, difficulty: level === value.difficulty ? null : level });
          }}
        />
        <TagChips label="用途" tags={PURPOSE_TAGS} selected={value.tags} onToggle={toggle} />
        <TagChips label="学年" tags={GRADE_TAGS} selected={value.tags} onToggle={toggle} />
        {problems.some((p) => !p.mine) && (
          <TagChips
            label="作成者"
            tags={Object.values(AUTHORS)}
            selected={value.author ? [AUTHORS[value.author]] : []}
            onToggle={(name) => {
              const author = name === AUTHORS.mine ? "mine" : "others";
              onChange({ ...value, author: author === value.author ? "" : author });
            }}
          />
        )}
      </div>
      {(schools.length > 0 || (!picked && techniques.length > 0)) && (
        <details>
          <summary className="cursor-pointer text-sm text-accent">
            {picked ? "志望校" : "志望校とテクニック"}で絞り込む
            {chosen > 0 && `（${chosen}個を選択中）`}
          </summary>
          <div className="mt-3 space-y-3">
            <TagChips label="志望校" tags={schools} selected={value.tags} onToggle={toggle} />
            {!picked && techniqueChips}
          </div>
        </details>
      )}
    </div>
  );
}
