"use client";

import { useActionState } from "react";
import { Spinner } from "@/components/loading";
import { login } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main className="mx-auto mt-20 w-full max-w-md px-4">
      <h1 className="title mb-6 text-center text-accent">問題管理</h1>
      <form action={action} className="card space-y-5">
        <label className="block">
          <span className="label">メールアドレス</span>
          <input className="field" type="email" name="email" autoComplete="username" required />
        </label>
        <label className="block">
          <span className="label">パスワード</span>
          <input
            className="field"
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-main w-full" disabled={pending}>
          {pending && <Spinner />}
          ログイン
        </button>
      </form>
    </main>
  );
}
