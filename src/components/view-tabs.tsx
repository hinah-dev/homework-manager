import Link from "next/link";

/** 一覧に出すものを切り替える。選んだものは ?view= に入れる */
export function ViewTabs<T extends string>({
  label,
  path,
  tabs,
  current,
}: {
  label: string;
  path: string;
  /** 初めの1つは、?view= なしで開く */
  tabs: { view: T; label: string; count: number }[];
  current: T;
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {tabs.map((tab, i) => (
        <Link
          key={tab.view}
          className="chip"
          href={i === 0 ? path : `${path}?view=${tab.view}`}
          aria-current={tab.view === current ? "page" : undefined}
        >
          {tab.label}（{tab.count}）
        </Link>
      ))}
    </nav>
  );
}
