import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";

// 手元の試験環境 (npx supabase start) だけを相手にする
const status = JSON.parse(
  execFileSync("npx", ["supabase", "status", "-o", "json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }),
);
const url: string = status.API_URL;
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error("テストは手元のSupabaseでだけ動かせます。");
}

const connect = (key: string) =>
  createClient<Database>(url, key, { auth: { persistSession: false } });

export const admin = connect(status.SECRET_KEY);
export const anonymous = () => connect(status.PUBLISHABLE_KEY);

export async function createUser(teacher: boolean) {
  const email = `${crypto.randomUUID()}@example.com`;
  const password = crypto.randomUUID();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  if (teacher) {
    const { error } = await admin.from("teachers").insert({ user_id: data.user.id });
    if (error) throw error;
  }
  return { email, password };
}

export async function signIn(teacher: boolean) {
  const client = anonymous();
  const { error } = await client.auth.signInWithPassword(await createUser(teacher));
  if (error) throw error;
  return client;
}
