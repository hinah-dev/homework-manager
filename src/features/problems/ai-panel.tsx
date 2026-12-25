"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { formatDateTime } from "@/lib/format";
import { visualIds } from "@/features/visuals/link";
import { takeVisuals } from "@/features/visuals/prompt";
import { createClient } from "@/lib/supabase/client";
import type { ProblemInput } from "./actions";
import {
  buildPrompt,
  buildSimilarPrompt,
  hasImage,
  parseAiOutput,
  THEORY_FIRST,
} from "./ai-import";
import { readOutput, removeOutput, saveOutput } from "./ai-output";
import type { Genre } from "./genres";

const REIMPORT_WARNING =
  "下の欄が、AIの文の内容でもう一度置き換わります。取り込んだ後に直した所は消えます。取り込みますか？";
const CLOSED_KEY = "ai-panel-closed";
/** ①に書いた内容は、画面を移っても消えないよう、タブを閉じるまで残す */
const EXTRA_PREFIX = "ai-extra:";

export function AiPanel({
  problemKey,
  genres,
  input,
  onImport,
  onImportAsNew,
}: {
  /** ①に書いた内容と取り込んだ文を、問題ごとに分けて残すための名前 */
  problemKey: string;
  genres: Genre[];
  input: ProblemInput;
  onImport: (input: Partial<ProblemInput>) => void;
  /** 取り込み先の下書きの名前を返す。取り込めなければ null */
  onImportAsNew: (input: Partial<ProblemInput>) => string | null;
}) {
  // 閉じたときだけ覚えておき、次も閉じたままにする
  const [open, setOpen] = useState(() => localStorage.getItem(CLOSED_KEY) === null);
  const [extra, setExtra] = useState(() => sessionStorage.getItem(EXTRA_PREFIX + problemKey) ?? "");
  const [saved, setSaved] = useState(() => readOutput(problemKey));
  const [output, setOutput] = useState(saved?.text ?? "");
  const [failure, setFailure] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [similar, setSimilar] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [visual, setVisual] = useState(false);
  const known = { genres, extra, visual };
  const prompt = buildPrompt(known);
  const hasBody = input.body.trim() !== "";

  function changeExtra(value: string) {
    setExtra(value);
    try {
      sessionStorage.setItem(EXTRA_PREFIX + problemKey, value);
    } catch {
      // 残せなくても、この画面では使える
    }
  }

  const copy = (text: string, done: string) =>
    navigator.clipboard.writeText(text).then(
      () => setMessage({ error: false, text: done }),
      () =>
        setMessage({
          error: true,
          text: "コピーできませんでした。ブラウザの設定で、クリップボードの使用を許可してください。",
        }),
    );

  /** 欄の文が、取り込んだときのままか */
  const imported = saved?.text === output ? saved : null;

  async function load(asNew: boolean) {
    if (imported && !asNew && !confirm(REIMPORT_WARNING)) return;
    setFailure(null);
    // この問題に取り込んだ文なら、登録済みの図を使う
    const { rest, visuals } =
      imported && !asNew ? { rest: imported.linked, visuals: [] } : takeVisuals(output);
    const parsed = parseAiOutput(rest);
    if (!parsed) {
      return setFailure(
        "【題名】や【解答】の見出しが見つかりません。返ってきた文の全体を貼り付けてください。",
      );
    }
    if (visuals.length > 0) {
      setLoading(true);
      const { error } = await createClient().from("visuals").insert(visuals);
      setLoading(false);
      if (error) {
        return setFailure(
          "動かせる図を登録できなかったため、取り込みませんでした。もう一度押してください。",
        );
      }
    }
    const next = { text: output, importedAt: new Date().toISOString(), linked: rest };
    if (asNew) {
      const key = onImportAsNew(parsed);
      if (!key) return setFailure("この端末に下書きを残せないため、取り込めませんでした。");
      return saveOutput(key, next);
    }
    onImport(parsed);
    saveOutput(problemKey, next);
    setSaved(next);
  }

  return (
    <details
      className="card"
      open={open}
      onToggle={(e) => {
        const next = e.currentTarget.open;
        setOpen(next);
        if (next) localStorage.removeItem(CLOSED_KEY);
        else localStorage.setItem(CLOSED_KEY, "1");
      }}
    >
      <summary className="card-title cursor-pointer">AIで問題と解答を作る</summary>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <section className="space-y-5">
          <div className="space-y-2">
            <p className="flex items-start gap-2">
              <span className="step">1</span>
              問題文、出題意図、AIへの指示を書く（なくてもよい）
            </p>
            <textarea
              className="field text-sm"
              aria-label="問題文、出題意図、AIへの指示"
              placeholder={
                "例:\n問題文: ∫ x/(x²+1) dx を求めよ\n出題意図: 置換積分に気付けるかを見る\n指示: 高専3年生の基礎固め用に、公式の導き方から説明する"
              }
              rows={5}
              value={extra}
              onChange={(e) => changeExtra(e.target.value)}
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="btn btn-small"
                disabled={extra.includes(THEORY_FIRST)}
                onClick={() => changeExtra([extra.trim(), THEORY_FIRST].filter(Boolean).join("\n"))}
              >
                「理論 → 図 → 問題の解説」の指示を入れる
              </button>
              {extra && (
                <button
                  type="button"
                  className="btn btn-small btn-danger"
                  onClick={() => changeExtra("")}
                >
                  書いた内容を消す
                </button>
              )}
            </div>
            <label className="flex items-start gap-1.5">
              <input
                type="checkbox"
                className="mt-1"
                checked={visual}
                onChange={(e) => setVisual(e.target.checked)}
              />
              <span>
                解答の途中に、動かせる図（HTML）を入れてもらう
                <span className="hint block">
                  場所や内容を決めたいときは、上の欄に「(1) の解説に、a
                  を動かせるグラフを入れる」のように書きます。
                </span>
              </span>
            </label>
            <p className="hint">下のどのプロンプトにも入ります。ほかの問題には引き継がれません。</p>
          </div>
          <div className="space-y-2">
            <p className="flex items-start gap-2">
              <span className="step">2</span>
              プロンプトをコピーして、GeminiやChatGPT、Claudeへ送る
            </p>
            <div className="flex flex-col items-start gap-2">
              <button
                type="button"
                className={`btn ${hasBody ? "" : "btn-main"}`}
                onClick={() => {
                  setSimilar(false);
                  void copy(
                    prompt,
                    `プロンプトをコピーしました。${extra.trim() ? "①に問題文を書いていなければ、" : ""}問題の写真や文章と一緒に送ってください。`,
                  );
                }}
              >
                <Icon name="copy" />
                写真や文章から問題と解答を作る
              </button>
              {hasBody && (
                <>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setSimilar(true);
                      void copy(
                        buildSimilarPrompt(input, known),
                        `下の問題文と解答を入れたプロンプトをコピーしました。返ってきた文は「新しい問題として取り込む」で取り込んでください。この問題は変わりません。${
                          hasImage(input.body + input.solution)
                            ? "図の画像も、一緒にAIへ送ってください。"
                            : ""
                        }`,
                      );
                    }}
                  >
                    <Icon name="copy" />
                    この問題の類題を作る
                  </button>
                </>
              )}
            </div>
            <details>
              <summary className="hint cursor-pointer">プロンプトを見る</summary>
              <textarea
                className="field mt-2 font-mono text-xs"
                aria-label="プロンプト"
                rows={8}
                readOnly
                value={prompt}
              />
            </details>
          </div>
        </section>
        <section className="flex flex-col gap-3">
          <p className="flex items-start gap-2">
            <span className="step">3</span>
            返ってきた文を貼り付けて取り込む
          </p>
          <textarea
            className="field min-h-40 flex-1 font-mono text-xs"
            aria-label="AIの出力"
            placeholder="ここに貼り付け"
            value={output}
            onChange={(e) => {
              setOutput(e.target.value);
              setFailure(null);
            }}
          />
          {imported && (
            <div
              role="status"
              className="flex items-start gap-2 rounded border-2 border-green-700 bg-green-50 p-3 text-green-900"
            >
              <Icon name="check" />
              <div className="min-w-0 flex-1">
                <p className="font-bold">取り込みました（{formatDateTime(imported.importedAt)}）</p>
                <p className="text-sm">
                  下の欄に入れました。AIの書き起こしと解答は間違うことがあるので、確かめてから保存してください。
                  {visualIds(imported.linked).length > 0 &&
                    `動かせる図も${visualIds(imported.linked).length}つ公開しました。解答の欄の下にある「開く」で、動きを確かめてください。`}
                  貼り付けた文は、後で見返せるようこの端末に残ります。
                </p>
              </div>
            </div>
          )}
          {failure && (
            <p role="alert" className="text-red-700">
              {failure}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={`btn ${similar || imported ? "" : "btn-main"}`}
              disabled={loading || !output.trim()}
              onClick={() => void load(false)}
            >
              {imported ? "もう一度取り込む" : hasBody ? "この問題に取り込む" : "取り込む"}
            </button>
            {hasBody && (
              <button
                type="button"
                className={`btn ${similar ? "btn-main" : ""}`}
                disabled={loading || !output.trim()}
                onClick={() => void load(true)}
              >
                新しい問題として取り込む
              </button>
            )}
            {output && (
              <button
                type="button"
                className="btn btn-danger"
                disabled={loading}
                onClick={() => {
                  setOutput("");
                  setFailure(null);
                  setSaved(null);
                  removeOutput(problemKey);
                }}
              >
                貼り付けた文を消す
              </button>
            )}
          </div>
          {hasBody && !imported && (
            <p className="hint">
              「この問題に取り込む」を押すと、下の欄が取り込んだ内容に置き換わります。
            </p>
          )}
        </section>
      </div>
      {message && (
        <p role="status" className={`mt-4 ${message.error ? "text-red-700" : "text-accent"}`}>
          {message.text}
        </p>
      )}
    </details>
  );
}
