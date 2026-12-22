import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-7xl space-y-4 px-4 py-6">
      <p>ページが見つかりません。</p>
      <Link className="link" href="/problems">
        問題の一覧へ
      </Link>
    </main>
  );
}
