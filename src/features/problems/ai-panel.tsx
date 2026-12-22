"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { takeVisuals } from "@/features/visuals/prompt";
import { createClient } from "@/lib/supabase/client";
import type { ProblemInput } from "./actions";
import {
  buildPrompt,
  buildSimilarPrompt,
  buildSolutionPrompt,
  EXTRA_KEY,
  parseAiOutput,
  THEORY_FIRST,
} from "./ai-import";

const CLOSED_KEY = "ai-panel-closed";

export function AiPanel({
  units,
  tags,
  input,
  onImport,
  onImportAsNew,
}: {
  units: { subject: string; unit: string }[];
  tags: string[];
  input: ProblemInput;
  onImport: (input: Partial<ProblemInput>) => void;
  onImportAsNew: (input: Partial<ProblemInput>) => void;
}) {
  // 閉じたときだけ覚えておき、次も閉じたままにする
  const [open, setOpen] = useState(() => localStorage.getItem(CLOSED_KEY) === null);
  const [extra, setExtra] = useState(() => localStorage.getItem(EXTRA_KEY) ?? "");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [similar, setSimilar] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [visual, setVisual] = useState(false);
  const known = { units, tags, extra, visual };
  const prompt = buildPrompt(known);
  const hasBody = input.body.trim() !== "";

  function changeExtra(value: string) {
    setExtra(value);
    try {
      localStorage.setItem(EXTRA_KEY, value);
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

  async function load(accept: (input: Partial<ProblemInput>) => void) {
    const { rest, visuals } = takeVisuals(output);
    const parsed = parseAiOutput(rest);
    if (!parsed) {
      return setMessage({
        error: true,
        text: "【題名】や【解答】の見出しが見つかりません。返ってきた文の全体を貼り付けてください。",
      });
    }
    if (visuals.length > 0) {
      setLoading(true);
      const { error } = await createClient().from("visuals").insert(visuals);
      setLoading(false);
      if (error) {
        return setMessage({
          error: true,
          text: "動かせる図を登録できなかったため、取り込みませんでした。もう一度押してください。",
        });
      }
    }
    accept(parsed);
    setOutput("");
    setMessage({
      error: false,
      text: `取り込みました。AIの書き起こしと解答は間違うことがあるので、確かめてから保存してください。${
        visuals.length > 0
          ? `動かせる図も${visuals.length}つ公開しました。解答の欄の下にある「開く」で、動きを確かめてください。`
          : ""
      }`,
    });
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
              AIへの特別な指示があれば書く（なくてもよい）
            </p>
            <textarea
              className="field text-sm"
              aria-label="AIへの特別な指示"
              placeholder="例: 高専3年生の基礎固め用に、公式の導き方から説明する"
              rows={4}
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
                  指示を消す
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
            <p className="hint">
              下のどのプロンプトにも入ります。上の欄の文はこの端末に残り、ほかの問題でも使われます。
            </p>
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
                    "プロンプトをコピーしました。問題の写真や文章と一緒に送ってください。",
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
                      setSimilar(false);
                      void copy(
                        buildSolutionPrompt(input.body, known),
                        "下の問題文を入れたプロンプトをコピーしました。このまま送れます。",
                      );
                    }}
                  >
                    <Icon name="copy" />
                    この問題の解答を作る
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setSimilar(true);
                      void copy(
                        buildSimilarPrompt(input, known),
                        "下の問題文と解答を入れたプロンプトをコピーしました。返ってきた文は「新しい問題として取り込む」で取り込んでください。この問題は変わりません。",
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
            onChange={(e) => setOutput(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={`btn ${similar ? "" : "btn-main"}`}
              disabled={loading || !output.trim()}
              onClick={() => void load(onImport)}
            >
              {hasBody ? "この問題に取り込む" : "取り込む"}
            </button>
            {hasBody && (
              <button
                type="button"
                className={`btn ${similar ? "btn-main" : ""}`}
                disabled={loading || !output.trim()}
                onClick={() => void load(onImportAsNew)}
              >
                新しい問題として取り込む
              </button>
            )}
          </div>
          {hasBody && (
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
