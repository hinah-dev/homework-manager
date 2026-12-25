import Link from "next/link";
import { Icon } from "./icon";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-accent hover:underline">
      <Icon name="back" />
      {children}
    </Link>
  );
}
