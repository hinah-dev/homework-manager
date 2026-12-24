"use client";

import { useRouter } from "next/navigation";
import { useDeferredValue, useState, useTransition } from "react";
import { Content } from "@/components/content/content";
import { Loading, Spinner } from "@/components/loading";
import { useDraft, useHydrated, writeDraft } from "@/lib/draft";
import { DifficultyOptions } from "./difficulty";
import { saveProblem, type ProblemInput } from "./actions";
import { insertBlock } from "@/features/visuals/link";
import { VisualPanel } from "@/features/visuals/visual-panel";
import { AiPanel } from "./ai-panel";
import { isPresetTag, unique } from "./filter";
import { MarkdownField } from "./markdown-field";
import { newDraftKey, newProblemUrl } from "./new-draft";
import { ShareButton } from "./share-button";
import { sourceLabel } from "./source";
import { TagField } from "./tag-field";
import { TrashButton } from "./trash-button";

const SOLUTION_FIELD = "solution-field";

const EMPTY: ProblemInput = {
  subject: "",
  unit: "",
  title: "",
  body: "",
  solution: "",
  intent: "",
  difficulty: null,
  tags: [],
  sourceSchool: "",
  sourceYear: null,
  adapted: false,
};

type Props = {
  id?: string | null;
  /** 新しい問題の下書きの名前 */
  draftName?: string;
  initial?: ProblemInput;
  trashed?: boolean;
  shared?: boolean;
  units: { subject: string; unit: string }[];
  tags: string[];
};

export function ProblemEditor(props: Props) {
  return useHydrated() ? <Editor {...props} /> : <Loading />;
}

