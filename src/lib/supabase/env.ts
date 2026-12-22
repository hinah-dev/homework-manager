function required(name: string, value: string | undefined) {
  if (!value) throw new Error(`環境変数 ${name} が設定されていません。README.md を見てください。`);
  return value;
}

// NEXT_PUBLIC_ の変数はビルド時に置き換えられるので、名前を直接書く必要がある
export const supabaseUrl = () =>
  required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
export const supabaseKey = () =>
  required(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
