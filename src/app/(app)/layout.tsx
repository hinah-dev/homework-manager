import Link from "next/link";
import { logout } from "@/app/login/actions";
import { Logo, SITE_NAME } from "@/components/logo";
import { Nav } from "@/components/nav";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: isTeacher, error } = await supabase.rpc("is_teacher");
  if (error) throw error;
  if (!isTeacher) {
    return (
      <main className="mx-auto max-w-xl space-y-4 px-4 py-16">
        <p className="error">
          このアカウントは、先生として登録されていないか、利用を停止されています。
        </p>
        <form action={logout}>
          <button className="btn">ログアウト</button>
        </form>
      </main>
    );
  }
  return (
    <>
      <header className="bg-accent text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-stretch gap-x-6 px-4">
          <Link
            href="/problems"
            className="my-1.5 hidden items-center gap-2 rounded bg-white px-3 font-bold whitespace-nowrap text-accent-dark sm:flex"
          >
            <Logo />
            {SITE_NAME}
          </Link>
          <Nav />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