function Editor({
  id = null,
  draftName = "",
  initial = EMPTY,
  trashed = false,
  shared = false,
  units,
  tags,
}: Props) {
  const router = useRouter();
  const draftKey = id ? `problem:${id}` : newDraftKey(draftName);
  const draft = useDraft(draftKey, initial);
  const { value: input, dirty } = draft;
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [pending, startSaving] = useTransition();

  const set = (patch: Partial<ProblemInput>) => {
    draft.update(patch);
    setMessage(null);
  };

  /** 用途と志望校は教師が付けるので、取り込んでも残す */
  const withOwnValues = (parsed: Partial<ProblemInput>) => ({
    ...parsed,
    ...(parsed.tags && {
      tags: unique([...input.tags.filter(isPresetTag), ...parsed.tags]),
    }),
  });

  /** この問題に取り込む。自分で書いた出題意図は、AIの文で上書きしない */
  const importHere = (parsed: Partial<ProblemInput>) =>
    set({
      ...withOwnValues(parsed),
      ...(input.intent.trim() && { intent: input.intent }),
    });

  function importAsNew(parsed: Partial<ProblemInput>) {
    const name = crypto.randomUUID();
    const { subject, unit, difficulty } = input;
    const { sourceSchool, sourceYear, adapted } = input;
    const patch = {
      ...{ subject, unit, difficulty, tags: input.tags.filter(isPresetTag) },
      ...{ sourceSchool, sourceYear, adapted },
    };
    if (writeDraft(newDraftKey(name), EMPTY, { ...patch, ...withOwnValues(parsed) })) {
      router.push(newProblemUrl(name));
    } else {
      setMessage({ error: true, text: "この端末に下書きを残せないため、取り込めませんでした。" });
    }
  }

  const discardButton = (
    <button
      type="button"
      className="btn btn-danger"
      disabled={pending}
      onClick={() => {
        if (!confirm("まだ保存していない内容が消えます。元には戻せません。破棄しますか？")) return;
        draft.discard();
        setMessage(null);
      }}
    >
      {id ? "変更を破棄する" : "破棄して最初から書く"}
    </button>
  );

  /** 保存ボタンでは一覧へ移る。書きながら保存する Ctrl+S では、この画面に残る */
  function save(stay = false) {
    if (pending) return;
    const sent = input;
    startSaving(async () => {
      const result = await saveProblem(id, sent).catch(() => ({
        error: "通信できませんでした。入力した内容は画面に残っています。",
      }));
      if ("error" in result) return setMessage({ error: true, text: result.error });
      draft.markSaved(sent);
      setMessage({ error: false, text: "保存しました。" });
      const url = stay ? `/problems/${result.id}` : `/problems?saved=${result.id}`;
      // 移り終わるまで、ボタンに読み込み中と出す
      startSaving(() => {
        if (!id) router.replace(url);
        else if (!stay) router.push(url);
      });
    });
  }

  return (
    <form
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "s") {
          e.preventDefault();
          save(true);
        }
      }}
    >
      {/* 新しい問題は、保存すると編集画面へ移る。その間の入力が消えないよう止めておく */}
      <fieldset className="space-y-5" disabled={pending && id === null}>
        {trashed && (
          <div role="status" className="notice">
            <span>この問題はゴミ箱に入っています。宿題を作る画面には出ません。</span>
            <TrashButton id={id!} title={input.title} trashed />
          </div>
        )}
        {draft.restored && (
          <div role="status" className="notice">
            <span>
              <strong>編集途中です。</strong>
              前に書きかけた内容を表示しています。まだ保存していません。
              {draft.outdated && "書きかけた後に、この問題は別の内容で保存されています。"}
            </span>
            {discardButton}
          </div>
        )}
        <AiPanel
          extraKey={draftKey}
          units={units}
          tags={tags}
          input={input}
          onImport={importHere}
          onImportAsNew={importAsNew}
        />
        <section className="card space-y-5">
          <h2 className="card-title">問題の情報</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-[1fr_10rem_12rem_7rem]">
            <label className="col-span-2 md:col-span-1">
              <span className="label">題名（PDFには出ません）</span>
              <input
                className="field"
                value={input.title}
                onChange={(e) => set({ title: e.target.value })}
                required
              />
            </label>
            <label>
              <span className="label">科目</span>
              <input
                className="field"
                value={input.subject}
                onChange={(e) => set({ subject: e.target.value })}
                required
              />
            </label>
            <label>
              <span className="label">単元</span>
              <input
                className="field"
                value={input.unit}
                onChange={(e) => set({ unit: e.target.value })}
                required
              />
            </label>
            <label>
              <span className="label">難易度</span>
              <select
                className="field"
                value={input.difficulty ?? ""}
                onChange={(e) =>
                  set({ difficulty: e.target.value ? Number(e.target.value) : null })
                }
              >
                <option value="">なし</option>
                <DifficultyOptions />
              </select>
            </label>
          </div>

          <Candidates
            name="科目"
            value={input.subject}
            candidates={unique(units.map((u) => u.subject))}
            onPick={(subject) => set({ subject })}
          />
          <Candidates
            name="単元"
            value={input.unit}
            candidates={units.filter((u) => u.subject === input.subject).map((u) => u.unit)}
            onPick={(unit) => set({ unit })}
          />
          <SourceField value={input} onChange={set} />
          <TagField value={input.tags} candidates={tags} onChange={(tags) => set({ tags })} />
          <label className="block">
            <span className="label">
              出題意図（生徒のPDFには載りません。共有した問題では、ほかの先生に見えます）
            </span>
            <textarea
              className="field"
              rows={3}
              placeholder="例: 置換積分を自分で選べるかを見る"
              value={input.intent}
              onChange={(e) => set({ intent: e.target.value })}
            />
          </label>
        </section>

        <ContentCard
          label="問題文"
          hint="生徒に渡すプリントに載ります。"
          value={input.body}
          onChange={(body) => set({ body })}
        />
        <ContentCard
          solution
          label="解答"
          hint="解答のプリントに載ります。"
          value={input.solution}
          onChange={(solution) => set({ solution })}
        />
        <VisualPanel
          body={input.body}
          solution={input.solution}
          onInsert={(link) => {
            // カーソルを置いたことがなければ、解答の最後に入れる
            const field = document.getElementById(SOLUTION_FIELD) as HTMLTextAreaElement | null;
            set({ solution: insertBlock(input.solution, link, field?.selectionEnd || null) });
          }}
        />

        <div
          className={`sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-y px-4 py-3 sm:mx-0 sm:rounded-lg sm:border-x ${
            dirty ? "border-amber-400 bg-amber-50" : "border-line bg-white"
          }`}
        >
          <button className="btn btn-main min-w-28" disabled={pending || (id !== null && !dirty)}>
            {pending && <Spinner />}
            保存
          </button>
          {message && (
            <span role="status" className={message.error ? "text-red-700" : "text-accent"}>
              {message.text}
            </span>
          )}
          {!message && dirty && !draft.failed && (
            <span>
              <strong>{id ? "編集途中です。" : "まだ保存していません。"}</strong>
              <span className="hint">この端末に残るので、別の画面へ移っても続きを書けます。</span>
            </span>
          )}
          {draft.failed && (
            <span role="alert" className="text-red-700">
              この端末に下書きを残せません。移動する前に保存してください。
            </span>
          )}
          <span className="ml-auto flex flex-wrap items-center gap-3">
            {dirty && !draft.restored && discardButton}
            {id && !trashed && <ShareButton id={id} title={input.title} shared={shared} />}
            {id && !trashed && (
              <TrashButton
                id={id}
                title={input.title}
                trashed={false}
                disabled={pending}
                onDone={() => router.push("/problems")}
              />
            )}
          </span>
        </div>
      </fieldset>
    </form>
  );
}

