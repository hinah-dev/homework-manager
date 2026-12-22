import type { Metadata } from "next";
import { logout } from "@/app/login/actions";
import { CoverForm } from "@/features/settings/cover-form";
import { PasswordForm } from "@/features/settings/password-form";
import { getCover } from "@/features/settings/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "設定" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const [{ data }, cover] = await Promise.all([supabase.auth.getUser(), getCover(supabase)]);
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="title">設定</h1>
      <section className="card space-y-4">
        <h2 className="card-title">アカウント情報</h2>
        <dl>
          <dt className="label">メールアドレス</dt>
          <dd>{data.user?.email}</dd>
        </dl>
        <form action={logout}>
          <button className="btn">ログアウト</button>
        </form>
      </section>
      <section className="card space-y-4">
        <h2 className="card-title">PDFの表紙</h2>
        <CoverForm cover={cover} />
      </section>
      <section className="card space-y-4">
        <h2 className="card-title">パスワードの変更</h2>
        <PasswordForm email={data.user?.email ?? ""} />
      </section>
    </div>
  );
}
