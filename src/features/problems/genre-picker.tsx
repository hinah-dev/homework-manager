"use client";

import { useState } from "react";
import { TagInput } from "@/components/tag-input";
import type { ProblemInput } from "./actions";
import { groupTags, unique } from "./filter";
import {
  APPLIED_MATH,
  APPLIED_TOPICS,
  genresOf,
  KIND_TAGS,
  MATH,
  MATH_GENRES,
  type Genre,
} from "./genres";
import { ChipGroup, TagChips } from "./tag-chips";

/** 科目、ジャンル、テクニックの順に選ぶ。数学のジャンルは、決まった中から選ぶ */
export function GenrePicker({
  value,
  known,
  tags,
  onChange,
}: {
  value: ProblemInput;
  known: Genre[];
  tags: string[];
  onChange: (patch: Partial<ProblemInput>) => void;
}) {
  const { subject, genres } = value;
  const isMath = subject === MATH;
  const subjects = unique([MATH, ...known.map((g) => g.subject)]);
  const [adding, setAdding] = useState(() => subject !== "" && !subjects.includes(subject));
  const applied = isMath && genres.includes(APPLIED_MATH);
  const unknown = isMath ? genres.filter((g) => !MATH_GENRES.includes(g)) : [];

  // 応用数学を選んでいる間は、内訳をテクニックと分けて出す
  const isTechnique = (tag: string) => !(applied && APPLIED_TOPICS.includes(tag));
  const techniques = groupTags(value.tags).others.filter(isTechnique);
  const suggested = unique([
    ...KIND_TAGS,
    ...known
      .filter((g) => g.subject === subject && genres.includes(g.genre))
      .flatMap((g) => g.tags)
      .filter(isTechnique),
  ]);

  function pickSubject(next: string) {
    setAdding(false);
    // 前の科目のジャンルを残さない
    if (next !== subject) onChange({ subject: next, genres: [] });
  }

  function toggleGenre(genre: string) {
    if (!genres.includes(genre)) return onChange({ genres: [...genres, genre] });
    onChange({
      genres: genres.filter((g) => g !== genre),
      ...(isMath &&
        genre === APPLIED_MATH && {
          tags: value.tags.filter((t) => !APPLIED_TOPICS.includes(t)),
        }),
    });
  }

  const topics = APPLIED_TOPICS.filter((t) => value.tags.includes(t)).join("、");
  const genreNames = genres.map((g) =>
    applied && topics && g === APPLIED_MATH ? `${g}（${topics}）` : g,
  );
  const path = [subject, genreNames.join("、"), techniques.join("、")].filter(Boolean);
  return (
    <div className="space-y-6">
      <p className="rounded bg-accent-soft px-3 py-2 font-bold text-accent-dark">
        {path.length > 0 ? path.join(" ＞ ") : "科目、ジャンル、テクニックの順に選んでください。"}
      </p>
      <Step n={1} title="科目">
        <div className="flex flex-wrap items-center gap-1.5">
          <ChipGroup
            large
            label="科目"
            tags={subjects}
            selected={adding ? [] : [subject]}
            onToggle={pickSubject}
          />
          <button
            type="button"
            className="chip chip-large"
            aria-pressed={adding}
            onClick={() => {
              if (adding) return;
              setAdding(true);
              onChange({ subject: "", genres: [] });
            }}
          >
            ほかの科目
          </button>
        </div>
        {adding && (
          <input
            className="field max-w-64"
            aria-label="ほかの科目の名前"
            placeholder="例: 情報"
            value={subject}
            onChange={(e) => onChange({ subject: e.target.value })}
          />
        )}
      </Step>
      <Step n={2} title="ジャンル" note="いくつでも選べます">
        {unknown.length > 0 && (
          <p role="status" className="notice text-sm">
            「{unknown.join("」「")}」は今のジャンルにありません。下から選び直してください。
            <button
              type="button"
              className="btn btn-small"
              onClick={() => onChange({ genres: genres.filter((g) => MATH_GENRES.includes(g)) })}
            >
              外す
            </button>
          </p>
        )}
        {isMath ? (
          <ChipGroup
            large
            label="ジャンル"
            tags={MATH_GENRES}
            selected={genres}
            onToggle={toggleGenre}
          />
        ) : subject ? (
          <TagInput
            name="ジャンル"
            placeholder="例: 力学"
            value={genres}
            candidates={genresOf(subject, known)}
            onChange={(genres) => onChange({ genres })}
          />
        ) : (
          <p className="hint">先に科目を選んでください。</p>
        )}
        {applied && (
          <TagChips
            label="応用の内訳"
            tags={APPLIED_TOPICS}
            selected={value.tags}
            onToggle={(topic) =>
              onChange({
                tags: value.tags.includes(topic)
                  ? value.tags.filter((t) => t !== topic)
                  : [...value.tags, topic],
              })
            }
          />
        )}
      </Step>
      <Step n={3} title="テクニック" note="解き方や条件。なくてもかまいません">
        <TagInput
          name="テクニック"
          placeholder="例: 実数aの場合分け、留数定理"
          value={techniques}
          suggested={suggested}
          candidates={unique([...suggested, ...groupTags(tags).others.filter(isTechnique)])}
          onChange={(next) =>
            onChange({ tags: [...value.tags.filter((t) => !techniques.includes(t)), ...next] })
          }
        />
      </Step>
    </div>
  );
}

function Step({
  n,
  title,
  note,
  children,
}: {
  n: number;
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-3">
      <span className="step">{n}</span>
      <div className="min-w-0 space-y-3">
        <h3 className="font-bold">
          {title}
          {note && <span className="hint ml-2 font-normal">{note}</span>}
        </h3>
        {children}
      </div>
    </div>
  );
}