/** 登録済みの科目や単元。表記がそろうよう、欄の外に出し、押して選べるようにする */
function Candidates({
  name,
  value,
  candidates,
  onPick,
}: {
  name: string;
  value: string;
  candidates: string[];
  onPick: (value: string) => void;
}) {
  if (candidates.length === 0) return null;
  return (
    <div role="group" aria-label={`登録済みの${name}`} className="flex flex-wrap gap-1.5">
      <span className="hint py-1">登録済みの{name}</span>
      {candidates.map((c) => (
        <button
          key={c}
          type="button"
          className="chip"
          aria-pressed={c === value}
          onClick={() => onPick(c === value ? "" : c)}
        >
          {c}
        </button>
      ))}
    </div>
  );
}

/** 参考にした過去問や問題集。学校を入れると、年度と書き方を選べる */
function SourceField({
  value,
  onChange,
}: {
  value: ProblemInput;
  onChange: (patch: Partial<ProblemInput>) => void;
}) {
  const label = sourceLabel(value);
  return (
    <fieldset>
      <legend className="label">参考元（過去問や問題集を参考にしたとき）</legend>
      <div className="flex flex-wrap items-center gap-3">
        <input
          className="field w-52"
          aria-label="参考元の学校"
          placeholder="例: 東大"
          value={value.sourceSchool}
          onChange={(e) =>
            onChange(
              e.target.value
                ? { sourceSchool: e.target.value }
                : { sourceSchool: "", sourceYear: null, adapted: false },
            )
          }
        />
        {label && (
          <>
            <label className="flex items-center gap-1.5">
              <input
                className="field w-24"
                type="number"
                aria-label="参考元の年度"
                placeholder="2026"
                min={1900}
                max={2200}
                value={value.sourceYear ?? ""}
                onChange={(e) =>
                  onChange({ sourceYear: e.target.value ? Number(e.target.value) : null })
                }
              />
              年
            </label>
            {[false, true].map((adapted) => (
              <label key={String(adapted)} className="flex items-center gap-1.5">
                <input
                  type="radio"
                  name="adapted"
                  checked={value.adapted === adapted}
                  onChange={() => onChange({ adapted })}
                />
                {adapted ? "改" : "参考"}
              </label>
            ))}
            <span className="hint">解答のPDFに「{label}」と載ります。</span>
          </>
        )}
      </div>
    </fieldset>
  );
}

function ContentCard({
  solution = false,
  label,
  hint,
  value,
  onChange,
}: {
  solution?: boolean;
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const preview = useDeferredValue(value);
  return (
    <section className="card space-y-4" aria-label={label}>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 className="card-title">{label}</h2>
        <p className="hint">{hint}</p>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <MarkdownField
          id={solution ? SOLUTION_FIELD : undefined}
          label={label}
          value={value}
          onChange={onChange}
        />
        <div role="group" aria-label={`${label}のプレビュー`} className="flex min-w-0 flex-col">
          <p className="mb-2 flex min-h-8 items-center text-sm font-bold">プリントでの見え方</p>
          <div className="min-h-56 flex-1 rounded border border-line p-5">
            {preview.trim() ? (
              <Content markdown={preview} solution={solution} />
            ) : (
              <p className="hint">左に入力すると、ここに表示されます。</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
