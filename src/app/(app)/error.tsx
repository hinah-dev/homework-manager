"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="space-y-4">
      <p className="error">データを読み込めませんでした。</p>
      <button className="btn" onClick={reset}>
        もう一度読み込む
      </button>
    </div>
  );
}
