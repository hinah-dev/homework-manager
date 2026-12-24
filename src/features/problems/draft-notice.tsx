"use client";

import Link from "next/link";
import { draftKeys, useHydrated } from "@/lib/draft";

/** プレビューには保存した内容が出るので、この端末に書きかけがあれば知らせる */
export function DraftNotice({ id }: { id: string }) {
  if (!useHydrated() || !draftKeys().includes(`problem:${id}`)) return null;
  return (
    <p role="status" className="notice">
      編集途中の内容があります。下に出ているのは、最後に保存した内容です。
      <Link className="link" href={`/problems/${id}/edit`}>
        続きを編集する
      </Link>
    </p>
  );
}
