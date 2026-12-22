"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const EXTENSION: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
const MAX_BYTES = 10 * 1024 * 1024;

/** [表示名, 前に入れる文字, 後ろに入れる文字] */
const SNIPPETS = [
  ["数式", "$", "$"],
  ["別行の数式", "\n\n$$", "$$\n\n"],
  ["小問", "\n1. ", ""],
  ["解答欄", "$\\ans{", "}$"],
] as const;

export function MarkdownField({
  id,
  label,
  value,
  onChange,
}: {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);

  function insert(before: string, after = "") {
    const el = textarea.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const selected = el.value.slice(start, end);
    el.focus();
    el.setRangeText(before + selected + after, start, end, "end");
    if (!selected) el.setSelectionRange(start + before.length, start + before.length);
    onChange(el.value);
  }

  async function upload(file: File) {
    const extension = EXTENSION[file.type];
    if (!extension) {
      return setStatus({ error: true, text: "画像はPNG、JPEG、WebP、GIFだけ使えます。" });
    }
    if (file.size > MAX_BYTES) {
      return setStatus({ error: true, text: "画像は10MBまでです。" });
    }
    setStatus({ error: false, text: "画像を送っています…" });
    const name = `${crypto.randomUUID()}.${extension}`;
    const { error } = await createClient()
      .storage.from("images")
      .upload(name, file, { contentType: file.type });
    if (error) return setStatus({ error: true, text: "画像を送れませんでした。" });
    insert(`\n\n![図](img:${name})\n\n`);
    setStatus(null);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex min-h-8 flex-wrap items-center gap-1.5">
        {SNIPPETS.map(([name, before, after]) => (
          <button
            key={name}
            type="button"
            className="btn btn-small"
            onClick={() => insert(before, after)}
          >
            {name}
          </button>
        ))}
        <label className="btn btn-small focus-within:outline-2">
          画像
          <input
            className="sr-only"
            type="file"
            accept={Object.keys(EXTENSION).join(",")}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void upload(file);
            }}
          />
        </label>
        {status && (
          <span role="status" className={status.error ? "text-sm text-red-700" : "text-sm"}>
            {status.text}
          </span>
        )}
      </div>
      <textarea
        ref={textarea}
        id={id}
        aria-label={label}
        className="field min-h-56 flex-1 resize-y font-mono leading-relaxed"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onPaste={(e) => {
          const file = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
          if (!file) return;
          e.preventDefault();
          void upload(file);
        }}
      />
    </div>
  );
}
