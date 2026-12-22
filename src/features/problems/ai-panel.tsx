"use client";

import { useState } from "react";
import type { ProblemInput } from "./actions";
import { buildPrompt, parseAiOutput } from "./ai-import";

export function AiPanel({
  units,
  tags,
  onImport,
}: {
  units: { subject: string; unit: string }[];
  tags: string[];
  onImport: (input: Partial<ProblemInput>) => void;
}) {
  const [output, setOutput] = useState("");
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const prompt = buildPrompt({ units, tags });
  return (
    <details className="border border-black p-4">
      <summary className="cursor-pointer font-bold">AIに書き起こしてもらう</summary>
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <section className="space-y-2">
          <p>1. プロンプトをコピーし、ChatGPTやClaudeに問題の写真や文章と一緒に送ります。</p>
          <button
            type="button"
            className="btn btn-main"
            onClick={() =>
              navigator.clipboard.writeText(prompt).then(
                () => setMessage({ error: false, text: "プロンプトをコピーしました。" }),
                () =>
                  setMessage({
                    error: true,
                    text: "コピーできませんでした。下の文を選んでコピーしてください。",
                  }),
              )
            }
          >
            プロンプトをコピー
          </button>
          <textarea
            className="field font-mono text-xs"
            aria-label="プロンプト"
            rows={8}
            readOnly
            value={prompt}
          />
        </section>
        <section className="space-y-2">
          <p>2. 返ってきた文を貼り付けて取り込みます。下の欄は、取り込んだ内容に置き換わります。</p>
          <textarea
            className="field font-mono text-xs"
            aria-label="AIの出力"
            rows={8}
            value={output}
            onChange={(e) => setOutput(e.target.value)}
          />
          <button
            type="button"
            className="btn"
            disabled={!output.trim()}
            onClick={() => {
              const parsed = parseAiOutput(output);
              if (!parsed) {
                return setMessage({
                  error: true,
                  text: "【題名】や【問題文】の見出しが見つかりません。出力の全体を貼り付けてください。",
                });
              }
              onImport(parsed);
              setOutput("");
              setMessage({
                error: false,
                text: "取り込みました。元の問題と見比べてから保存してください。",
              });
            }}
          >
            取り込む
          </button>
        </section>
      </div>
      {message && (
        <p role="status" className={`mt-3 ${message.error ? "text-red-700" : ""}`}>
          {message.text}
        </p>
      )}
    </details>
  );
}
