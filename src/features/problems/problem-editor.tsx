"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Icon } from "@/components/icon";
import { Loading, Spinner } from "@/components/loading";
import { useDraft, useHydrated, writeDraft } from "@/lib/draft";
import { DIFFICULTIES } from "./difficulty";
import { saveProblem, type ProblemInput } from "./actions";
import { VisualPanel } from "@/features/visuals/visual-panel";
import { Intent } from "./intent";
import { moveOutput } from "./ai-output";
import { AiPanel } from "./ai-panel";
import { isPresetTag, unique } from "./filter";
import { ContentCard, type ContentHandle } from "./content-card";
import { GenrePicker } from "./genre-picker";
import type { Genre } from "./genres";
import { newDraftKey, newProblemUrl } from "./new-draft";
import { ShareButton } from "./share-button";
import { sourceLabel } from "./source";
import { TagChips } from "./tag-chips";
import { TagField } from "./tag-field";
import { TrashButton } from "./trash-button";

const EMPTY: ProblemInput = {
  subject: "",
  genres: [],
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
  genres: Genre[];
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
  genres,
  tags,
}: Props) {
  const router = useRouter();
  const draftKey = id ? `problem:${id}` : newDraftKey(draftName);
  const draft = useDraft(draftKey, initial);
  const { value: input, dirty } = draft;
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [pending, startSaving] = useTransition();
  const solutionCard = useRef<ContentHandle>(null);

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

  /** 新しい問題の下書きにする。その下書きの名前を返し、作れなければ null */
  function importAsNew(parsed: Partial<ProblemInput>): string | null {
    const name = crypto.randomUUID();
    const { subject, difficulty } = input;
    const { sourceSchool, sourceYear, adapted } = input;
    const patch = {
      ...{ subject, genres: input.genres, difficulty, tags: input.tags.filter(isPresetTag) },
      ...{ sourceSchool, sourceYear, adapted },
    };
    if (!writeDraft(newDraftKey(name), EMPTY, { ...patch, ...withOwnValues(parsed) })) return null;
    router.push(newProblemUrl(name));
    return newDraftKey(name);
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

  /** 保存ボタンではプレビューへ移る。書きながら保存する Ctrl+S では、この画面に残る */
  function save(stay = false) {
    if (pending) return;
    const sent = input;
    startSaving(async () => {
      const result = await saveProblem(id, sent).catch(() => ({
        error: "通信できませんでした。入力した内容は画面に残っています。",
      }));
      if ("error" in result) return setMessage({ error: true, text: result.error });
      draft.markSaved(sent);
      if (!id) moveOutput(draftKey, `problem:${result.id}`);
      setMessage({ error: false, text: "保存しました。" });
      const url = stay ? `/problems/${result.id}/edit` : `/problems/${result.id}?saved=1`;
      // 移り終わるまで、ボタンに読み込み中と出す
      startSaving(() => {
        if (!id || !stay) router.replace(url);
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
          problemKey={draftKey}
          genres={genres}
          input={input}
          onImport={importHere}
          onImportAsNew={importAsNew}
        />
        <section className="card space-y-5">
          <h2 className="card-title">題名と分類</h2>
          <label className="block">
            <span className="label">題名（PDFには出ません）</span>
            <input
              className="field"
              value={input.title}
              onChange={(e) => set({ title: e.target.value })}
              required
            />
          </label>
          <GenrePicker value={input} known={genres} tags={tags} onChange={set} />
        </section>
        <section className="card space-y-4">
          <h2 className="card-title">難易度、用途など</h2>
          <TagChips
            label="難易度"
            tags={DIFFICULTIES}
            selected={input.difficulty ? [DIFFICULTIES[input.difficulty - 1]] : []}
            onToggle={(name) => {
              const level = DIFFICULTIES.findIndex((d) => d === name) + 1;
              set({ difficulty: level === input.difficulty ? null : level });
            }}
          />
          <TagField value={input.tags} candidates={tags} onChange={(tags) => set({ tags })} />
          <SourceField value={input} onChange={set} />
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
          {/\$|\\[([]/.test(input.intent) && (
            <div role="group" aria-label="出題意図のプレビュー" className="-mt-2">
              <Intent text={input.intent} />
            </div>
          )}
        </section>

        <ContentCard
          label="問題文"
          hint="生徒に渡すプリントに載ります。"
          value={input.body}
          onChange={(body) => set({ body })}
        />
        <ContentCard
          ref={solutionCard}
          solution
          label="解答"
          hint="解答のプリントに載ります。"
          value={input.solution}
          onChange={(solution) => set({ solution })}
        />
        <VisualPanel
          body={input.body}
          solution={input.solution}
          onInsert={(link) => solutionCard.current?.insertBlock(link)}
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
            <button
              type="button"
              className="btn"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            >
              <Icon name="up" />
              上へ戻る
            </button>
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
