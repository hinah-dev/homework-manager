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

const TOOLS = [
  { href: "/updates", label: "更新情報", title: "これまでの更新", icon: "history" },
  {
    href: "/settings",
    label: "設定",
    title: "設定（アカウント、PDFの表紙）",
    icon: "settings",
  },
] as const;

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
      {TOOLS.map(({ href, label, title, icon }, i) => (
        <Link
          key={href}
          href={href}
          className={`nav-tab pl-2 sm:px-3 ${i === 0 ? "ml-auto" : ""}`}
          aria-label={label}
          title={title}
          aria-current={path.startsWith(href) ? "page" : undefined}
        >
          <Icon name={icon} />
          <span className="hidden sm:inline">{label}</span>
          <LinkSpinner />
        </Link>
      ))}
    </nav>
  );
}
