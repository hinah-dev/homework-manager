import Link from "next/link";
import { LinkSpinner } from "@/components/loading";
import { logout } from "@/app/login/actions";
import { createClient } from "@/lib/supabase/server";

const NAV = [
  ["/problems", "問題"],
  ["/students", "生徒"],
  ["/assignments/new", "課題を作る"],
  ["/assignments", "履歴"],
] as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: isTeacher, error } = await supabase.rpc("is_teacher");
  if (error) throw error;
  return (
    <>
      <header className="border-b border-black">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
          {isTeacher &&
            NAV.map(([href, label]) => (
              <Link key={href} href={href} className="font-bold hover:underline">
                {label}
                <LinkSpinner />
              </Link>
            ))}
          <form action={logout} className="ml-auto">
            <button className="link cursor-pointer text-xs">ログアウト</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        {isTeacher ? (
          children
        ) : (
          <p className="error">このアカウントは教師として登録されていません。</p>
        )}
      </main>
    </>
  );
}
