import type { Metadata } from "next";
import { RELEASES } from "@/features/updates/releases";
import { formatDay } from "@/lib/format";

export const metadata: Metadata = { title: "更新情報" };

export default function UpdatesPage() {
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="title">更新情報</h1>
      <p>今のバージョンは ver {RELEASES[0].version} です。</p>
      <ol className="space-y-3">
        {RELEASES.map((r, i) => (
          <li key={r.version} className={`card space-y-2 ${i === 0 ? "border-accent" : ""}`}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className={`badge font-bold ${i === 0 ? "bg-accent text-white" : ""}`}>
                ver {r.version}
              </span>
              <h2 className="font-bold">{r.title}</h2>
              <span className="hint">{formatDay(r.date)}</span>
            </div>
            <ul className="list-disc space-y-1 pl-5">
              {r.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
