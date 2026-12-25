"use server";

import { randomBytes } from "node:crypto";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { DEFAULT_COVER } from "@/lib/pdf/cover";
import { createClient } from "@/lib/supabase/server";
import { checkNewPassword } from "./password";

type AddTeacherState =
  | { fullName: string; email: string; error: string; password?: undefined }
  | { fullName: string; email: string; password: string; error?: undefined }
  | null;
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

/** 生徒へ送るメッセージに、毎回添える文 */
export async function saveMessageNote(_: State, form: FormData): Promise<State> {
  const note = String(form.get("note") ?? "")
    .replace(/\r\n?/g, "\n")
    .trim();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: true, text: "ログインし直してください。" };
  const { data, error } = await supabase
    .from("teachers")
    .update({ message_note: note })
    .eq("user_id", auth.user.id)
    .select("user_id");
  if (error || data.length === 0) {
    console.error("saveMessageNote", error);
    return { error: true, text: "保存できませんでした。" };
  }
  revalidatePath("/", "layout");
  return { error: false, text: "保存しました。" };
}

/** 先生のアカウントを作り、初めのパスワードを1度だけ返す */
export async function addTeacher(_: AddTeacherState, form: FormData): Promise<AddTeacherState> {
  const fullName = String(form.get("fullName") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const values = { fullName, email };
  if (!fullName || !email) return { ...values, error: "名前とメールアドレスを入力してください。" };
  const password = randomBytes(9).toString("base64url");
  const supabase = await createClient();
  // Admin かどうかは、この関数が確かめる
  const { error } = await supabase.functions.invoke("create-teacher", {
    body: { fullName, email, password },
  });
  if (error) {
    const code =
      error instanceof FunctionsHttpError
        ? await (error.context as Response).json().then(
            (body: { error?: string }) => body.error,
            () => undefined,
          )
        : undefined;
    console.error("addTeacher", code ?? error.name);
    return {
      ...values,
      error:
        code === "email_exists"
          ? "このメールアドレスは、すでに登録されています。"
          : code === "validation_failed"
            ? "メールアドレスの形が正しくありません。"
            : code === "not_admin"
              ? "先生を追加できるのはAdminだけです。"
              : "追加できませんでした。少し待ってから、もう一度試してください。",
    };
  }
  revalidatePath("/settings");
  return { ...values, password };
}

/** 先生がログインしても使えないようにする、または戻す。作った問題や宿題は残る */
export async function setTeacherDisabled(id: string, disabled: boolean): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_teacher_disabled", {
    p_user_id: id,
    p_disabled: disabled,
  });
  if (error) {
    console.error("setTeacherDisabled", error);
    return false;
  }
  revalidatePath("/settings");
  return true;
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
