"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Spinner } from "@/components/loading";
import { createClient } from "@/lib/supabase/client";
import { visualIds, visualLink } from "./link";
import { withPolicy } from "./policy";
import { buildVisualPrompt, extractHtml } from "./prompt";

type Visual = { id: string; title: string; html: string; published: boolean };

const MAX_LENGTH = 1_000_000;
const EMPTY = { id: null as string | null, title: "", html: "" };

/** 解答に添える、動かせる図。AIに作らせたHTMLを公開し、リンクを解答に入れる */
export function VisualPanel({
  body,
  solution,
  onInsert,
}: {
  body: string;
  solution: string;
  onInsert: (link: string) => void;
}) {
  const ids = visualIds(solution).join(",");
  const [visuals, setVisuals] = useState<Visual[]>([]);
  const [part, setPart] = useState("");
  const [parameters, setParameters] = useState(true);
  const [threeD, setThreeD] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const fail = (text: string) => setMessage({ error: true, text });

  useEffect(() => {
    if (!ids) return;
    let current = true;
    void createClient()
      .from("visuals")
      .select("id, title, html, published")
      .in("id", ids.split(","))
      .then(({ data }) => {
        if (current && data) setVisuals(data);
      });
    return () => {
      current = false;
    };
  }, [ids]);
  const used = ids.split(",").flatMap((id) => visuals.find((v) => v.id === id) ?? []);

  function copyPrompt() {
    navigator.clipboard
      .writeText(buildVisualPrompt({ part, parameters, threeD, body, solution }))
      .then(
        () =>
          setMessage({
            error: false,
            text: "下の問題文と解答を入れたプロンプトをコピーしました。このまま送れます。",
          }),
        () =>
          fail(
            "コピーできませんでした。ブラウザの設定で、クリップボードの使用を許可してください。",
          ),
      );
  }

  function paste(text: string) {
    const found = extractHtml(text);
    setMessage(null);
    setForm((f) => ({ ...f, html: found?.html ?? text, title: f.title || found?.title || "" }));
  }

  async function publish() {
    const title = form.title.trim();
    if (!extractHtml(form.html))
      return fail("HTMLが見つかりません。返ってきた文の全体を貼り付けてください。");
    if (form.html.length > MAX_LENGTH)
      return fail("HTMLが長すぎます。100万文字までにしてください。");
    setSaving(true);
    const table = createClient().from("visuals");
    const values = { title, html: form.html, updated_at: new Date().toISOString() };
    const { data, error } = await (
      form.id ? table.update(values).eq("id", form.id) : table.insert(values)
    )
      .select("id, title, html, published")
      .single();
    setSaving(false);
    if (error) {
      return fail("公開できませんでした。貼り付けた内容は画面に残っています。");
    }
    setVisuals((list) => [...list.filter((v) => v.id !== data.id), data]);
    if (!form.id) onInsert(visualLink(data.id, data.title));
    setMessage({
      error: false,
      text: form.id
        ? "直しました。渡したPDFのリンクからも、新しい図が開きます。"
        : "公開して、解答にリンクを入れました。解答を保存してください。",
    });
    setForm(EMPTY);
  }

  async function setPublished(visual: Visual, published: boolean) {
    const { error } = await createClient()
      .from("visuals")
      .update({ published })
      .eq("id", visual.id);
    if (error) return fail("変更できませんでした。もう一度押してください。");
    setMessage(null);
    setVisuals((list) => list.map((v) => (v.id === visual.id ? { ...v, published } : v)));
  }

  return (
    <details className="card" open={used.length > 0 || undefined}>
      <summary className="card-title cursor-pointer">解答に動かせる図（3Dなど）を付ける</summary>
      <div className="mt-4 space-y-5">
        {used.length > 0 && (
          <ul className="divide-y divide-line rounded border border-line px-4">
            {used.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1 basis-48 font-bold">{v.title}</span>
                <span className={`badge ${v.published ? "badge-tag" : "badge-warn"}`}>
                  {v.published ? "公開中" : "公開していません"}
                </span>
                {v.published && (
                  <a className="link" href={`/v/${v.id}`} target="_blank" rel="noopener">
                    開く
                  </a>
                )}
                <button
                  type="button"
                  className="btn btn-small"
                  onClick={() => {
                    setMessage(null);
                    setForm({ id: v.id, title: v.title, html: v.html });
                  }}
                >
                  HTMLを直す
                </button>
                <button
                  type="button"
                  className={`btn btn-small ${v.published ? "btn-danger" : ""}`}
                  onClick={() => void setPublished(v, !v.published)}
                >
                  {v.published ? "公開をやめる" : "もう一度公開する"}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="space-y-3">
            <p className="flex items-start gap-2">
              <span className="step">1</span>
              図で説明したい部分を書き、プロンプトをコピーしてAIへ送る
            </p>
            <textarea
              className="field text-sm"
              aria-label="図で説明したい部分"
              placeholder="例: w = z² で、z平面の円がw平面でどう写るか。半径を動かせるようにする"
              rows={4}
              value={part}
              onChange={(e) => setPart(e.target.value)}
            />
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={parameters}
                  onChange={(e) => setParameters(e.target.checked)}
                />
                パラメータを動かせるようにする
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={threeD}
                  onChange={(e) => setThreeD(e.target.checked)}
                />
                3Dで見せる
              </label>
            </div>
            <button type="button" className="btn" disabled={!body.trim()} onClick={copyPrompt}>
              <Icon name="copy" />
              動かせる図を作るプロンプトをコピー
            </button>
          </section>
          <section className="space-y-3">
            <p className="flex items-start gap-2">
              <span className="step">2</span>
              {form.id ? "HTMLを直す" : "返ってきたHTMLを貼り付け、動きを確かめて公開する"}
            </p>
            <textarea
              className="field font-mono text-xs"
              aria-label="図のHTML"
              placeholder="ここに貼り付け"
              rows={6}
              spellCheck={false}
              value={form.html}
              onChange={(e) => paste(e.target.value)}
            />
            <label className="block">
              <span className="label">図の名前（解答のPDFに載ります）</span>
              <input
                className="field"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
          </section>
        </div>
        {form.html.trim() && (
          <iframe
            title="動かせる図のプレビュー"
            className="h-[32rem] w-full rounded border border-line bg-white"
            sandbox="allow-scripts"
            srcDoc={withPolicy(form.html)}
          />
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn btn-main"
            disabled={saving || !form.html.trim() || !form.title.trim()}
            onClick={() => void publish()}
          >
            {saving && <Spinner />}
            {form.id ? "直した図を公開する" : "公開して解答に入れる"}
          </button>
          {form.id && (
            <button type="button" className="btn" onClick={() => setForm(EMPTY)}>
              やめる
            </button>
          )}
          {message && (
            <span role="status" className={message.error ? "text-red-700" : "text-accent"}>
              {message.text}
            </span>
          )}
        </div>
        <p className="hint">
          公開した図は、リンクを知っている人なら誰でも、ログインせずに見られます。解答のPDFにはリンクとQRコードが載ります。解答の欄でカーソルを置いた行の下に入ります。
        </p>
      </div>
    </details>
  );
}
