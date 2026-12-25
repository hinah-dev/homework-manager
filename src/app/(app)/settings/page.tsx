import type { Metadata } from "next";
import { logout } from "@/app/login/actions";
import { CoverForm } from "@/features/settings/cover-form";
import { MessageForm } from "@/features/settings/message-form";
import { PasswordForm } from "@/features/settings/password-form";
import { getProfile, listTeachers } from "@/features/settings/queries";
import { TeacherForm } from "@/features/settings/teacher-form";
import { TeacherList } from "@/features/settings/teacher-list";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "設定" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const [{ data }, profile, teachers] = await Promise.all([
    supabase.auth.getUser(),
    getProfile(supabase),
    listTeachers(supabase),
  ]);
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
        <h2 className="card-title">名前とPDFの表紙</h2>
        <CoverForm cover={profile.cover} fullName={profile.fullName} />
      </section>
      <section id="message" className="card space-y-4">
        <h2 className="card-title">宿題の形式を説明するメッセージ</h2>
        <MessageForm note={profile.messageNote} />
      </section>
      <section className="card space-y-4">
        <h2 className="card-title">パスワードの変更</h2>
        <PasswordForm email={data.user?.email ?? ""} />
      </section>
      {profile.isAdmin && (
        <section className="card space-y-5">
          <h2 className="card-title">先生の管理（Adminだけに見えます）</h2>
          <p>
            生徒と宿題は先生ごとに分かれ、ほかの先生には見えません。問題は、作った先生が「共有する」を押したものだけが、ほかの先生にも見えます。
          </p>
          <TeacherList teachers={teachers} />
          <TeacherForm />
        </section>
      )}
    </div>
  );
}
