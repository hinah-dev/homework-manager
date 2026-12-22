"use client";

import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useState, useTransition } from "react";
import { Content } from "@/components/content/content";
import { saveProblem, setArchived, type ProblemInput } from "./actions";
import { unique } from "./filter";
import { MarkdownField } from "./markdown-field";

const EMPTY: ProblemInput = {
  subject: "",
  unit: "",
  title: "",
  body: "",
  solution: "",
  difficulty: null,
};

const TABS = [
  ["body", "問題文"],
  ["solution", "解答"],
] as const;

export function ProblemEditor({
  id = null,
  initial = EMPTY,
  archived = false,
  units,
}: {
  id?: string | null;
  initial?: ProblemInput;
  archived?: boolean;
  units: { subject: string; unit: string }[];
}) {
  const router = useRouter();
  const [input, setInput] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [tab, setTab] = useState<"body" | "solution">("body");
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const preview = useDeferredValue(input[tab]);
  const dirty = JSON.stringify(input) !== JSON.stringify(saved);

  const set = (patch: Partial<ProblemInput>) => {
    setInput((current) => ({ ...current, ...patch }));
    setMessage(null);
  };

  function save() {
    if (pending) return;
    const sent = input;
    startTransition(async () => {
      const result = await saveProblem(id, sent).catch(() => ({
        error: "通信できませんでした。入力した内容は画面に残っています。",
      }));
      if ("error" in result) return setMessage({ error: true, text: result.error });
      setSaved(sent);
      setMessage({ error: false, text: "保存しました。" });
      if (!id) router.replace(`/problems/${result.id}`);
    });
  }

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    // アプリ内のリンクでは beforeunload が起きないので、クリックの時点で確かめる
    const confirmLeave = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]");
      if (link && !window.confirm("保存していない変更があります。移動しますか？")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", confirmLeave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", confirmLeave, true);
    };
  }, [dirty]);

  return (
    <form
      className="space-y-4"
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
          保存
        </button>
        {message && (
          <span role="status" className={message.error ? "text-red-700" : ""}>
            {message.text}
          </span>
        )}
        {!message && dirty && <span>保存していない変更があります。</span>}
        {id && (
          <button
            type="button"
            className="btn ml-auto"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await setArchived(id, !archived);
              })
            }
          >
            {archived ? "アーカイブから戻す" : "アーカイブする"}
          </button>
        )}
      </div>
    </form>
  );
}
