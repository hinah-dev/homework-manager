"use server";

import { revalidatePath } from "next/cache";
import { DEFAULT_COVER } from "@/lib/pdf/cover";
import { createClient } from "@/lib/supabase/server";
import { checkNewPassword } from "./password";

type State = { error: boolean; text: string } | null;

export async function saveCover(_: State, form: FormData): Promise<State> {
  const text = (name: string) =>
    String(form.get(name) ?? "")
      .replace(/\r\n?/g, "\n")
      .trim();
  // 用意した文のままなら保存せず、後で文を直したときに反映されるようにする
  const changed = (name: keyof typeof DEFAULT_COVER) =>
    text(name) === DEFAULT_COVER[name] ? null : text(name);
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: true, text: "ログインし直してください。" };
  const { data, error } = await supabase
    .from("teachers")
    .update({
      full_name: text("fullName"),
      problem_notes: changed("problemNotes"),
      solution_notes: changed("solutionNotes"),
      contact_note: changed("contactNote"),
      question_note: changed("questionNote"),
    })
    .eq("user_id", auth.user.id)
    .select("user_id");
  if (error || data.length === 0) {
    console.error("saveCover", error);
    return { error: true, text: "保存できませんでした。" };
  }
  revalidatePath("/", "layout");
  return { error: false, text: "保存しました。次に作る宿題から使います。" };
}

export async function changePassword(_: State, form: FormData): Promise<State> {
  const [current, next, confirm] = ["current", "next", "confirm"].map((name) =>
    String(form.get(name) ?? ""),
  );
  const problem = checkNewPassword(current, next, confirm);
  if (problem) return { error: true, text: problem };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user?.email) return { error: true, text: "ログインし直してください。" };
  // 開いたままの画面を他人に使われても変えられないよう、今のパスワードを確かめる
  const signIn = await supabase.auth.signInWithPassword({
    email: auth.user.email,
    password: current,
  });
  if (signIn.error?.code === "invalid_credentials") {
    return { error: true, text: "今のパスワードが違います。" };
  }
  const failure = signIn.error ?? (await supabase.auth.updateUser({ password: next })).error;
  if (failure) {
    console.error("changePassword", failure.code);
    return {
      error: true,
      text:
        failure.code === "weak_password"
          ? "推測されやすいパスワードです。別のものにしてください。"
          : "変更できませんでした。少し待ってから、もう一度試してください。",
    };
  }
  const { error } = await supabase.auth.signOut({ scope: "others" });
  if (error) console.error("changePassword signOut", error.code);
  return {
    error: false,
    text: error
      ? "変更しました。次のログインから、新しいパスワードを使います。"
      : "変更しました。ほかの端末では、新しいパスワードでログインし直してください。",
  };
}
