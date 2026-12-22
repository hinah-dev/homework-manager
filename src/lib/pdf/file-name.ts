import { formatDate } from "@/lib/format";
import type { PdfKind } from "./document";

const PREFIX: Record<PdfKind, string> = {
  problems: "宿題",
  solutions: "宿題回答",
  both: "宿題と回答",
};

/** 例: 宿題_山田太郎_2026-12-22出題.pdf */
export function pdfFileName(kind: PdfKind, studentName: string, issuedAt: string) {
  const name = studentName.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_");
  return `${PREFIX[kind]}_${name}_${formatDate(issuedAt).replaceAll("/", "-")}出題.pdf`;
}
