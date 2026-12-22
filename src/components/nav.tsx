"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icon";
import { LinkSpinner } from "./loading";

const TABS = [
  { href: "/problems", label: "問題", active: (path: string) => path.startsWith("/problems") },
  {
    href: "/assignments/new",
    label: "課題を作る",
    active: (path: string) => path === "/assignments/new",
  },
  {
    href: "/assignments",
    label: "履歴",
    active: (path: string) => path.startsWith("/assignments") && path !== "/assignments/new",
  },
];

export function Nav() {
  const path = usePathname();
  const settings = path.startsWith("/students");
  return (
    <nav className="flex flex-1 items-stretch">
      {TABS.map(({ href, label, active }) => (
        <Link
          key={href}
          href={href}
          className="nav-tab pl-5"
          aria-current={active(path) ? "page" : undefined}
        >
          {label}
          <LinkSpinner />
        </Link>
      ))}
      <Link
        href="/students"
        className="nav-tab ml-auto pl-3"
        aria-label="設定"
        title="設定（生徒の登録、ログアウト）"
        aria-current={settings ? "page" : undefined}
      >
        <Icon name="settings" />
        <span className="hidden sm:inline">設定</span>
        <LinkSpinner />
      </Link>
    </nav>
  );
}
