"use client";

import { useRouter } from "next/navigation";
import { useDeferredValue, useState, useTransition } from "react";
import { Content } from "@/components/content/content";
import { Loading, Spinner } from "@/components/loading";
import { useDraft, useHydrated } from "@/lib/draft";
import { saveProblem, setArchived, type ProblemInput } from "./actions";
import { AiPanel } from "./ai-panel";
import { unique } from "./filter";
import { MarkdownField } from "./markdown-field";
import { TagField } from "./tag-field";

const EMPTY: ProblemInput = {
  subject: "",
  unit: "",
  title: "",
  body: "",
  solution: "",
  difficulty: null,
  tags: [],
};

const TABS = [
  ["body", "問題文"],
  ["solution", "解答"],
] as const;

type Props = {
  id?: string | null;
  initial?: ProblemInput;
  archived?: boolean;
  units: { subject: string; unit: string }[];
  tags: string[];
};

export function ProblemEditor(props: Props) {
  return useHydrated() ? <Editor {...props} /> : <Loading />;
}

function Editor({ id = null, initial = EMPTY, archived = false, units, tags }: Props) {
  const router = useRouter();
  const draft = useDraft(`problem:${id ?? "new"}`, initial);
  const { value: input, dirty } = draft;
  const [tab, setTab] = useState<"body" | "solution">("body");
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [saving, startSaving] = useTransition();
  const [archiving, startArchiving] = useTransition();
  const pending = saving || archiving;
  const preview = useDeferredValue(input[tab]);

  const set = (patch: Partial<ProblemInput>) => {
    draft.update(patch);
    setMessage(null);
  };

  function save() {
    if (pending) return;
    const sent = input;
    startSaving(async () => {
      const result = await saveProblem(id, sent).catch(() => ({
        error: "通信できませんでした。入力した内容は画面に残っています。",
      }));
      if ("error" in result) return setMessage({ error: true, text: result.error });
      draft.markSaved(sent);
      setMessage({ error: false, text: "保存しました。" });
      if (!id) router.replace(`/problems/${result.id}`);
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "s") {
          e.preventDefault();
          save();
        }
      }}
    >
      {/* 新しい問題は、保存すると編集画面へ移る。その間の入力が消えないよう止めておく */}
      <fieldset className="space-y-4" disabled={saving && id === null}>
        {draft.restored && (
          <p
            role="status"
            className="flex flex-wrap items-center gap-3 border border-black px-3 py-2"
          >
            <span>
              前に書きかけた内容を表示しています。まだ保存していません。
              {draft.outdated && "書きかけた後に、この問題は別の内容で保存されています。"}
            </span>
            <button type="button" className="btn btn-small" onClick={draft.discard}>
              {id ? "保存済みの内容に戻す" : "消して最初から書く"}
            </button>
          </p>
        )}
        {id === null && <AiPanel units={units} tags={tags} onImport={set} />}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-[1fr_10rem_12rem_7rem]">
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
              list="subjects"
              value={input.subject}
              onChange={(e) => set({ subject: e.target.value })}
              required
            />
            <datalist id="subjects">
              {unique(units.map((u) => u.subject)).map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </label>
          <label>
            <span className="label">単元</span>
            <input
              className="field"
              list="units"
              value={input.unit}
              onChange={(e) => set({ unit: e.target.value })}
              required
            />
            <datalist id="units">
              {units
                .filter((u) => u.subject === input.subject)
                .map((u) => (
                  <option key={u.unit} value={u.unit} />
                ))}
            </datalist>
          </label>
          <label>
            <span className="label">難易度</span>
            <select
              className="field"
              value={input.difficulty ?? ""}
              onChange={(e) => set({ difficulty: e.target.value ? Number(e.target.value) : null })}
            >
              <option value="">なし</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>

        <TagField value={input.tags} candidates={tags} onChange={(tags) => set({ tags })} />

        <div className="flex border-b border-black" role="tablist">
          {TABS.map(([key, name]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={`cursor-pointer px-5 py-2 font-bold ${tab === key ? "bg-black text-white" : ""}`}
              onClick={() => setTab(key)}
            >
              {name}
            </button>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <MarkdownField
            key={tab}
            label={tab === "body" ? "問題文" : "解答"}
            value={input[tab]}
            onChange={(value) => set({ [tab]: value })}
          />
          <section aria-label="プレビュー" className="min-w-0">
            <p className="mb-1 py-0.5 text-xs font-bold">プレビュー</p>
            <div className="min-h-96 border border-neutral-500 p-5">
              <Content markdown={preview} />
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button className="btn btn-main" disabled={pending || (id !== null && !dirty)}>
            {saving && <Spinner />}
            保存
          </button>
          {message && (
            <span role="status" className={message.error ? "text-red-700" : ""}>
              {message.text}
            </span>
          )}
          {!message && dirty && !draft.failed && (
            <span>
              保存していない変更があります。この端末に残るので、別の画面へ移っても続きを書けます。
            </span>
          )}
          {draft.failed && (
            <span role="alert" className="text-red-700">
              この端末に下書きを残せません。移動する前に保存してください。
            </span>
          )}
          {id && (
            <button
              type="button"
              className="btn ml-auto"
              disabled={pending}
              onClick={() =>
                startArchiving(async () => {
                  await setArchived(id, !archived);
                })
              }
            >
              {archiving && <Spinner />}
              {archived ? "アーカイブから戻す" : "アーカイブする"}
            </button>
          )}
        </div>
      </fieldset>
    </form>
  );
}
