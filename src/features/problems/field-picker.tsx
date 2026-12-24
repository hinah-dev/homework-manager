"use client";

import type { ProblemInput } from "./actions";
import { unique } from "./filter";
import { fieldsOf, MATH, MATH_FIELDS, type Field } from "./math-fields";
import { TagChips } from "./tag-chips";
import { TechniqueField } from "./tag-field";

/** 科目、分野、テクニックの順に絞って付ける。数学の分野は、決まった中から選ぶ */
export function FieldPicker({
  value,
  fields,
  tags,
  onChange,
}: {
  value: ProblemInput;
  fields: Field[];
  tags: string[];
  onChange: (patch: Partial<ProblemInput>) => void;
}) {
  const { subject, unit } = value;
  const isMath = subject === MATH;
  const field = fields.find((f) => f.subject === subject && f.unit === unit);
  const pickSubject = (next: string) => {
    // 科目を変えたら、前の科目の分野を残さない
    const keeps = !unit || !fieldsOf(subject, fields).includes(unit);
    onChange({ subject: next, ...(!keeps && next !== subject && { unit: "" }) });
  };
  return (
    <div className="space-y-4 rounded-lg border border-line p-4">
      <div className="space-y-2">
        <label className="block max-w-64">
          <span className="label">科目</span>
          <input
            className="field"
            value={subject}
            onChange={(e) => onChange({ subject: e.target.value })}
            required
          />
        </label>
        <TagChips
          label="科目の候補"
          hideLabel
          tags={unique([MATH, ...fields.map((f) => f.subject)])}
          selected={[subject]}
          onToggle={(s) => pickSubject(s === subject ? "" : s)}
        />
      </div>
      <div className="space-y-2 border-l-4 border-line pl-4">
        {isMath ? (
          <>
            <span className="label">分野</span>
            {unit && !MATH_FIELDS.includes(unit) && (
              <p role="status" className="notice text-sm">
                「{unit}」は、決めた{MATH_FIELDS.length}分野にありません。下から選び直してください。
              </p>
            )}
          </>
        ) : (
          <label className="block max-w-64">
            <span className="label">分野</span>
            <input
              className="field"
              value={unit}
              onChange={(e) => onChange({ unit: e.target.value })}
              required
            />
          </label>
        )}
        <TagChips
          label="分野の候補"
          hideLabel
          tags={fieldsOf(subject, fields)}
          selected={[unit]}
          onToggle={(u) => onChange({ unit: u === unit ? "" : u })}
        />
        <div className="border-l-4 border-line pt-2 pl-4">
          <TechniqueField
            value={value.tags}
            candidates={tags}
            inField={field?.tags ?? []}
            onChange={(tags) => onChange({ tags })}
          />
        </div>
      </div>
    </div>
  );
}
