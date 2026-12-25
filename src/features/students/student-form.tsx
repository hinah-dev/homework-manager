"use client";

import { useActionState, useState } from "react";
import { flushSync } from "react-dom";
import { Spinner } from "@/components/loading";
import { TagInput } from "@/components/tag-input";
import { groupTags, SCHOOL_PREFIX, tagLabel } from "@/features/problems/filter";
import { saveStudent } from "./actions";
import { COURSES, courseBorder } from "./course";

type Student = {
  id: string;
  display_name: string;
  course: string | null;
  teaching_subjects: string[];
  weekly_lessons: number | null;
  tags: string[];
  memo: string;
};

export type StudentCandidates = { subjects: string[]; tags: string[] };

export function StudentForm({
  student,
  candidates,
}: {
  student?: Student;
  candidates: StudentCandidates;
}) {
  const [subjects, setSubjects] = useState(student?.teaching_subjects ?? []);
  const [tags, setTags] = useState(student?.tags ?? []);
  const schools = tags.filter((t) => t.startsWith(SCHOOL_PREFIX));
  const goals = tags.filter((t) => !t.startsWith(SCHOOL_PREFIX));
  const [error, action, pending] = useActionState(
    saveStudent.bind(null, student?.id ?? null),
    null,
  );
  return (
    <form action={action} autoComplete="off" className="max-w-3xl space-y-5">
      <label className="block">
        <span className="label">名前</span>
        <input
          className="field"
          name="display_name"
          defaultValue={student?.display_name}
          required
        />
      </label>
      <fieldset>
        <legend className="label">コース</legend>
        <div className="flex flex-wrap gap-3">
          {COURSES.map((c) => (
            <label
              key={c.value}
              className={`choice flex items-center gap-2 border-l-4 px-4 py-2.5 font-bold ${courseBorder(c.value)}`}
            >
              <input
                type="radio"
                name="course"
                value={c.value}
                defaultChecked={student?.course === c.value}
                required
              />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-5 md:grid-cols-2">
        <TagInput
          name="担当科目"
          placeholder="例: 数学"
          value={subjects}
          candidates={candidates.subjects}
          onChange={setSubjects}
        />
        <label className="block">
          <span className="label">週のコマ数</span>
          <input
            className="field w-28"
            type="number"
            name="weekly_lessons"
            min={0}
            max={99}
            step={1}
            defaultValue={student?.weekly_lessons ?? ""}
          />
        </label>
        <TagInput
          name="志望校"
          placeholder="例: 東京大学"
          value={schools.map(tagLabel)}
          candidates={groupTags(candidates.tags).schools.map(tagLabel)}
          onChange={(next) => setTags([...next.map((s) => SCHOOL_PREFIX + s), ...goals])}
        />
        <TagInput
          name="目標"
          placeholder="例: 定期試験で80点"
          value={goals}
          candidates={candidates.tags.filter((t) => !t.startsWith(SCHOOL_PREFIX))}
          onChange={(next) => setTags([...schools, ...next])}
        />
      </div>
      {subjects.map((s) => (
        <input key={s} type="hidden" name="teaching_subjects" value={s} />
      ))}
      {tags.map((t) => (
        <input key={t} type="hidden" name="tags" value={t} />
      ))}
      <label className="block">
        <span className="label">メモ</span>
        <textarea className="field" name="memo" rows={3} defaultValue={student?.memo} />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button
        className="btn btn-main"
        disabled={pending}
        // 押した時に入力欄の下の候補が動いてボタンがずれ、押せなくなるのを防ぐ。書きかけのタグは、離した時に確定させる
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          const focused = document.activeElement;
          if (focused instanceof HTMLElement) flushSync(() => focused.blur());
        }}
      >
        {pending && <Spinner />}
        {student ? "保存" : "登録"}
      </button>
    </form>
  );
}
