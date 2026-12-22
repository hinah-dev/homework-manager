"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import type { ProblemInput } from "./actions";
import { buildPrompt, buildSolutionPrompt, parseAiOutput } from "./ai-import";

const CLOSED_KEY = "ai-panel-closed";

export function AiPanel({
  units,
  tags,
  body,
  onImport,
}: {
  units: { subject: string; unit: string }[];
  tags: string[];
  body: string;
  onImport: (input: Partial<ProblemInput>) => void;
}) {
  // 閉じたときだけ覚えておき、次も閉じたままにする
  const [open, setOpen] = useState(() => localStorage.getItem(CLOSED_KEY) === null);
  const [output, setOutput] = useState("");
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const prompt = buildPrompt({ units, tags });

  const copy = (text: string, done: string) =>
    navigator.clipboard.writeText(text).then(
      () => setMessage({ error: false, text: done }),
      () =>
        setMessage({
          error: true,
          text: "コピーできませんでした。「プロンプトを見る」を開き、選んでコピーしてください。",
        }),
    );

  function load() {
    const parsed = parseAiOutput(output);
    if (!parsed) {
      return setMessage({
        error: true,
        text: "【題名】や【解答】の見出しが見つかりません。返ってきた文の全体を貼り付けてください。",
      });
    }
    onImport(parsed);
    setOutput("");
    setMessage({
      error: false,
      text: "取り込みました。AIの書き起こしと解答は間違うことがあるので、確かめてから保存してください。",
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
      <summary className="card-title cursor-pointer">AIで問題と解答を入力する</summary>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <p className="flex items-start gap-2">
            <span className="step">1</span>
            プロンプトをコピーして、問題の写真や文章と一緒にGeminiやChatGPT、Claudeへ送る
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-main"
              onClick={() => copy(prompt, "プロンプトをコピーしました。")}
            >
              <Icon name="copy" />
              プロンプトをコピー
            </button>
            {body.trim() && (
              <button
                type="button"
                className="btn"
                onClick={() =>
                  copy(
                    buildSolutionPrompt(body),
                    "下の問題文を入れたプロンプトをコピーしました。このまま送れます。",
                  )
                }
              >
                <Icon name="copy" />
                この問題の解答だけを作るプロンプト
              </button>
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
        </section>
        <section className="space-y-3">
          <p className="flex items-start gap-2">
            <span className="step">2</span>
            返ってきた文を貼り付けて取り込む
          </p>
          <textarea
            className="field font-mono text-xs"
            aria-label="AIの出力"
            placeholder="ここに貼り付け"
            rows={5}
            value={output}
            onChange={(e) => setOutput(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-main" disabled={!output.trim()} onClick={load}>
              取り込む
            </button>
            <span className="hint">下の欄が、取り込んだ内容に置き換わります。</span>
          </div>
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
