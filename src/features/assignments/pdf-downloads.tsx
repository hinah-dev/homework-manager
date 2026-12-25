"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";
import { Spinner } from "@/components/loading";
import type { PdfKind } from "@/lib/pdf/document";
import { pdfFileName } from "@/lib/pdf/file-name";

type Target = { assignmentId: string; studentName: string; issuedOn: string };

/** 指定した種類のPDFを、1つずつファイルとして保存する */
export async function downloadPdfs(target: Target, kinds: readonly PdfKind[]) {
  const files = await Promise.all(
    kinds.map(async (kind) => {
      const response = await fetch(`/api/pdfs/${target.assignmentId}/${kind}`, {
        signal: AbortSignal.timeout(60_000),
      });
      // ログインが切れていると、PDFではなくログイン画面が返る
      if (!response.ok || !response.headers.get("Content-Type")?.includes("application/pdf")) {
        throw new Error(`PDFを受け取れませんでした: ${kind}`);
      }
      return { kind, blob: await response.blob() };
    }),
  );
  for (const { kind, blob } of files) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = pdfFileName(kind, target.studentName, target.issuedOn);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  }
}

const CHOICES: [label: string, kinds: PdfKind[]][] = [
  ["宿題と回答（2ファイル）", ["problems", "solutions"]],
  ["宿題", ["problems"]],
  ["回答", ["solutions"]],
  ["1つにまとめたPDF", ["both"]],
];

export function PdfDownloads({ compact = false, ...target }: Target & { compact?: boolean }) {
  const [loading, setLoading] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {(compact ? CHOICES.slice(1, 3) : CHOICES).map(([label, kinds], i) => (
        <button
          key={label}
          type="button"
          className={compact ? "btn btn-small" : i === 0 ? "btn btn-main" : "btn"}
          disabled={loading !== null}
          onClick={async () => {
            setLoading(label);
            setFailed(false);
            await downloadPdfs(target, kinds).catch(() => setFailed(true));
            setLoading(null);
          }}
        >
          {loading === label ? <Spinner /> : <Icon name="download" />}
          {label}
        </button>
      ))}
      {failed && (
        <span role="alert" className="text-sm text-red-700">
          PDFを受け取れませんでした。もう一度押してください。
        </span>
      )}
    </div>
  );
}
