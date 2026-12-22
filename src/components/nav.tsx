"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icon";
import { LinkSpinner } from "./loading";

const TABS = [
  { href: "/problems", label: "問題管理" },
  { href: "/assignments", label: "宿題管理" },
  { href: "/students", label: "生徒管理" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="flex flex-1 items-stretch">
      {TABS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className="nav-tab pl-2 sm:pl-5"
          aria-current={path.startsWith(href) ? "page" : undefined}
        >
          {label}
          <LinkSpinner />
        </Link>
      ))}
      <Link
        href="/settings"
        className="nav-tab ml-auto pl-3"
        aria-label="設定"
        title="設定（アカウント、PDFの表紙）"
        aria-current={path.startsWith("/settings") ? "page" : undefined}
      >
        <Icon name="settings" />
        <span className="hidden sm:inline">設定</span>
        <LinkSpinner />
      </Link>
    </nav>
  );
}
