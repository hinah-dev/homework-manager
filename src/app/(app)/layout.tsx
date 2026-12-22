import { logout } from "@/app/login/actions";
import { Nav } from "@/components/nav";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: isTeacher, error } = await supabase.rpc("is_teacher");
  if (error) throw error;
  if (!isTeacher) {
    return (
      <main className="mx-auto max-w-xl space-y-4 px-4 py-16">
        <p className="error">このアカウントは教師として登録されていません。</p>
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
          <p className="hidden items-center text-lg font-bold md:flex">問題管理</p>
          <Nav />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
