"use client";

import { useActionState } from "react";
import { Spinner } from "@/components/loading";
import { changePassword } from "./actions";
import { MIN_PASSWORD_LENGTH } from "./password";

export function PasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(changePassword, null);
  const next = {
    className: "field",
    type: "password",
    autoComplete: "new-password",
    minLength: MIN_PASSWORD_LENGTH,
    required: true,
  };
  return (
    <form action={action} className="max-w-sm space-y-5">
      {/* ブラウザがどのアカウントのパスワードかを覚えられるようにする */}
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      <label className="block">
        <span className="label">今のパスワード</span>
        <input
          className="field"
          type="password"
          name="current"
          autoComplete="current-password"
          required
        />
      </label>
      <label className="block">
        <span className="label">新しいパスワード（{MIN_PASSWORD_LENGTH}文字以上）</span>
        <input {...next} name="next" />
      </label>
      <label className="block">
        <span className="label">新しいパスワード（確認のため、もう一度）</span>
        <input {...next} name="confirm" />
      </label>
      {state && (
        <p role="status" className={state.error ? "text-red-700" : "text-accent"}>
          {state.text}
        </p>
      )}
      <button className="btn btn-main" disabled={pending}>
        {pending && <Spinner />}
        パスワードを変更する
      </button>
    </form>
  );
}
